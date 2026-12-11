import json
from datetime import date, datetime, time, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import server_now, server_timezone, server_today
from app.core.config import Settings
from app.modules.clients.models import Branch
from app.modules.configuration.models import SiteSetting
from app.modules.contracts.access import can_receive_renewal
from app.modules.contracts.lifecycle import (
    process_contract_lifecycle,
    warranty_has_full_service_successor,
)
from app.modules.contracts.models import (
    BusinessCalendar,
    Contract,
    ContractCoverage,
    ContractCoverageRevision,
    ContractExpirationNotificationDelivery,
    ContractRenewalLine,
    ContractRenewalOpportunity,
    ContractRenewalTask,
    ContractType,
    SlaPolicy,
    SlaTarget,
    TicketSlaClock,
)
from app.modules.contracts.routes import update_calendar_schedule
from app.modules.contracts.schemas import CalendarDayWrite, CalendarScheduleWrite
from app.modules.contracts.service import calculate_due_at, evaluate_entitlement
from app.modules.iam.models import User, UserProfile
from app.modules.notifications.email_service import process_email_outbox
from app.modules.notifications.models import EventOutbox, Notification
from app.modules.project_handovers.models import ProjectHandover
from app.modules.tickets.models import Ticket, TicketStatus, TicketType
from app.modules.visits.models import ClientVisitEntitlement, VisitType
from app.tests.test_coverage_renewals import _contract_data, _coverage
from scripts.backfill_warranty_links import ReviewedBatch, backfill_batch
from scripts.inventory_warranty_coverage import build_inventory


def renewal_fixture(client: TestClient, admin_headers: dict[str, str], database: Session):  # type: ignore[no-untyped-def]
    contract, service, owner = _contract_data(database)
    contract.end_date = server_today() + timedelta(days=30)
    contract.start_date = server_today() - timedelta(days=30)
    source = ContractCoverage(contract_id=contract.id, service_id=service.id, is_covered=True)
    successor = Contract(
        contract_number="SUCCESSOR",
        client_id=contract.client_id,
        name="Next term",
        start_date=contract.end_date + timedelta(days=1),
        end_date=contract.end_date + timedelta(days=365),
        status="DRAFT",
        is_active=True,
        has_sla=False,
        calendar_id=contract.calendar_id,
    )
    database.add_all([source, successor])
    database.flush()
    target = ContractCoverage(contract_id=successor.id, service_id=service.id, is_covered=True)
    database.add(target)
    database.commit()
    created = client.post(
        f"/api/v1/contracts/{contract.id}/renewal-opportunities",
        headers=admin_headers,
        json={
            "idempotency_key": "renewal-hardening-001",
            "owner_user_id": owner.id,
            "target_close_date": str(server_today()),
            "reason": "Prepare the next term",
            "lines": [{"coverage_id": source.id, "outcome": "PENDING"}],
        },
    )
    assert created.status_code == 201, created.text
    payload = {
        "stage": "CLOSED",
        "outcome": "RENEWED",
        "successor_contract_id": successor.id,
        "reason": "Signed successor contract",
        "version": 1,
        "lines": [
            {"coverage_id": source.id, "outcome": "RENEWED", "successor_coverage_id": target.id}
        ],
    }
    return contract, successor, source, target, owner, created.json()["id"], payload


@pytest.mark.parametrize(
    "case",
    [
        "missing_successor",
        "unknown_successor",
        "overlap",
        "inactive",
        "missing_sla",
        "pending",
        "missing_mapping",
        "foreign_mapping",
        "false_partial",
        "contradictory_lost",
    ],
)
def test_invalid_renewal_closure_is_atomic(
    client: TestClient, admin_headers: dict[str, str], database: Session, case: str
) -> None:
    contract, successor, source, target, owner, opportunity_id, payload = renewal_fixture(
        client, admin_headers, database
    )
    if case == "missing_successor":
        payload["successor_contract_id"] = None
    if case == "unknown_successor":
        payload["successor_contract_id"] = 999999
    if case == "overlap":
        successor.start_date = contract.end_date
    if case == "inactive":
        successor.is_active = False
    if case == "missing_sla":
        successor.has_sla = True
    if case == "pending":
        payload["lines"][0]["outcome"] = "PENDING"
    if case == "missing_mapping":
        payload["lines"][0]["successor_coverage_id"] = None
    if case == "foreign_mapping":
        payload["lines"][0]["successor_coverage_id"] = source.id
    if case == "false_partial":
        payload["outcome"] = "PARTIAL"
    if case == "contradictory_lost":
        payload["outcome"] = "LOST"
    database.commit()
    response = client.put(
        f"/api/v1/contracts/{contract.id}/renewal-opportunities/{opportunity_id}",
        headers=admin_headers,
        json=payload,
    )
    assert response.status_code == 409, response.text
    persisted = client.get(
        f"/api/v1/contracts/{contract.id}/renewal-opportunities", headers=admin_headers
    ).json()[0]
    assert persisted["version"] == 1 and persisted["stage"] == "IDENTIFIED"
    assert persisted["lines"][0]["outcome"] == "PENDING"


@pytest.mark.parametrize("board", [False, True])
def test_renewal_closure_preserves_current_support_completes_tasks_and_notifies(
    client: TestClient, admin_headers: dict[str, str], database: Session, board: bool
) -> None:
    contract, successor, source, target, owner, opportunity_id, payload = renewal_fixture(
        client, admin_headers, database
    )
    if board:
        response = client.post(
            f"/api/v1/contracts/{contract.id}/lifecycle-transition",
            headers=admin_headers,
            json={
                "action": "MARK_RENEWED",
                "version": 1,
                "successor_contract_id": successor.id,
                "reason": payload["reason"],
                "lines": payload["lines"],
            },
        )
    else:
        response = client.put(
            f"/api/v1/contracts/{contract.id}/renewal-opportunities/{opportunity_id}",
            headers=admin_headers,
            json=payload,
        )
    assert response.status_code == 200, response.text
    database.expire_all()
    assert contract.is_active and contract.status == "ACTIVE"
    assert successor.status == "ACTIVE"
    task = database.scalar(
        select(ContractRenewalTask).where(ContractRenewalTask.opportunity_id == opportunity_id)
    )
    assert task.status == "COMPLETED" and task.completed_at is not None
    notification = database.scalar(
        select(Notification).where(Notification.notification_type == "CONTRACT_RENEWAL_UPDATED")
    )
    assert notification is not None and "tab=renewals" in notification.deep_link
    assert (
        evaluate_entitlement(database, client_id=contract.client_id, service_id=source.service_id)[
            1
        ].id
        == contract.id
    )
    assert (
        evaluate_entitlement(
            database,
            client_id=contract.client_id,
            service_id=source.service_id,
            on_date=successor.start_date,
        )[1].id
        == successor.id
    )


def test_board_cannot_bypass_successor_validation(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    contract, successor, source, target, owner, opportunity_id, payload = renewal_fixture(
        client, admin_headers, database
    )
    successor.start_date = contract.end_date
    database.commit()
    response = client.post(
        f"/api/v1/contracts/{contract.id}/lifecycle-transition",
        headers=admin_headers,
        json={
            "action": "MARK_RENEWED",
            "version": 1,
            "successor_contract_id": successor.id,
            "reason": payload["reason"],
            "lines": payload["lines"],
        },
    )
    assert response.status_code == 409


def test_mixed_coverage_history_keeps_unversioned_rows(database: Session) -> None:
    contract, service, owner = _contract_data(database)
    _coverage(database, contract, service, owner)
    from app.modules.clients.models import Product

    product = Product(code="LEGACY-RENEWAL", name="Legacy product")
    database.add(product)
    database.flush()
    legacy = ContractCoverage(contract_id=contract.id, product_id=product.id, is_covered=True)
    database.add(legacy)
    database.commit()
    result = evaluate_entitlement(
        database, client_id=contract.client_id, product_id=product.id, on_date=date(2026, 8, 1)
    )
    assert result[0] == "COVERED"


def test_revision_gap_does_not_turn_into_unrestricted_coverage(database: Session) -> None:
    contract, service, owner = _contract_data(database)
    row = _coverage(database, contract, service, owner)
    for revision in database.scalars(
        select(ContractCoverageRevision).where(ContractCoverageRevision.coverage_id == row.id)
    ):
        revision.effective_until = date(2026, 7, 1)
    database.commit()
    assert (
        evaluate_entitlement(
            database, client_id=contract.client_id, service_id=service.id, on_date=date(2026, 8, 1)
        )[0]
        == "NOT_COVERED"
    )


def test_custom_renewal_notice_catches_up_once(database: Session) -> None:
    contract, _, owner = _contract_data(database)
    today = server_today()
    contract.end_date = today + timedelta(days=80)
    contract.renewal_notice_date = today - timedelta(days=2)
    database.commit()
    process_contract_lifecycle(database, today)
    process_contract_lifecycle(database, today + timedelta(days=1))
    notices = list(
        database.scalars(
            select(Notification).where(Notification.notification_type == "CONTRACT_RENEWAL")
        )
    )
    assert len(notices) == 1
    assert ":notice:" in notices[0].deduplication_key
    owner.is_active = False
    assert not can_receive_renewal(database, owner, contract)


def test_contract_expiration_rule_queues_one_email_with_to_and_cc(database: Session) -> None:
    contract, _, owner = _contract_data(database)
    admin = database.scalar(select(User).where(User.username_normalized == "admin"))
    assert admin
    copied_user = database.scalar(select(User).where(
        User.id != admin.id,
        User.is_active.in_([True]),
        User.user_type == "EMPLOYEE",
        User.email.is_not(None),
    ))
    assert copied_user
    today = server_today()
    contract.end_date = today + timedelta(days=2)
    contract.renewal_notice_date = today + timedelta(days=1)
    database.add_all([
        SiteSetting(key="contract_expiration_notifications_enabled", value="true"),
        SiteSetting(key="contract_expiration_notification_days", value="[60, 30, 14, 7, 0]"),
        SiteSetting(key="contract_expiration_notification_to_user_ids", value=json.dumps([owner.id])),
        SiteSetting(key="contract_expiration_notification_cc_user_ids", value=json.dumps([copied_user.id])),
    ])
    database.commit()

    process_contract_lifecycle(database, today)
    process_contract_lifecycle(database, today)

    events = list(database.scalars(select(EventOutbox).where(EventOutbox.event_type == "CONTRACT_EXPIRATION_EMAIL")))
    assert len(events) == 1
    payload = json.loads(events[0].payload_json)
    assert payload["to"] == [owner.email.lower()]
    assert payload["cc"] == [copied_user.email.lower()]
    assert contract.contract_number in payload["subject"]
    assert contract.name in payload["subject"]
    email_log = database.scalar(select(ContractExpirationNotificationDelivery).where(
        ContractExpirationNotificationDelivery.contract_id == contract.id,
        ContractExpirationNotificationDelivery.channel == "EMAIL",
    ))
    assert email_log
    assert email_log.milestone_key == "d7"
    assert email_log.status == "QUEUED"
    system_logs = list(database.scalars(select(ContractExpirationNotificationDelivery).where(
        ContractExpirationNotificationDelivery.contract_id == contract.id,
        ContractExpirationNotificationDelivery.channel == "SYSTEM",
    )))
    assert len(system_logs) == 2
    assert {row.status for row in system_logs} == {"DELIVERED"}
    sent: list[tuple[list[str], list[str], str]] = []
    result = process_email_outbox(
        database,
        Settings(
            app_env="test",
            secret_key="contract-notification-test-secret-over-thirty-two",
            smtp_enabled=True,
        ),
        group_sender=lambda to, cc, subject, _body: sent.append((to, cc, subject)),
    )
    database.refresh(email_log)
    assert result["sent"] == 1
    assert sent == [
        ([owner.email.lower()], [copied_user.email.lower()], payload["subject"])
    ]
    assert email_log.status == "SENT"
    assert email_log.sent_at is not None


@pytest.mark.parametrize("second_scope_outcome", ["PENDING", "EXCLUDED"])
def test_warranty_uses_its_reminder_schedule_and_renewal_owners(
    client: TestClient, admin_headers: dict[str, str], database: Session, second_scope_outcome: str,
) -> None:
    contract, *_rest, owner, _opportunity, _payload = renewal_fixture(client, admin_headers, database)
    warranty = database.scalar(select(ContractType).where(ContractType.code == "WARRANTY"))
    assert warranty
    fallback = database.scalar(select(User).where(
        User.id != owner.id, User.is_active.in_([True]),
        User.user_type == "EMPLOYEE", User.email.is_not(None),
    ))
    assert fallback
    today = server_today()
    contract.contract_type_id = warranty.id
    contract.end_date = today + timedelta(days=10)
    contract.coverage_validation_level = "FULL"
    second_owner = User(
        full_name="Second renewal owner", username="second-renewal", username_normalized="second-renewal",
        email="second-renewal@example.com", email_normalized="second-renewal@example.com",
        password_hash="unused", user_type="EMPLOYEE", is_active=True,
    )
    second_scope = ContractCoverage(contract_id=contract.id)
    database.add_all([second_owner, second_scope])
    database.flush()
    database.add(UserProfile(
        user_id=second_owner.id,
        profile_id=database.scalar(select(UserProfile.profile_id).where(UserProfile.user_id == owner.id)),
        is_active=True,
    ))
    second_renewal = ContractRenewalOpportunity(
        source_contract_id=contract.id, idempotency_key="another-warranty-scope", stage="PROPOSAL",
        owner_user_id=second_owner.id, created_by_user_id=owner.id,
        target_close_date=contract.end_date, reason="Review a separate scope.",
    )
    database.add(second_renewal)
    database.flush()
    database.add(ContractRenewalLine(
        opportunity_id=second_renewal.id, coverage_id=second_scope.id, outcome=second_scope_outcome,
    ))
    pilot = SiteSetting(key="contract_warranty_pilot_contract_ids", value="[]")
    database.add_all([
        pilot,
        SiteSetting(key="contract_expiration_notifications_enabled", value="true"),
        SiteSetting(key="contract_expiration_notification_days", value="[7]"),
        SiteSetting(key="contract_warranty_notification_days", value="[14, 0]"),
        SiteSetting(key="contract_expiration_notification_to_user_ids", value=json.dumps([fallback.id])),
    ])
    database.commit()

    process_contract_lifecycle(database, today)
    assert database.scalar(select(ContractExpirationNotificationDelivery.id).where(
        ContractExpirationNotificationDelivery.contract_id == contract.id,
    )) is None
    pilot.value = json.dumps([contract.id])
    database.commit()
    process_contract_lifecycle(database, today)
    process_contract_lifecycle(database, today)
    events = list(database.scalars(select(EventOutbox).where(
        EventOutbox.event_type == "CONTRACT_EXPIRATION_EMAIL",
        EventOutbox.aggregate_id == str(contract.id),
    )))
    assert len(events) == 1
    notice = json.loads(events[0].payload_json)
    expected_owners = [owner.email.lower()]
    if second_scope_outcome == "PENDING":
        expected_owners.append(second_owner.email)
    assert notice["to"] == expected_owners
    assert notice["cc"] == [fallback.email.lower()]
    delivery = database.scalar(select(ContractExpirationNotificationDelivery).where(
        ContractExpirationNotificationDelivery.contract_id == contract.id,
        ContractExpirationNotificationDelivery.channel == "EMAIL",
    ))
    assert delivery and delivery.milestone_key == "d14"
    system = database.scalar(select(Notification).where(
        Notification.recipient_user_id == owner.id,
        Notification.notification_type == "CONTRACT_RENEWAL",
    ))
    assert system and "Warranty" in system.title
    assert contract.end_date.isoformat() in system.message
    second_notices = database.scalars(select(Notification).where(
        Notification.recipient_user_id == second_owner.id,
        Notification.notification_type == "CONTRACT_RENEWAL",
    )).all()
    assert len(second_notices) == (1 if second_scope_outcome == "PENDING" else 0)


def test_warranty_service_draft_copies_selected_branch_and_waits_for_service_sla(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    warranty, _, owner = _contract_data(database)
    warranty.contract_type_id = database.scalar(select(ContractType.id).where(ContractType.code == "WARRANTY"))
    warranty.coverage_validation_level = "FULL"
    warranty.end_date = server_today() + timedelta(days=10)
    first_day = warranty.end_date + timedelta(days=1)
    north = Branch(client_id=warranty.client_id, code="NORTH", name="North branch")
    south = Branch(client_id=warranty.client_id, code="SOUTH", name="South branch")
    database.add_all([north, south])
    database.flush()
    north_rule = ContractCoverage(contract_id=warranty.id, branch_id=north.id)
    south_rule = ContractCoverage(contract_id=warranty.id, branch_id=south.id)
    database.add_all([north_rule, south_rule])
    database.commit()
    path = f"/api/v1/contracts/{warranty.id}/renewal-opportunities"
    renewal = client.post(path, headers=admin_headers, json={
        "idempotency_key": "warranty-service-test", "owner_user_id": owner.id,
        "target_close_date": warranty.end_date.isoformat(), "reason": "Prepare a Service successor",
    })
    assert renewal.status_code == 201, renewal.text
    item_path = f"{path}/{renewal.json()['id']}"
    payload = {
        "contract_number": "SERVICE-NORTH", "name": "North Service Contract",
        "end_date": (first_day + timedelta(days=365)).isoformat(),
        "coverage_ids": [north_rule.id], "version": renewal.json()["version"],
    }
    overlap = client.post(f"{item_path}/service-draft", headers=admin_headers, json={
        **payload, "start_date": warranty.end_date.isoformat(),
    })
    assert overlap.status_code == 409, overlap.text
    draft = client.post(f"{item_path}/service-draft", headers=admin_headers, json=payload)
    assert draft.status_code == 201, draft.text
    linked = draft.json()
    successor = database.get(Contract, linked["successor_contract_id"])
    assert successor is not None and successor.status == "DRAFT"
    assert successor.start_date == first_day and successor.has_sla and successor.sla_policy_id is None
    retry = client.post(f"{item_path}/service-draft", headers=admin_headers, json=payload)
    assert retry.status_code == 201, retry.text
    assert retry.json()["successor_contract_id"] == successor.id
    assert retry.json()["version"] == linked["version"]
    mapping = {line["coverage_id"]: line for line in linked["lines"]}
    assert mapping[south_rule.id]["outcome"] == "PENDING"
    copied = database.scalars(select(ContractCoverage).where(ContractCoverage.contract_id == successor.id)).one()
    assert copied.branch_id == north.id
    assert mapping[north_rule.id]["successor_coverage_id"] == copied.id
    assert not warranty_has_full_service_successor(database, warranty)
    close_payload = {
        "stage": "CLOSED", "outcome": "PARTIAL", "successor_contract_id": successor.id,
        "version": linked["version"], "reason": "North Service scope approved",
        "lines": [{"coverage_id": south_rule.id, "outcome": "EXCLUDED"}],
    }
    close = client.put(item_path, headers=admin_headers, json=close_payload)
    assert close.status_code == 409, close.text
    assert "SUCCESSOR_SLA_NOT_READY" in close.text

    policy = SlaPolicy(code="SERVICE-NORTH", name="North Service SLA", calendar_id=successor.calendar_id)
    database.add(policy)
    database.flush()
    successor.sla_policy_id = policy.id
    database.add(SlaTarget(policy_id=policy.id, priority="P1", first_response_minutes=15, resolution_minutes=60))
    database.commit()
    close = client.put(item_path, headers=admin_headers, json=close_payload)
    assert close.status_code == 200, close.text
    database.refresh(successor)
    assert successor.status == "ACTIVE"
    assert not warranty_has_full_service_successor(database, warranty)
    coverage_url = "/api/v1/contracts/client-coverage"
    coverage_params = {"client_id": warranty.client_id}
    coverage = client.get(coverage_url, params=coverage_params, headers=admin_headers)
    assert coverage.status_code == 200, coverage.text
    warranty_term = next(row for row in coverage.json()["items"] if row["id"] == warranty.id)
    assert warranty_term["warranty_outstanding_scopes"] == ["South branch"]
    assert not warranty_term["warranty_follow_up_due"]
    successor.start_date = first_day + timedelta(days=1)
    database.commit()
    coverage = client.get(coverage_url, params=coverage_params, headers=admin_headers)
    assert coverage.status_code == 200, coverage.text
    warranty_term = next(row for row in coverage.json()["items"] if row["id"] == warranty.id)
    assert warranty_term["warranty_service_gaps"] == [{
        "scope": "North branch", "start_date": first_day.isoformat(), "end_date": first_day.isoformat(),
        "service_start_date": successor.start_date.isoformat(),
    }]
    successor.start_date = first_day
    database.commit()
    for day, expected in ((warranty.end_date, warranty.id), (first_day, successor.id)):
        status, selected, _ = evaluate_entitlement(
            database, client_id=warranty.client_id, branch_id=north.id, on_date=day,
        )
        assert status == "COVERED" and selected and selected.id == expected
    second_renewal = client.post(path, headers=admin_headers, json={
        "idempotency_key": "warranty-service-south", "owner_user_id": owner.id,
        "target_close_date": warranty.end_date.isoformat(), "reason": "Prepare the South Branch Service successor",
    })
    assert second_renewal.status_code == 201, second_renewal.text
    second_path = f"{path}/{second_renewal.json()['id']}"
    south_payload = {
        **payload, "contract_number": "SERVICE-SOUTH", "name": "South Service Contract",
    }
    duplicate_scope = client.post(f"{second_path}/service-draft", headers=admin_headers, json=south_payload)
    assert duplicate_scope.status_code == 409, duplicate_scope.text
    assert "WARRANTY_SCOPE_ALREADY_ASSIGNED" in duplicate_scope.text
    second_draft = client.post(f"{second_path}/service-draft", headers=admin_headers, json={
        **south_payload, "coverage_ids": [south_rule.id],
    })
    assert second_draft.status_code == 201, second_draft.text
    database.add_all([
        SiteSetting(key="contract_expiration_notifications_enabled", value="true"),
        SiteSetting(key="contract_expiration_notification_to_user_ids", value=json.dumps([owner.id])),
    ])
    database.commit()
    process_contract_lifecycle(database, server_today())
    reminder = database.scalars(select(Notification).where(
        Notification.deduplication_key.like(f"contract-lifecycle:{warranty.id}:%"),
    )).one()
    email = database.scalars(select(EventOutbox).where(
        EventOutbox.event_type == "CONTRACT_EXPIRATION_EMAIL",
        EventOutbox.aggregate_id == str(warranty.id),
    )).one()
    for message in (reminder.message, json.loads(email.payload_json)["body"]):
        assert "South branch" in message
        assert "North branch" not in message

    south_successor = database.get(Contract, second_draft.json()["successor_contract_id"])
    assert south_successor is not None
    south_successor.sla_policy_id = policy.id
    database.commit()
    second_close = client.put(second_path, headers=admin_headers, json={
        **close_payload, "successor_contract_id": south_successor.id, "version": second_draft.json()["version"],
        "lines": [{"coverage_id": north_rule.id, "outcome": "EXCLUDED"}],
    })
    assert second_close.status_code == 200, second_close.text
    database.refresh(south_successor)
    assert warranty_has_full_service_successor(database, warranty)
    coverage = client.get(coverage_url, params=coverage_params, headers=admin_headers)
    assert coverage.status_code == 200, coverage.text
    warranty_term = next(row for row in coverage.json()["items"] if row["id"] == warranty.id)
    assert warranty_term["warranty_outstanding_scopes"] == []
    process_contract_lifecycle(database, warranty.end_date)
    deliveries = database.scalars(select(ContractExpirationNotificationDelivery).where(
        ContractExpirationNotificationDelivery.contract_id == warranty.id,
    )).all()
    assert {delivery.channel for delivery in deliveries} == {"SYSTEM", "EMAIL"}
    assert len(deliveries) == 2
    assert all(delivery.milestone_key == "d14" for delivery in deliveries)

    warranty_policy = SlaPolicy(code="WARRANTY-ORIGINAL", name="Warranty SLA", calendar_id=warranty.calendar_id)
    other_branch = Branch(client_id=warranty.client_id, code="UNAFFECTED", name="Unaffected branch")
    other_term = Contract(
        contract_number="UNAFFECTED-SUPPORT", name="Unaffected support", client_id=warranty.client_id,
        calendar_id=warranty.calendar_id, start_date=warranty.start_date, end_date=first_day + timedelta(days=30),
        coverage_validation_level="FULL", status="ACTIVE",
    )
    visit_type = VisitType(code="UNAFFECTED", name="Unaffected visit")
    database.add_all([warranty_policy, other_branch, other_term, visit_type])
    database.flush()
    ticket = Ticket(
        client_id=warranty.client_id, branch_id=north.id, contract_id=warranty.id,
        ticket_type_id=database.scalar(select(TicketType.id).limit(1)),
        status_id=database.scalar(select(TicketStatus.id).limit(1)),
        subject="Warranty request open at transition", description="Retain the original SLA clock.",
        impact="MEDIUM", urgency="MEDIUM", priority="P2", created_by_user_id=owner.id,
    )
    database.add_all([ticket, ContractCoverage(contract_id=other_term.id, branch_id=other_branch.id)])
    database.flush()
    started_at = datetime.combine(warranty.end_date, time(16), tzinfo=server_timezone())
    clock = TicketSlaClock(
        ticket_id=ticket.id, contract_id=warranty.id, policy_id=warranty_policy.id, clock_type="FIRST_RESPONSE",
        target_minutes=60, started_at=started_at, due_at=started_at + timedelta(hours=1),
        state="RUNNING", calculation_version="3.0",
    )
    visit = ClientVisitEntitlement(
        contract_id=other_term.id, client_id=warranty.client_id, visit_type_id=visit_type.id,
        service_period_start=other_term.start_date, service_period_end=other_term.end_date,
        allowed_visits=2, recurrence="MONTHLY", scheduling_mode="MANUAL",
        default_duration_minutes=60, created_by_user_id=owner.id,
    )
    database.add_all([clock, visit])
    database.commit()
    database.refresh(clock)
    original_snapshot = (clock.contract_id, clock.policy_id, clock.target_minutes, clock.due_at, clock.state)
    process_contract_lifecycle(database, first_day)
    database.refresh(ticket)
    database.refresh(clock)
    database.refresh(visit)
    assert warranty.status == "EXPIRED"
    assert ticket.contract_id == warranty.id
    assert (clock.contract_id, clock.policy_id, clock.target_minutes, clock.due_at, clock.state) == original_snapshot
    assert visit.status == "ACTIVE" and visit.allowed_visits == 2
    for branch_id, contract_id in ((north.id, successor.id), (other_branch.id, other_term.id)):
        state, selected, _ = evaluate_entitlement(
            database, client_id=warranty.client_id, branch_id=branch_id, on_date=first_day,
        )
        assert state == "COVERED" and selected is not None and selected.id == contract_id


@pytest.mark.parametrize("south_handled", ["uncovered", "in_renewal", "service"])
def test_overdue_warranty_assigns_only_uncovered_scope_once(database: Session, south_handled: str) -> None:
    warranty, _, owner = _contract_data(database)
    today = server_today()
    warranty.contract_type_id = database.scalar(select(ContractType.id).where(ContractType.code == "WARRANTY"))
    warranty.start_date = today - timedelta(days=30)
    warranty.end_date = today - timedelta(days=1)
    warranty.coverage_validation_level = "FULL"
    branches = [Branch(client_id=warranty.client_id, code=code, name=code) for code in ("NORTH", "SOUTH")]
    successor = Contract(
        contract_number="WARRANTY-SERVICE-NORTH",
        name="North Service",
        client_id=warranty.client_id,
        contract_type_id=database.scalar(select(ContractType.id).where(ContractType.code == "SERVICE")),
        coverage_validation_level="FULL",
        calendar_id=warranty.calendar_id,
        start_date=today,
        end_date=today + timedelta(days=365),
        status="ACTIVE",
        is_active=True,
        has_sla=False,
    )
    database.add_all([successor, *branches])
    database.flush()
    north, south = [ContractCoverage(contract_id=warranty.id, branch_id=branch.id) for branch in branches]
    target = ContractCoverage(contract_id=successor.id, branch_id=branches[0].id)
    renewal = ContractRenewalOpportunity(
        source_contract_id=warranty.id, successor_contract_id=successor.id,
        idempotency_key="north-renewed", stage="CLOSED", outcome="RENEWED",
        owner_user_id=owner.id, created_by_user_id=owner.id, target_close_date=warranty.end_date,
        reason="North Service approved",
    )
    database.add_all([north, south, target, renewal])
    database.flush()
    database.add_all([
        ContractRenewalLine(
            opportunity_id=renewal.id, coverage_id=north.id, outcome="RENEWED", successor_coverage_id=target.id,
        ),
        SiteSetting(key="contract_expiration_notifications_enabled", value="true"),
        SiteSetting(key="contract_expiration_notification_to_user_ids", value=json.dumps([owner.id])),
    ])
    if south_handled == "in_renewal":
        south_renewal = ContractRenewalOpportunity(
            source_contract_id=warranty.id, idempotency_key="south-in-progress",
            owner_user_id=owner.id, created_by_user_id=owner.id, target_close_date=today,
            reason="South Service in progress",
        )
        database.add(south_renewal)
        database.flush()
        database.add(ContractRenewalLine(opportunity_id=south_renewal.id, coverage_id=south.id))
    elif south_handled == "service":
        south_target = ContractCoverage(contract_id=successor.id, branch_id=branches[1].id)
        database.add(south_target)
        database.flush()
        database.add(ContractRenewalLine(
            opportunity_id=renewal.id, coverage_id=south.id, outcome="RENEWED",
            successor_coverage_id=south_target.id,
        ))
    database.commit()

    metrics: dict[str, int] = {}
    process_contract_lifecycle(database, today=today, metrics=metrics)
    assert metrics["warranty_follow_ups"] == (1 if south_handled == "uncovered" else 0)
    process_contract_lifecycle(database, today=today, metrics=metrics)
    assert metrics["warranty_follow_ups"] == 0
    if south_handled != "uncovered":
        assert not database.scalars(select(ContractRenewalOpportunity).where(
            ContractRenewalOpportunity.source_contract_id == warranty.id,
            ContractRenewalOpportunity.idempotency_key.like("warranty-overdue:%"),
        )).all()
        return
    follow_up = database.scalars(select(ContractRenewalOpportunity).where(
        ContractRenewalOpportunity.source_contract_id == warranty.id,
        ContractRenewalOpportunity.stage == "IDENTIFIED",
    )).one()
    assert follow_up.owner_user_id == owner.id
    assert follow_up.target_close_date == warranty.end_date
    assert database.scalars(select(ContractRenewalLine.coverage_id).where(
        ContractRenewalLine.opportunity_id == follow_up.id,
    )).all() == [south.id]
    task = database.scalars(select(ContractRenewalTask).where(
        ContractRenewalTask.opportunity_id == follow_up.id,
    )).one()
    assert task.assigned_user_id == owner.id and task.status == "OPEN"
    assert len(database.scalars(select(Notification).where(
        Notification.deduplication_key.like(f"warranty-overdue:{follow_up.id}:%"),
    )).all()) == 1
    assert not database.scalars(select(EventOutbox).where(
        EventOutbox.event_type == "CONTRACT_EXPIRATION_EMAIL",
        EventOutbox.aggregate_id == str(warranty.id),
    )).all()


def test_reviewed_scoped_warranty_backfill_previews_and_retries_without_changing_terms(database: Session) -> None:
    warranty, service_catalog, actor = _contract_data(database)
    warranty.contract_type_id = database.scalar(select(ContractType.id).where(ContractType.code == "WARRANTY"))
    warranty.coverage_validation_level = "FULL"
    warranty.start_date = server_today() - timedelta(days=30)
    warranty.end_date = server_today() - timedelta(days=1)
    service = Contract(
        contract_number="VERIFIED-SERVICE", name="Verified Service", client_id=warranty.client_id,
        contract_type_id=database.scalar(select(ContractType.id).where(ContractType.code == "SERVICE")),
        calendar_id=warranty.calendar_id, has_sla=False, coverage_validation_level="FULL",
        status="ACTIVE", start_date=server_today(), end_date=server_today() + timedelta(days=30),
    )
    database.add(service)
    database.flush()
    source = ContractCoverage(contract_id=warranty.id, service_id=service_catalog.id)
    target = ContractCoverage(contract_id=service.id, service_id=service_catalog.id)
    database.add_all([source, target])
    database.commit()
    batch = ReviewedBatch.model_validate({"successors": [{
        "warranty_id": warranty.id, "service_id": service.id, "owner_id": actor.id,
        "coverage_map": {source.id: target.id}, "review_reference": "Contracts approval 123",
    }]})
    before = (warranty.end_date, service.start_date, service.status, service.has_sla)
    assert backfill_batch(database, batch, actor)[0]["status"] == "ready"
    assert database.scalar(select(ContractRenewalOpportunity.id)) is None
    assert backfill_batch(database, batch, actor, apply=True)[0]["status"] == "linked"
    database.commit()
    assert backfill_batch(database, batch, actor, apply=True)[0]["status"] == "already_linked"
    assert len(database.scalars(select(ContractRenewalOpportunity)).all()) == 1
    assert warranty_has_full_service_successor(database, warranty, include_historical=True)
    assert (warranty.end_date, service.start_date, service.status, service.has_sla) == before
    assert database.scalar(select(EventOutbox.id)) is None


def test_warranty_inventory_identifies_review_candidates_without_writes(database: Session) -> None:
    warranty, _, owner = _contract_data(database)
    today = server_today()
    warranty.start_date = today - timedelta(days=30)
    warranty.end_date = today - timedelta(days=1)
    warranty.contract_type_id = database.scalar(select(ContractType.id).where(ContractType.code == "WARRANTY"))
    service_type_id = database.scalar(select(ContractType.id).where(ContractType.code == "SERVICE"))
    overlap, candidate = [
        Contract(
            name=number, contract_number=number, client_id=warranty.client_id,
            start_date=start, end_date=today + timedelta(days=60), contract_type_id=service_type_id,
            calendar_id=warranty.calendar_id, status="ACTIVE", has_sla=False,
        )
        for number, start in (("OVERLAP", warranty.end_date), ("CANDIDATE", today))
    ]
    matched, unmatched = [
        ProjectHandover(
            project_number=number, project_name=number, client_id=warranty.client_id,
            delivered_by_user_id=owner.id, acceptance_date=start, warranty_months=1,
        )
        for number, start in (("MATCHED", warranty.start_date), ("UNMATCHED", None))
    ]
    database.add_all([overlap, candidate, matched, unmatched])
    database.commit()

    report = build_inventory(database, today)
    assert report["warranties_scanned"] == 1
    assert [entry["handover_id"] for entry in report["unmatched_handovers"]] == [unmatched.id]
    record = report["warranties"][0]
    assert record["candidate_handover_ids"] == [matched.id]
    assert record["candidate_service_contract_ids"] == [candidate.id]
    assert record["potential_overlapping_contract_ids"] == [overlap.id]
    assert not record["gap_free_service_transition"]
    assert report["issue_counts"]["missing_or_ineligible_owner"] == 1
    assert report["issue_counts"]["no_linked_successor"] == 1
    assert not database.new and not database.dirty and not database.deleted


def test_expired_warranty_without_a_successor_is_visible_for_client_follow_up(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    warranty, _, _ = _contract_data(database)
    warranty.contract_type_id = database.scalar(select(ContractType.id).where(ContractType.code == "WARRANTY"))
    warranty.end_date = server_today() - timedelta(days=1)
    warranty.status = "EXPIRED"
    warranty.is_active = False
    database.commit()
    response = client.get("/api/v1/contracts/client-coverage", headers=admin_headers, params={
        "client_id": warranty.client_id,
    })
    assert response.status_code == 200, response.text
    term = next(item for item in response.json()["items"] if item["id"] == warranty.id)
    assert term["warranty_follow_up_due"] is True
    assert term["successor_ids"] == []


def test_calendar_edit_uses_clock_snapshot_and_anchor(database: Session) -> None:
    contract, _, owner = _contract_data(database)
    calendar = database.get(BusinessCalendar, contract.calendar_id)
    other = BusinessCalendar(
        code="OTHER-SNAPSHOT", name="Other calendar", timezone=calendar.timezone
    )
    database.add(other)
    database.flush()
    policy = SlaPolicy(code="SNAPSHOT-POLICY", name="Snapshot", calendar_id=other.id)
    database.add(policy)
    database.flush()
    tickets = [
        Ticket(
            client_id=contract.client_id,
            ticket_type_id=database.scalar(select(TicketType.id)),
            status_id=database.scalar(select(TicketStatus.id)),
            subject="Calendar snapshot",
            description="Clock calendar regression",
            impact="MEDIUM",
            urgency="MEDIUM",
            priority="P2",
            created_by_user_id=owner.id,
        )
        for _ in range(2)
    ]
    database.add_all(tickets)
    database.flush()
    anchor = datetime.combine(server_today(), time(12), tzinfo=server_timezone())
    running = TicketSlaClock(
        ticket_id=tickets[0].id,
        clock_type="FIRST_RESPONSE",
        policy_id=policy.id,
        calendar_id=calendar.id,
        started_at=anchor - timedelta(days=2),
        start_anchor_at=anchor,
        target_minutes=60,
        warning_percent=75,
        due_at=server_now(),
        state="RUNNING",
        calculation_version="3.0",
    )
    paused = TicketSlaClock(
        ticket_id=tickets[1].id,
        clock_type="FIRST_RESPONSE",
        policy_id=policy.id,
        calendar_id=calendar.id,
        started_at=anchor,
        target_minutes=60,
        warning_percent=75,
        due_at=anchor,
        state="PAUSED",
        calculation_version="3.0",
    )
    database.add_all([running, paused])
    database.commit()
    update_calendar_schedule(
        calendar.id,
        CalendarScheduleWrite(
            timezone=calendar.timezone,
            days=[
                CalendarDayWrite(
                    weekday=i, start_time=time(9), end_time=time(17), is_working_day=True
                )
                for i in range(7)
            ],
        ),
        database,
        owner,
    )
    assert running.due_at == calculate_due_at(database, calendar.id, anchor, 60)
    assert paused.due_at == anchor


def test_reassignment_synchronizes_task_and_rejects_stale_updates(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    contract, successor, source, target, owner, opportunity_id, payload = renewal_fixture(
        client, admin_headers, database
    )
    replacement = User(
        full_name="Renewal replacement",
        username="renewal-replacement",
        username_normalized="renewal-replacement",
        email="replacement@example.com",
        email_normalized="replacement@example.com",
        password_hash="unused",
        user_type="EMPLOYEE",
        is_active=True,
    )
    database.add(replacement)
    database.flush()
    profile_id = database.scalar(
        select(UserProfile.profile_id).where(UserProfile.user_id == owner.id)
    )
    database.add(
        UserProfile(
            user_id=replacement.id,
            profile_id=profile_id,
            assigned_by_user_id=owner.id,
            is_active=True,
        )
    )
    database.commit()
    due = server_today() + timedelta(days=5)
    request = {
        "stage": "NEGOTIATION",
        "reason": "New owner and due date",
        "owner_user_id": replacement.id,
        "target_close_date": str(due),
        "version": 1,
    }
    url = f"/api/v1/contracts/{contract.id}/renewal-opportunities/{opportunity_id}"
    response = client.put(url, headers=admin_headers, json=request)
    assert response.status_code == 200, response.text
    database.expire_all()
    task = database.scalar(
        select(ContractRenewalTask).where(ContractRenewalTask.opportunity_id == opportunity_id)
    )
    assert task.assigned_user_id == replacement.id and task.due_at.date() == due
    recipients = set(
        database.scalars(
            select(Notification.recipient_user_id).where(
                Notification.notification_type == "CONTRACT_RENEWAL_UPDATED"
            )
        )
    )
    assert recipients == {owner.id, replacement.id}
    stale = client.put(url, headers=admin_headers, json={**request, "reason": "Stale overwrite"})
    assert stale.status_code == 409 and stale.json()["error"]["code"] == "STALE_RENEWAL"


def test_owner_list_excludes_employees_without_contract_permission(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    contract, _, owner = _contract_data(database)
    outsider = User(
        full_name="No contract permission",
        username="no-contract",
        username_normalized="no-contract",
        email="no-contract@example.com",
        email_normalized="no-contract@example.com",
        password_hash="unused",
        user_type="EMPLOYEE",
        is_active=True,
    )
    database.add(outsider)
    database.commit()
    result = client.get(f"/api/v1/contracts/{contract.id}/renewal-owners", headers=admin_headers)
    assert result.status_code == 200
    assert owner.id in {row["id"] for row in result.json()}
    assert outsider.id not in {row["id"] for row in result.json()}
    denied = client.post(
        f"/api/v1/contracts/{contract.id}/renewal-opportunities",
        headers=admin_headers,
        json={
            "idempotency_key": "ineligible-owner-001",
            "owner_user_id": outsider.id,
            "target_close_date": str(server_today()),
            "reason": "Owner must have access",
        },
    )
    assert denied.status_code == 409


def test_renewing_future_term_keeps_ticket_creation_covered(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    contract, successor, source, target, owner, opportunity_id, payload = renewal_fixture(
        client, admin_headers, database
    )
    closed = client.put(
        f"/api/v1/contracts/{contract.id}/renewal-opportunities/{opportunity_id}",
        headers=admin_headers,
        json=payload,
    )
    assert closed.status_code == 200, closed.text
    created = client.post(
        "/api/v1/tickets",
        headers=admin_headers,
        json={
            "client_id": contract.client_id,
            "contract_id": contract.id,
            "ticket_type_id": database.scalar(select(TicketType.id)),
            "service_id": source.service_id,
            "subject": "Support after renewal signing",
            "description": "Current term must remain covered",
            "impact": "MEDIUM",
            "urgency": "MEDIUM",
            "priority": "P2",
        },
    )
    assert created.status_code == 201, created.text
    assert created.json()["contract_id"] == contract.id
    assert created.json()["entitlement_status"] == "COVERED"


def test_successor_sla_can_be_prepared_during_negotiation(client, admin_headers, database):
    contract, successor, source, target, owner, opportunity_id, payload = renewal_fixture(client, admin_headers, database)
    successor.has_sla = True
    database.commit()
    response = client.put(f"/api/v1/contracts/{contract.id}/renewal-opportunities/{opportunity_id}", headers=admin_headers, json={
        "stage": "NEGOTIATION", "successor_contract_id": successor.id, "version": 1,
        "reason": "Prepare SLA before signing",
    })
    assert response.status_code == 200, response.text
    rejected = client.put(f"/api/v1/contracts/{contract.id}/renewal-opportunities/{opportunity_id}", headers=admin_headers, json={**payload, "version": 2})
    assert rejected.status_code == 409
    assert rejected.json()["error"]["code"] == "SUCCESSOR_SLA_NOT_READY"


def test_contract_notice_is_independent_of_a_delivered_global_milestone(
    database: Session,
) -> None:
    contract, _, owner = _contract_data(database)
    today = server_today()
    contract.end_date = today + timedelta(days=25)
    contract.renewal_notice_date = today + timedelta(days=1)
    database.add_all([
        SiteSetting(key="contract_expiration_notifications_enabled", value="true"),
        SiteSetting(key="contract_expiration_notification_to_user_ids", value=json.dumps([owner.id])),
    ])
    database.commit()

    process_contract_lifecycle(database, today)
    process_contract_lifecycle(database, today + timedelta(days=1))
    process_contract_lifecycle(database, today + timedelta(days=1))

    deliveries = list(database.scalars(select(ContractExpirationNotificationDelivery).where(
        ContractExpirationNotificationDelivery.contract_id == contract.id,
    )))
    expected = {"d30", f"notice:{contract.renewal_notice_date}"}
    assert {row.milestone_key for row in deliveries if row.channel == "SYSTEM"} == expected
    assert {row.milestone_key for row in deliveries if row.channel == "EMAIL"} == expected
    assert len(deliveries) == 4
