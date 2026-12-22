from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.modules.clients.models import ClientStatus
from app.modules.contracts.models import SlaPolicy, SlaPolicyVersion, SlaTarget, SlaTargetVersion
from app.modules.iam.models import AuditLog, User
from app.modules.tickets.models import Ticket, TicketSatisfaction, TicketType, TicketWorklog


def _ticket(client: TestClient, headers: dict[str, str], database: Session) -> int:
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    crm = client.post("/api/v1/clients", headers=headers, json={"code": "GOVERNANCE", "name": "Governance Client", "status_id": status_id})
    ticket_type_id = database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT"))
    result = client.post("/api/v1/tickets", headers=headers, json={"ticket_type_id": ticket_type_id, "client_id": crm.json()["id"], "impact": "MEDIUM", "urgency": "MEDIUM", "subject": "Governed worklog ticket", "description": "Ticket used to verify governed worklog behavior."})
    assert result.status_code == 201, result.text
    return result.json()["id"]


def test_sla_publication_is_immutable(client: TestClient, admin_headers: dict[str, str], database: Session) -> None:
    policy = database.scalar(select(SlaPolicy).where(SlaPolicy.code == "DEFAULT_SUPPORT"))
    target = database.scalar(select(SlaTarget).where(SlaTarget.policy_id == policy.id))
    original_version = database.scalar(select(SlaPolicyVersion).where(
        SlaPolicyVersion.policy_id == policy.id,
        SlaPolicyVersion.version == policy.version,
    ))
    original_target = database.scalar(select(SlaTargetVersion).where(
        SlaTargetVersion.policy_version_id == original_version.id,
        SlaTargetVersion.source_target_id == target.id,
    ))
    old_minutes = target.resolution_minutes
    target.resolution_minutes += 15
    policy.version += 1
    database.commit()
    published = client.post(f"/api/v1/sla-policies/{policy.id}/publish", headers=admin_headers)
    assert published.status_code == 201, published.text
    database.expire_all()
    versions = list(database.scalars(select(SlaPolicyVersion).where(SlaPolicyVersion.policy_id == policy.id).order_by(SlaPolicyVersion.version)))
    assert len(versions) == 2
    assert versions[0].status == "RETIRED"
    assert target.resolution_minutes == old_minutes + 15
    assert original_target.resolution_minutes == old_minutes


def test_worklog_overlap_and_approval(client: TestClient, admin_headers: dict[str, str], database: Session) -> None:
    ticket_id = _ticket(client, admin_headers, database)
    start = server_now() - timedelta(hours=2)
    payload = {"started_at": start.isoformat(), "ended_at": (start + timedelta(minutes=45)).isoformat(), "notes": "Investigated and reproduced the reported issue."}
    created = client.post(f"/api/v1/tickets/{ticket_id}/worklogs", headers=admin_headers, json=payload)
    assert created.status_code == 201, created.text
    assert created.json()["duration_minutes"] == 45
    overlap = client.post(f"/api/v1/tickets/{ticket_id}/worklogs", headers=admin_headers, json={**payload, "started_at": (start + timedelta(minutes=15)).isoformat()})
    assert overlap.status_code == 409
    worklog_id = created.json()["id"]
    submitted = client.post(f"/api/v1/tickets/{ticket_id}/worklogs/{worklog_id}/submit", headers=admin_headers)
    approved = client.post(f"/api/v1/tickets/{ticket_id}/worklogs/{worklog_id}/decision", headers=admin_headers, json={"approved": True, "version": submitted.json()["version"]})
    assert approved.status_code == 200, approved.text
    assert approved.json()["status"] == "APPROVED"
    assert database.get(TicketWorklog, worklog_id).approved_by_user_id is not None


def test_historical_draft_is_visible_separately_from_approved_hours(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    ticket_id = _ticket(client, admin_headers, database)
    ticket = database.get(Ticket, ticket_id)
    assert ticket is not None
    start = server_now() - timedelta(hours=2)
    created = client.post(f"/api/v1/tickets/{ticket_id}/worklogs", headers=admin_headers, json={
        "started_at": start.isoformat(), "ended_at": (start + timedelta(minutes=30)).isoformat(),
        "notes": "Historical comparison estimate. Verify before submitting.",
    })
    assert created.status_code == 201, created.text
    path = f"/api/v1/clients/{ticket.client_id}/working-hours"
    params = {"date_from": start.date().isoformat(), "date_to": server_now().date().isoformat()}
    result = client.get(path, headers=admin_headers, params=params)
    assert result.status_code == 200, result.text
    assert result.json()["total_minutes"] == 0
    assert result.json()["pending_historical_worklogs"] == {"minutes": 30, "worklogs": 1}
    log_path = f"/api/v1/tickets/{ticket_id}/worklogs/{created.json()['id']}"
    submitted = client.post(f"{log_path}/submit", headers=admin_headers)
    approved = client.post(f"{log_path}/decision", headers=admin_headers, json={
        "approved": True, "version": submitted.json()["version"],
    })
    assert approved.status_code == 200, approved.text
    result = client.get(path, headers=admin_headers, params=params).json()
    assert result["total_minutes"] == 30
    assert "pending_historical_worklogs" not in result


def test_ticket_resolution_automatically_approves_tracked_time(
    client: TestClient, admin_headers: dict[str, str], database: Session, monkeypatch,
) -> None:
    first_id = _ticket(client, admin_headers, database)
    first = database.get(Ticket, first_id)
    other = client.post("/api/v1/tickets", headers=admin_headers, json={
        "ticket_type_id": first.ticket_type_id, "client_id": first.client_id,
        "impact": "MEDIUM", "urgency": "MEDIUM", "subject": "Second timed ticket",
        "description": "Verifies that a timer switch pauses the first ticket.",
    })
    assert other.status_code == 201, other.text
    second_id = other.json()["id"]
    base = server_now().replace(second=0, microsecond=0) - timedelta(hours=4)
    now = base
    monkeypatch.setattr("app.modules.tickets.service.server_now", lambda: now)
    monkeypatch.setattr("app.modules.tickets.routes.server_now", lambda: now)

    def transition(ticket_id: int, status: str, version: int, **fields):
        return client.post(f"/api/v1/tickets/{ticket_id}/transition", headers=admin_headers, json={
            "to_status_code": status, "version": version, **fields,
        })

    first_started = transition(first_id, "IN_PROGRESS", first.version)
    assert first_started.status_code == 200, first_started.text
    now = base + timedelta(minutes=30)
    second_started = transition(second_id, "IN_PROGRESS", other.json()["version"])
    assert second_started.status_code == 200, second_started.text
    state = client.get(f"/api/v1/tickets/{first_id}/work-timer", headers=admin_headers)
    assert state.json()["running_ticket_id"] == second_id
    manual = client.post(f"/api/v1/tickets/{first_id}/worklogs", headers=admin_headers, json={
        "started_at": (base + timedelta(minutes=10)).isoformat(),
        "ended_at": (base + timedelta(minutes=20)).isoformat(),
        "notes": "Meeting minutes already recorded manually.",
    })
    assert manual.status_code == 201, manual.text
    now = base + timedelta(minutes=45)
    resolved = transition(
        first_id, "RESOLVED", first_started.json()["version"],
        resolution_summary="Service restored.", root_cause_summary="Configuration issue.",
    )
    assert resolved.status_code == 200, resolved.text
    logs = client.get(f"/api/v1/tickets/{first_id}/worklogs", headers=admin_headers).json()
    automatic = [row for row in logs if row["is_automatic"]]
    assert [(row["status"], row["duration_minutes"]) for row in automatic] == [("APPROVED", 10), ("APPROVED", 10)]
    assert all(row["approved_at"] is not None for row in automatic)
    assert next(row for row in logs if not row["is_automatic"])["status"] == "DRAFT"
    row = automatic[0]
    path = f"/api/v1/tickets/{first_id}/worklogs/{row['id']}"
    decision = client.post(f"{path}/decision", headers=admin_headers, json={"version": row["version"], "approved": True})
    assert decision.status_code == 409
    hours = client.get(
        f"/api/v1/clients/{first.client_id}/working-hours", headers=admin_headers,
        params={"date_from": base.date().isoformat(), "date_to": now.date().isoformat()},
    )
    assert hours.status_code == 200, hours.text
    assert hours.json()["total_minutes"] == 20
    locked = client.patch(path, headers=admin_headers, json={
        "version": row["version"], "notes": "Attempts to update approved time.",
    })
    assert locked.status_code == 403
    assert client.get(f"/api/v1/tickets/{second_id}/worklogs", headers=admin_headers).json() == []
    now = base + timedelta(hours=3)
    pending = transition(
        second_id, "PENDING_INTERNAL", second_started.json()["version"],
        reason="Waiting for the infrastructure team.",
        pending_follow_up_at=(now + timedelta(days=1)).isoformat(),
    )
    assert pending.status_code == 200, pending.text
    assert client.get(f"/api/v1/tickets/{second_id}/work-timer", headers=admin_headers).json()["running_ticket_id"] is None
    now += timedelta(minutes=20)
    completed = transition(
        second_id, "RESOLVED", pending.json()["version"],
        resolution_summary="Infrastructure fixed the issue.", root_cause_summary="Service configuration.",
    )
    assert completed.status_code == 200, completed.text
    second_logs = client.get(f"/api/v1/tickets/{second_id}/worklogs", headers=admin_headers).json()
    assert [row["duration_minutes"] for row in second_logs] == [120]


def test_worklog_migration_approves_only_untouched_automatic_submissions(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    from alembic.config import Config
    from alembic.migration import MigrationContext
    from alembic.operations import Operations
    from alembic.script import ScriptDirectory

    ticket_id = _ticket(client, admin_headers, database)
    user_id = database.scalar(select(User.id).where(User.username == "admin"))
    start = server_now() - timedelta(hours=2)
    logs = [
        TicketWorklog(
            ticket_id=ticket_id, user_id=user_id, started_at=start + timedelta(minutes=index * 10),
            ended_at=start + timedelta(minutes=(index + 1) * 10), duration_minutes=10,
            notes="Old worklog", status=status, is_automatic=automatic, version=version,
        )
        for index, (status, automatic, version) in enumerate([
            ("SUBMITTED", True, 1), ("SUBMITTED", False, 1),
            ("SUBMITTED", True, 2), ("REJECTED", True, 1),
        ])
    ]
    database.add_all(logs)
    database.flush()
    migration = ScriptDirectory.from_config(Config("alembic.ini")).get_revision(
        "0330_auto_approve_worklogs"
    ).module
    with Operations.context(MigrationContext.configure(database.connection())):
        migration.upgrade()
        migration.upgrade()
    database.expire_all()

    assert [log.status for log in logs] == ["APPROVED", "SUBMITTED", "SUBMITTED", "REJECTED"]
    assert logs[0].approved_at is not None and logs[0].version == 2
    audit = select(AuditLog.entity_id).where(AuditLog.action == "ticket.worklog.auto_approved")
    assert list(database.scalars(audit)) == [str(logs[0].id)]


def test_feedback_metrics_enforce_source_and_minimum_sample(client: TestClient, admin_headers: dict[str, str], database: Session) -> None:
    user = database.scalar(select(User).where(User.username == "admin"))
    now = server_now()
    for index in range(9):
        database.add(TicketSatisfaction(ticket_id=10_000 + index, engineer_user_id=user.id, recipient_email=f"survey{index}@example.com", token_hash=f"{index:064x}", expires_at=now + timedelta(days=1), service_rating=5, engineer_rating=1, submitted_at=now, feedback_source="CUSTOMER", eligibility_status="ELIGIBLE", metric_eligible=True))
    database.commit()
    metric = client.get("/api/v1/tickets/feedback-metrics", headers=admin_headers)
    assert metric.status_code == 200, metric.text
    assert metric.json()["status"] == "INSUFFICIENT_DATA"
    assert metric.json()["average_service_rating"] is None
    assert metric.json()["individual_engineer_score_enabled"] is False
