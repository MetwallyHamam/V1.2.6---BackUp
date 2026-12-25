from datetime import UTC, date, datetime, time, timedelta
from urllib.parse import parse_qs, urlparse

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.clock import as_server_time, server_now
from app.modules.clients.models import ClientStatus, ClientWorkActivity
from app.modules.contracts.models import BusinessCalendar, BusinessCalendarDay, SlaPolicy, SlaTarget, TicketSlaClock
from app.modules.contracts.service import calculate_working_minutes
from app.modules.iam.models import (
    AuditLog,
    Department,
    Permission,
    Profile,
    ProfilePermission,
    User,
    UserClientScope,
    UserProfile,
)
from app.modules.iam.security import hash_password
from app.modules.knowledge_base.models import Article
from app.modules.service_management.models import ChangeRequestDetail, Problem, ProblemTicketLink
from app.modules.ticket_flags.help import apply_development
from app.modules.tickets.models import (
    Ticket,
    TicketSatisfaction,
    TicketStatus,
    TicketStatusHistory,
    TicketType,
    TicketWorklog,
    TicketWorkSession,
)
from app.modules.tickets.satisfaction_tokens import decrypt_satisfaction_token
from app.modules.uat.models import (
    DeploymentPlan,
    DeploymentStep,
    UatCycle,
    UatCycleTest,
    UatTestAttempt,
)
from app.modules.work_assignments.models import WorkAssignment, WorkAssignmentClient


def create_client_record(
    client: TestClient,
    headers: dict[str, str],
    database: Session,
    code: str,
) -> int:
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    response = client.post(
        "/api/v1/clients",
        headers=headers,
        json={"code": code, "name": f"{code} Client", "status_id": status_id},
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


def create_portal_user(database: Session, client_id: int) -> User:
    profile = database.scalar(select(Profile).where(Profile.code == "CLIENT_PORTAL"))
    assert profile is not None
    user = User(
        full_name="Portal User",
        username="portal",
        username_normalized="portal",
        email="portal@example.com",
        email_normalized="portal@example.com",
        password_hash=hash_password("PortalPassword!123"),
        user_type="CLIENT_PORTAL",
    )
    database.add(user)
    database.flush()
    database.add(
        UserProfile(
            user_id=user.id,
            profile_id=profile.id,
            is_primary=True,
            assigned_by_user_id=user.id,
            assignment_reason="Portal test",
        )
    )
    database.add(UserClientScope(user_id=user.id, client_id=client_id))
    database.commit()
    return user


def test_portal_contract_controls_after_hours_intake_and_sla(client, admin_headers, database, monkeypatch):
    client_id = create_client_record(client, admin_headers, database, "AFTER-HOURS")
    portal = create_portal_user(database, client_id)
    login = client.post("/api/v1/auth/login", json={"login": portal.username, "password": "PortalPassword!123"})
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    today = server_now().date()
    monday = today + timedelta(days=(-today.weekday()) % 7)
    after_hours = datetime.combine(monday, time(2), UTC)
    opening = datetime.combine(monday, time(9), UTC)
    calendar = BusinessCalendar(code="AFTER_HOURS_TEST", name="Contract working hours", timezone="UTC")
    database.add(calendar)
    database.flush()
    database.add(BusinessCalendarDay(
        calendar_id=calendar.id, weekday=0, is_working_day=True, start_time=time(9), end_time=time(17),
    ))
    database.commit()
    contract = client.post("/api/v1/contracts", headers=admin_headers, json={
        "contract_number": "AFTER-HOURS", "name": "After hours contract", "client_id": client_id,
        "start_date": str(today - timedelta(days=1)), "end_date": str(today + timedelta(days=30)),
        "calendar_id": calendar.id, "coverage_validation_level": "CONTRACT",
        "allow_after_hours_tickets": False,
    })
    assert contract.status_code == 201, contract.text
    monkeypatch.setattr("app.modules.tickets.service.server_now", lambda: after_hours)
    ticket_data = {
        "client_id": client_id, "ticket_type_id": database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT")),
        "subject": "After-hours support request", "description": "Report sent before contract working hours.",
        "impact": "MEDIUM", "urgency": "MEDIUM", "priority": "P2",
    }
    denied = client.post("/api/v1/portal/tickets", headers=headers, json=ticket_data)
    assert denied.status_code == 409 and denied.json()["error"]["code"] == "CONTRACT_OUTSIDE_WORKING_HOURS"
    assert database.scalar(select(Ticket.id).where(Ticket.client_id == client_id)) is None

    saved = client.patch(f"/api/v1/contracts/{contract.json()['id']}", headers=admin_headers, json={
        "allow_after_hours_tickets": True,
    })
    assert saved.status_code == 200 and saved.json()["allow_after_hours_tickets"] is True
    created = client.post("/api/v1/portal/tickets", headers=headers, json=ticket_data)
    assert created.status_code == 201, created.text
    assert created.json()["entitlement_status"] == "COVERED"
    clocks = list(database.scalars(select(TicketSlaClock).where(TicketSlaClock.ticket_id == created.json()["id"])))
    assert {clock.clock_type for clock in clocks} == {"FIRST_RESPONSE", "RESOLUTION"}
    assert all(clock.calendar_id == calendar.id for clock in clocks)
    assert all(as_server_time(clock.due_at).astimezone(UTC) == opening + timedelta(minutes=clock.target_minutes) for clock in clocks)
    assert calculate_working_minutes(database, calendar.id, after_hours, opening) == 0
    assert calculate_working_minutes(database, calendar.id, after_hours, opening + timedelta(minutes=15)) == 15


def test_service_dashboard_cards_scope_portal_records_and_hide_problem_notes(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    own_client = create_client_record(client, admin_headers, database, "CARDS-OWN")
    other_client = create_client_record(client, admin_headers, database, "CARDS-OTHER")
    portal = create_portal_user(database, own_client)
    type_ids = dict(database.execute(select(TicketType.code, TicketType.id)).all())
    created = []
    for client_id, code in (
        (own_client, "INCIDENT"),
        (own_client, "CHANGE_REQUEST"),
        (other_client, "CHANGE_REQUEST"),
    ):
        response = client.post(
            "/api/v1/tickets",
            headers=admin_headers,
            json={
                "ticket_type_id": type_ids[code],
                "client_id": client_id,
                "impact": "LOW",
                "urgency": "LOW",
                "subject": "Dashboard scope test",
                "description": "Dashboard scope test ticket description.",
            },
        )
        assert response.status_code == 201, response.text
        created.append(response.json())
    problem = Problem(
        problem_number="PRB-CARDS",
        title="Private investigation",
        description="Secret internal notes",
        created_by_user_id=portal.id,
    )
    database.add(problem)
    database.flush()
    database.add(
        ProblemTicketLink(
            problem_id=problem.id, ticket_id=created[0]["id"], linked_by_user_id=portal.id
        )
    )
    database.commit()
    login = client.post(
        "/api/v1/auth/login", json={"login": "portal", "password": "PortalPassword!123"}
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    response = client.get("/api/v1/service-management/dashboard-cards", headers=headers)
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["incidents"]["count"] == 1
    assert data["changes"]["count"] == 1
    assert data["problems"]["count"] == 1
    assert data["changes"]["records"][0]["id"] == created[1]["id"]
    assert data["problems"]["records"][0]["route"] == f"/portal/tickets/{created[0]['id']}"
    assert "Private investigation" not in response.text
    assert "Secret internal notes" not in response.text
    outside = client.get(
        "/api/v1/service-management/dashboard-cards",
        headers=headers,
        params={"client_id": other_client},
    ).json()
    assert all(value["count"] == 0 for value in outside.values())


def test_portal_client_profile_uses_independent_permission_and_client_scope(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    own_client = create_client_record(client, admin_headers, database, "PORTAL-PROFILE")
    other_client = create_client_record(client, admin_headers, database, "OTHER-PROFILE")
    create_portal_user(database, own_client)
    login = client.post(
        "/api/v1/auth/login",
        json={"login": "portal", "password": "PortalPassword!123"},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    own = client.get("/api/v1/portal/client-profile", headers=headers)
    assert own.status_code == 200, own.text
    assert own.json()["client"]["id"] == own_client
    assert set(own.json()["lifecycle"]) == {
        "uat",
        "deployments",
        "incidents",
        "changes",
        "problems",
    }
    assert all(area["count"] == 0 for area in own.json()["lifecycle"].values())
    assert {item["id"] for item in own.json()["clients"]} == {own_client}
    assert "notes" not in own.json()["client"]
    assert "access_credentials" not in own.json()["client"]
    assert (
        client.get(
            "/api/v1/portal/client-profile",
            headers=headers,
            params={"client_id": other_client},
        ).status_code
        == 404
    )

    me = client.get("/api/v1/auth/me", headers=headers).json()
    assert "portal.client_profile.view" in me["permissions"]
    assert "client.profile.view" not in me["permissions"]

    portal_profile = database.scalar(select(Profile).where(Profile.code == "CLIENT_PORTAL"))
    portal_permission = database.scalar(
        select(Permission).where(Permission.code == "portal.client_profile.view")
    )
    assert portal_profile is not None and portal_permission is not None
    database.execute(
        delete(ProfilePermission).where(
            ProfilePermission.profile_id == portal_profile.id,
            ProfilePermission.permission_id == portal_permission.id,
        )
    )
    database.commit()
    denied = client.get("/api/v1/portal/client-profile", headers=headers)
    assert denied.status_code == 403


def test_client_working_hours_use_actual_effort_and_share_the_historical_total(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    client_id = create_client_record(client, admin_headers, database, "HOURS")
    other_client = create_client_record(client, admin_headers, database, "OTHER-HOURS")
    portal_user = create_portal_user(database, client_id)
    login = client.post("/api/v1/auth/login", json={"login": "portal", "password": "PortalPassword!123"})
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    employee_id = database.scalar(select(User.id).where(User.username == "admin"))
    when = datetime(2026, 1, 2, 10)
    later = when + timedelta(hours=1)
    ticket = client.post("/api/v1/tickets", headers=admin_headers, json={
        "ticket_type_id": database.scalar(select(TicketType.id).where(TicketType.code == "CHANGE_REQUEST")),
        "client_id": client_id, "impact": "LOW", "urgency": "LOW",
        "subject": "Change for working hours", "description": "Report customization.",
    })
    assert ticket.status_code == 201, ticket.text
    ticket_id = ticket.json()["id"]
    help_ticket = client.post("/api/v1/tickets", headers=admin_headers, json={
        "ticket_type_id": database.scalar(select(TicketType.id).where(TicketType.code == "SERVICE_REQUEST")),
        "client_id": client_id, "impact": "LOW", "urgency": "LOW",
        "subject": "Development help", "description": "Investigate reporting issue.",
    })
    assert help_ticket.status_code == 201, help_ticket.text
    child = database.get(Ticket, help_ticket.json()["id"])
    department = Department(code="HOURS_DEV", name="Development Hours")
    database.add(department)
    database.flush()
    child.escalation_parent_ticket_id = ticket_id
    child.routed_department_id = department.id
    apply_development(database, child, employee_id, "Routed to Development during SLA pause.")
    database.add_all([
        ChangeRequestDetail(ticket_id=ticket_id, request_kind="UPDATE_EXISTING_FEATURE",
                            purpose="Reporting", detailed_description="Report edits",
                            business_impact="Client reporting", expected_result="Updated report"),
        TicketWorklog(ticket_id=ticket_id, user_id=employee_id, started_at=when, ended_at=later,
                      duration_minutes=60, notes="Customization", status="APPROVED"),
        TicketWorklog(ticket_id=ticket_id, user_id=employee_id, started_at=when, ended_at=later,
                      duration_minutes=60, notes="Pending approval", status="DRAFT"),
        TicketWorklog(ticket_id=child.id, user_id=employee_id, started_at=when, ended_at=later,
                      duration_minutes=30, notes="Development investigation", status="APPROVED"),
    ])
    plan = DeploymentPlan(client_id=client_id, code="HOURS", name="Deployment", owner_user_id=employee_id,
                          created_by_user_id=employee_id, planned_start_at=when, planned_end_at=later,
                          actual_started_at=when, actual_finished_at=later)
    cycle = UatCycle(client_id=client_id, code="UAT-HOURS", title="Acceptance", release_version="1",
                     environment="TEST", coordinator_user_id=employee_id, created_by_user_id=employee_id)
    work = WorkAssignment(title="Investigation", description="Support", created_by_user_id=employee_id,
                          actual_minutes=20, completed_at=when, status="COMPLETED")
    converted = WorkAssignment(title="Converted to ticket", description="Support", created_by_user_id=employee_id,
                               actual_minutes=60, completed_at=when, status="COMPLETED",
                               kpi_source_type="TICKET", kpi_source_id=ticket_id)
    database.add_all([plan, cycle, work, converted])
    database.flush()
    test = UatCycleTest(cycle_id=cycle.id, snapshot_json="{}")
    database.add_all([
        test, DeploymentStep(plan_id=plan.id, title="Deploy", display_order=1,
                             actual_started_at=when, actual_finished_at=when + timedelta(minutes=30)),
        WorkAssignmentClient(client_id=client_id, assignment_id=work.id),
        WorkAssignmentClient(client_id=client_id, assignment_id=converted.id),
    ])
    database.flush()
    database.add_all([
        UatTestAttempt(cycle_test_id=test.id, attempt_number=1, tested_by_user_id=employee_id,
                       tested_at=when, work_minutes=40, result="PASS", actual_result="OK"),
        UatTestAttempt(cycle_test_id=test.id, attempt_number=2, tested_by_user_id=portal_user.id,
                       tested_at=when, work_minutes=40, execution_source="CLIENT",
                       result="PASS", actual_result="OK"),
    ])
    database.commit()

    internal = f"/api/v1/clients/{client_id}/working-hours"
    portal = "/api/v1/portal/client-profile/working-hours"
    log = client.post(f"/api/v1/tickets/{child.id}/worklogs", headers=admin_headers, json={
        "started_at": later.isoformat(), "ended_at": (later + timedelta(minutes=10)).isoformat(),
        "work_category": "INVESTIGATION", "notes": "Investigated the cause.",
    })
    assert log.status_code == 201, log.text
    assert log.json()["work_category"] == "INVESTIGATION"
    log_url = f"/api/v1/tickets/{child.id}/worklogs/{log.json()['id']}"
    submitted = client.post(f"{log_url}/submit", headers=admin_headers)
    assert submitted.status_code == 200, submitted.text
    approved = client.post(f"{log_url}/decision", headers=admin_headers,
                           json={"approved": True, "version": submitted.json()["version"]})
    assert approved.status_code == 200, approved.text
    new_activity = {"work_date": "2026-01-02", "category": "MEETINGS", "minutes": 15, "description": "Private notes"}
    assert client.post(internal, headers=admin_headers, json=new_activity).status_code == 201
    expected = {
        "year": 2026, "total_minutes": 205, "historical": False,
        "change_request_minutes": 100,
        "categories": {"SUPPORT": 50, "MEETINGS": 15, "CUSTOMIZATION": 60, "IMPLEMENTATION": 40,
                       "DEVELOPMENT": 30, "INVESTIGATION": 10},
    }
    assert client.get(internal, params={"year": 2026}, headers=admin_headers).json() == expected
    assert client.get(portal, params={"client_id": client_id, "year": 2026}, headers=portal_headers).json() == expected
    day = {"date_from": "2026-01-02", "date_to": "2026-01-02"}
    daily_summary = client.get(internal, params=day, headers=admin_headers).json()
    assert daily_summary["total_minutes"] == 205
    assert sum(daily_summary["sources"].values()) == 205
    assert daily_summary["sources"]["TICKET_WORKLOGS"] == 100
    portal_day = client.get(portal, params={"client_id": client_id, **day}, headers=portal_headers).json()
    assert portal_day["total_minutes"] == 205
    assert portal_day["change_request_minutes"] == 100
    for category, minutes in expected["categories"].items():
        portal_detail = client.get(
            portal, params={"client_id": client_id, "category": category, **day}, headers=portal_headers,
        )
        assert portal_detail.status_code == 200, portal_detail.text
        assert sum(entry["minutes"] for entry in portal_detail.json()["entries"]) == minutes
    portal_development = client.get(
        portal, params={"client_id": client_id, "category": "DEVELOPMENT", **day}, headers=portal_headers,
    ).json()["entries"][0]
    assert portal_development["ticket_id"] == ticket_id
    assert portal_development["description"] is None
    staff_development = client.get(
        internal, params={"category": "DEVELOPMENT", **day}, headers=admin_headers,
    ).json()["entries"][0]
    assert staff_development["ticket_id"] == child.id
    assert staff_development["description"] == "Development help"
    portal_meetings = client.get(
        portal, params={"client_id": client_id, "category": "MEETINGS", **day}, headers=portal_headers,
    )
    assert "Private notes" not in portal_meetings.text
    assert client.get(f"/api/v1/tickets/{ticket_id}", headers=portal_headers).status_code == 403
    assert client.get(f"/api/v1/tickets/{ticket_id}/worklogs", headers=portal_headers).status_code == 403
    assert client.get(internal, params={**day, "date_from": "2026-01-03"}, headers=admin_headers).status_code == 409
    assert client.get(portal, params={"client_id": other_client}, headers=portal_headers).status_code == 404
    assert client.post(internal, headers=portal_headers, json=new_activity).status_code == 403

    fallback = client.post("/api/v1/tickets", headers=admin_headers, json={
        "ticket_type_id": database.scalar(select(TicketType.id).where(TicketType.code == "SERVICE_REQUEST")),
        "client_id": client_id, "impact": "LOW", "urgency": "LOW",
        "subject": "Legacy support request", "description": "No approved worklog exists.",
    })
    assert fallback.status_code == 201, fallback.text
    fallback_id = fallback.json()["id"]
    resolved = database.scalar(select(TicketStatus.id).where(TicketStatus.code == "RESOLVED"))
    for ticket in database.scalars(select(Ticket).where(Ticket.id.in_([ticket_id, fallback_id]))):
        ticket.status_id = resolved
        ticket.created_at = when
        ticket.resolved_at = later
    database.commit()

    updated = client.get(internal, params=day, headers=admin_headers).json()
    assert updated["total_minutes"] == 205
    assert updated["sources"]["TICKET_WORKLOGS"] == 100

    database.add(ClientWorkActivity(client_id=client_id, year=2026, category="SUPPORT",
                                    minutes=7500, description="Confirmed annual hours", source_key="historical:test",
                                    created_at=datetime(2026, 1, 3)))
    database.commit()
    expected.update(total_minutes=7515, historical=True, change_request_minutes=0,
                    categories={"SUPPORT": 7500, "MEETINGS": 15, "CUSTOMIZATION": 0, "IMPLEMENTATION": 0,
                                "DEVELOPMENT": 0, "INVESTIGATION": 0})
    assert client.get(portal, params={"client_id": client_id, "year": 2026}, headers=portal_headers).json() == expected
    partial = client.get(internal, params=day, headers=admin_headers).json()
    assert partial["total_minutes"] == 15
    assert partial["historical_excluded_through"] == ["2026-01-03"]
    full = client.get(internal, params={"date_from": "2026-01-01", "date_to": "2026-01-03"},
                      headers=admin_headers).json()
    assert full["total_minutes"] == 7515
    assert full["historical"] is True
    database.add(ClientWorkActivity(client_id=client_id, year=2026, work_date=date(2026, 1, 3),
                                    category="SUPPORT", minutes=7500, description="Estimated allocation",
                                    source_key=f"monthly-allocation:test:ticket:{ticket_id}"))
    database.commit()
    allocated = client.get(internal, params={"date_from": "2026-01-03", "date_to": "2026-01-03"},
                           headers=admin_headers).json()
    assert allocated["total_minutes"] == 7500
    assert allocated["estimated"] is True
    assert allocated["sources"]["ESTIMATED"] == 7500
    assert allocated["historical_excluded_through"] == []
    linked_estimate = client.get(
        portal, params={"client_id": client_id, "date_from": "2026-01-03", "date_to": "2026-01-03", "category": "SUPPORT"},
        headers=portal_headers,
    ).json()["entries"]
    assert [(entry["source"], entry["minutes"], entry["ticket_id"]) for entry in linked_estimate] == [
        ("ESTIMATED", 7500, ticket_id),
    ]
    assert linked_estimate[0]["reference"] == database.get(Ticket, ticket_id).ticket_number
    assert client.get(internal, params={"year": 2026}, headers=admin_headers).json()["total_minutes"] == 7515
    database.add(TicketWorklog(
        ticket_id=ticket_id, user_id=employee_id, started_at=datetime(2026, 1, 4, 10),
        ended_at=datetime(2026, 1, 4, 11), duration_minutes=60, notes="After import",
        status="APPROVED",
    ))
    database.commit()
    annual = client.get(internal, params={"year": 2026}, headers=admin_headers).json()
    full_period = client.get(internal, params={"date_from": "2026-01-01", "date_to": "2026-12-31"},
                             headers=admin_headers).json()
    assert annual["total_minutes"] == full_period["total_minutes"] == 7575


def test_portal_user_can_create_change_request(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    portal_client = create_client_record(client, admin_headers, database, "PORTAL-CHANGE")
    create_portal_user(database, portal_client)
    login = client.post(
        "/api/v1/auth/login",
        json={"login": "portal", "password": "PortalPassword!123"},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    change_type = database.scalar(select(TicketType).where(TicketType.code == "CHANGE_REQUEST"))
    assert change_type is not None

    response = client.post(
        "/api/v1/portal/tickets",
        headers=headers,
        json={
            "ticket_type_id": change_type.id,
            "client_id": portal_client,
            "impact": "MEDIUM",
            "urgency": "LOW",
            "priority": "P3",
            "creation_method": "PORTAL",
            "subject": "Request a controlled configuration change",
            "description": "Please assess and schedule this configuration change.",
            "change_request": {
                "request_kind": "UPDATE_EXISTING_FEATURE",
                "purpose": "Improve the controlled client configuration.",
                "detailed_description": "Apply the requested configuration behavior to the affected product.",
                "business_impact": "Reduces manual processing for the client team.",
                "expected_result": "The configuration behaves as described after implementation.",
                "required_permissions": "Configuration administrator access",
                "requested_priority": "MEDIUM",
            },
        },
    )

    assert response.status_code == 201, response.text
    assert "estimated_effort_minutes" not in response.json()
    created = database.get(Ticket, response.json()["id"])
    assert created is not None
    assert created.ticket_type_id == change_type.id
    assert created.ticket_number.startswith("CHG-")
    detail = database.scalar(
        select(ChangeRequestDetail).where(ChangeRequestDetail.ticket_id == created.id)
    )
    assert detail is not None
    assert detail.change_status == "SUBMITTED"
    assert detail.purpose == "Improve the controlled client configuration."

    staff_request = client.post(
        "/api/v1/tickets",
        headers=admin_headers,
        json={
            "ticket_type_id": change_type.id, "client_id": portal_client,
            "impact": "MEDIUM", "urgency": "MEDIUM",
            "subject": "Improve reporting configuration",
            "description": "Change the configuration to support reporting.",
            "estimated_effort_minutes": 90,
            "creation_idempotency_key": "staff-change-wizard-test",
            "change_request": {
                "request_kind": "UPDATE_EXISTING_FEATURE",
                "purpose": "Simplify reporting.",
                "detailed_description": "Add the selected report options.",
                "business_impact": "Fewer manual report changes.",
                "expected_result": "The new options are available.",
            },
        },
    )
    assert staff_request.status_code == 201, staff_request.text
    assert staff_request.json()["estimated_effort_minutes"] == 90
    staff_detail = client.get(
        f"/api/v1/tickets/{staff_request.json()['id']}/change-request", headers=admin_headers,
    )
    assert staff_detail.status_code == 200, staff_detail.text
    assert staff_detail.json()["expected_result"] == "The new options are available."


@pytest.mark.parametrize(("create_uat", "legacy_approved"), [(False, False), (True, False), (False, True)])
def test_guided_change_development_optional_uat_and_live_update(
    client: TestClient, admin_headers: dict[str, str], database: Session, create_uat: bool, legacy_approved: bool,
) -> None:
    client_id = create_client_record(client, admin_headers, database, "GUIDED-CR")
    tester = create_portal_user(database, client_id)
    login = client.post("/api/v1/auth/login", json={"login": "portal", "password": "PortalPassword!123"})
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    department = Department(code="GUIDED-DEV", name="Guided Development")
    database.add(department)
    database.commit()
    created = client.post("/api/v1/tickets", headers=admin_headers, json={
        "ticket_type_id": database.scalar(select(TicketType.id).where(TicketType.code == "CHANGE_REQUEST")),
        "client_id": client_id, "impact": "MEDIUM", "urgency": "MEDIUM",
        "subject": "Improve the reporting workflow",
        "description": "Private instructions for the implementation team.",
        "change_request": {
            "guided_workflow": True, "request_kind": "UPDATE_EXISTING_FEATURE",
            "purpose": "Improve reporting.", "detailed_description": "Add a client report.",
            "business_impact": "Reduce manual work.", "expected_result": "The report is available.",
        },
    })
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]
    path = f"/api/v1/tickets/{ticket_id}/change-request/guided"

    def state():
        response = client.get(path, headers=admin_headers)
        assert response.status_code == 200, response.text
        return response.json()

    def move(target, **options):
        response = client.post(path, headers=admin_headers, json={
            "status": target, "version": state()["version"], **options,
        })
        assert response.status_code == 200, response.text
        return response.json()["change_status"]

    if legacy_approved:
        detail = database.scalar(select(ChangeRequestDetail).where(ChangeRequestDetail.ticket_id == ticket_id))
        assert detail is not None
        detail.change_status = "APPROVED"
        database.commit()
        assert state()["status"] == "BUSINESS_APPROVED"
        assert state()["targets"] == ["DEVELOPING"]
        database.refresh(detail)
        assert detail.change_status == "APPROVED"
    else:
        assert state()["status"] == "CREATED"
        assert move("BUSINESS_REVIEW") == "BUSINESS_REVIEW"
        assert move("BUSINESS_APPROVED") == "BUSINESS_APPROVED"
    assert move("DEVELOPING", department_id=department.id, reason="Implement the client report.") == "DEVELOPING"
    child_id = state()["work_ticket_id"]
    assert child_id
    child = database.get(Ticket, child_id)
    assert child.subject.startswith("CR request: ")
    assert child.routed_department_id == department.id
    engineer = User(
        username="guided-engineer", username_normalized="guided-engineer",
        email="guided-engineer@example.test", email_normalized="guided-engineer@example.test",
        full_name="Guided Engineer", user_type="EMPLOYEE", is_active=True,
        password_hash=hash_password("EngineerPassword!123"),
    )
    database.add(engineer)
    database.flush()
    child.assigned_user_id = engineer.id
    database.commit()
    login = client.post("/api/v1/auth/login", json={"login": "guided-engineer", "password": "EngineerPassword!123"})
    engineer_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert client.get(path, headers=engineer_headers).status_code == 404
    assert client.get(f"/api/v1/portal/tickets/{child_id}", headers=portal_headers).status_code == 403
    listing = client.get("/api/v1/portal/change-requests", headers=portal_headers, params={"search": "reporting"})
    assert listing.status_code == 200, listing.text
    assert listing.json()["total"] == 1
    assert listing.json()["items"][0]["id"] == ticket_id
    assert listing.json()["items"][0]["change_status"] == "DEVELOPING"
    assert "estimated_effort_minutes" not in listing.json()["items"][0]
    other_client = create_client_record(client, admin_headers, database, "OTHER-GUIDED-CR")
    other_change = client.post("/api/v1/tickets", headers=admin_headers, json={
        "ticket_type_id": database.scalar(select(TicketType.id).where(TicketType.code == "CHANGE_REQUEST")),
        "client_id": other_client, "impact": "LOW", "urgency": "LOW",
        "subject": "Private reporting request", "description": "Change the other client's reporting.",
    })
    assert other_change.status_code == 201, other_change.text
    all_changes = client.get("/api/v1/portal/change-requests", headers=portal_headers).json()
    assert [item["id"] for item in all_changes["items"]] == [ticket_id]

    database.add(TicketWorkSession(ticket_id=child_id, user_id=engineer.id, started_at=server_now() - timedelta(minutes=20)))
    database.commit()
    options = {"reason": "Development finished.", "create_uat": create_uat}
    if create_uat:
        options["client_tester_id"] = tester.id
    assert move("UAT_APPROVAL", **options) == ("UAT_APPROVAL" if create_uat else "WAITING_FOR_DEPLOYMENT")
    development_log = database.scalars(select(TicketWorklog).where(TicketWorklog.ticket_id == child_id)).one()
    assert development_log.user_id == engineer.id
    assert development_log.status == "APPROVED" and development_log.work_category == "DEVELOPMENT"
    assert development_log.approved_at is not None
    assert development_log.duration_minutes == 20
    if create_uat:
        cycle_id = state()["uat_cycle_id"]
        portal_cycle = client.get(f"/api/v1/portal/uat/cycles/{cycle_id}", headers=portal_headers)
        assert portal_cycle.status_code == 200, portal_cycle.text
        test = database.scalar(select(UatCycleTest).where(UatCycleTest.cycle_id == cycle_id))
        signoff_url = f"/api/v1/portal/uat/cycles/{cycle_id}/signoff"
        rejection = client.post(signoff_url, headers=portal_headers, json={
            "decision": "REJECTED", "comment": "The export is incomplete.",
        })
        assert rejection.status_code == 201, rejection.text
        assert state()["status"] == "DEVELOPING"
        assert state()["work_ticket_id"] == child_id
        assert move("UAT_APPROVAL", **options) == "UAT_APPROVAL"
        assert state()["uat_cycle_id"] == cycle_id
        attempt = client.post(f"/api/v1/portal/uat/tests/{test.id}/attempts", headers=portal_headers, json={
            "result": "PASS", "actual_result": "The export includes all required data.",
        })
        assert attempt.status_code == 201, attempt.text
        approved = client.post(signoff_url, headers=portal_headers, json={"decision": "APPROVED"})
        assert approved.status_code == 201, approved.text
        assert state()["status"] == "WAITING_FOR_DEPLOYMENT"
    else:
        assert state()["uat_cycle_id"] is None

    timer = client.get(f"/api/v1/tickets/{ticket_id}/work-timer", headers=admin_headers).json()
    assert timer["running_ticket_id"] is None and timer["can_start"]
    started = client.post(f"/api/v1/tickets/{ticket_id}/work-timer/start", headers=admin_headers)
    assert started.status_code == 200, started.text
    deployment = database.scalars(select(TicketWorkSession).where(TicketWorkSession.ticket_id == ticket_id)).one()
    deployment.started_at = server_now() - timedelta(minutes=10)
    database.commit()
    assert move("CLOSED", reason="Deployment verified in production.") == "CLOSED"
    deployment_log = database.scalars(select(TicketWorklog).where(TicketWorklog.ticket_id == ticket_id)).one()
    assert deployment_log.status == "APPROVED" and deployment_log.work_category == "IMPLEMENTATION"
    assert deployment_log.approved_at is not None
    assert deployment_log.duration_minutes == 10
    link = client.post(f"/api/v1/tickets/{ticket_id}/live-update-link", headers=admin_headers)
    assert link.status_code == 200, link.text
    token = parse_qs(urlparse(link.json()["url"]).query)["token"][0]
    public = client.get("/api/v1/public/ticket-updates", params={"token": token})
    assert public.status_code == 200, public.text
    assert public.json()["status"] == "Closed"
    assert public.json()["description"] == ""
    codes = [stage["code"] for stage in public.json()["status_flow"]]
    assert codes[0] == "CREATED" and codes[-1] == "CLOSED"
    assert ("UAT_APPROVAL" in codes) == create_uat
    assert "Deployment verified in production" not in public.text


def test_portal_service_advisories_expose_only_client_safe_content(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    portal_client = create_client_record(client, admin_headers, database, "PORTAL-ADVISORY")
    create_portal_user(database, portal_client)
    login = client.post(
        "/api/v1/auth/login", json={"login": "portal", "password": "PortalPassword!123"}
    )
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    incident_type = database.scalar(select(TicketType).where(TicketType.code == "INCIDENT"))
    assert incident_type is not None
    ticket = client.post(
        "/api/v1/tickets",
        headers=admin_headers,
        json={
            "ticket_type_id": incident_type.id,
            "client_id": portal_client,
            "impact": "HIGH",
            "urgency": "HIGH",
            "subject": "Client-visible service disruption",
            "description": "The service disruption is being coordinated.",
        },
    ).json()
    declared = client.post(
        f"/api/v1/tickets/{ticket['id']}/major-incident",
        headers=admin_headers,
        json={
            "severity": "SEV1",
            "incident_commander_user_id": ticket["created_by_user_id"],
            "business_impact": "Service is unavailable.",
            "current_status_summary": "Internal diagnostic summary.",
        },
    ).json()
    internal = client.post(
        f"/api/v1/major-incidents/{declared['id']}/updates",
        headers=admin_headers,
        json={"update_type": "INTERNAL", "internal_message": "Sensitive infrastructure details."},
    )
    assert internal.status_code == 201, internal.text
    public = client.post(
        f"/api/v1/major-incidents/{declared['id']}/updates",
        headers=admin_headers,
        json={"update_type": "CLIENT", "client_message": "Our response team is restoring service."},
    )
    assert public.status_code == 201, public.text
    problem = client.post(
        "/api/v1/problems",
        headers=admin_headers,
        json={
            "title": "Service disruption investigation",
            "description": "Internal investigation details must remain private.",
            "source_ticket_id": ticket["id"],
        },
    ).json()
    updated = client.patch(
        f"/api/v1/problems/{problem['id']}",
        headers=admin_headers,
        json={
            "workaround": "Use the approved alternate service path.",
            "version": problem["version"],
        },
    ).json()
    draft = client.post(
        f"/api/v1/problems/{problem['id']}/knowledge/draft",
        headers=admin_headers,
        json={"content_type": "WORKAROUND", "version": updated["version"]},
    ).json()

    before_publish = client.get(
        f"/api/v1/portal/tickets/{ticket['id']}/service-advisories", headers=portal_headers
    )
    assert before_publish.status_code == 200, before_publish.text
    assert [item["message"] for item in before_publish.json()["major_incidents"][0]["updates"]] == [
        "Our response team is restoring service."
    ]
    assert before_publish.json()["knowledge"] == []
    payload = str(before_publish.json())
    assert "Sensitive infrastructure" not in payload
    assert "Internal diagnostic" not in payload

    article = database.get(Article, draft["article_id"])
    assert article is not None
    article.status = "PUBLISHED"
    article.client_visible = True
    article.visibility = "BOTH"
    database.commit()
    after_publish = client.get(
        f"/api/v1/portal/tickets/{ticket['id']}/service-advisories", headers=portal_headers
    )
    assert after_publish.status_code == 200, after_publish.text
    assert (
        after_publish.json()["knowledge"][0]["body"] == "Use the approved alternate service path."
    )


def test_portal_rating_is_authoritative_and_public_link_is_read_only(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    portal_client = create_client_record(client, admin_headers, database, "PORTAL-RATING")
    create_portal_user(database, portal_client)
    login = client.post(
        "/api/v1/auth/login",
        json={"login": "portal", "password": "PortalPassword!123"},
    )
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    ticket_type_id = database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT"))
    created = client.post(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        json={
            "ticket_type_id": ticket_type_id,
            "client_id": portal_client,
            "impact": "LOW",
            "urgency": "LOW",
            "priority": "P4",
            "creation_method": "PORTAL",
            "subject": "Portal satisfaction ownership",
            "description": "Verify the authenticated portal owns the first final rating.",
        },
    )
    assert created.status_code == 201, created.text
    ticket = database.get(Ticket, created.json()["id"])
    closed_id = database.scalar(select(TicketStatus.id).where(TicketStatus.code == "CLOSED"))
    assert ticket is not None and closed_id is not None
    ticket.status_id = closed_id
    database.commit()

    available = client.get(
        f"/api/v1/portal/tickets/{ticket.id}/satisfaction", headers=portal_headers
    )
    assert available.status_code == 200, available.text
    assert available.json() == {"state": "AVAILABLE"}
    submitted = client.post(
        f"/api/v1/portal/tickets/{ticket.id}/satisfaction",
        headers=portal_headers,
        json={
            "ticket_rating": 5,
            "service_rating": 4,
            "engineer_rating": 5,
            "comments": "Handled professionally.",
        },
    )
    assert submitted.status_code == 200, submitted.text
    assert submitted.json()["source"] == "CLIENT_PORTAL"

    survey = database.scalar(
        select(TicketSatisfaction).where(TicketSatisfaction.ticket_id == ticket.id)
    )
    assert survey is not None and survey.token_ciphertext
    raw_token = decrypt_satisfaction_token(survey.token_ciphertext)
    assert raw_token
    shared = client.get("/api/v1/public/satisfaction", params={"token": raw_token})
    assert shared.status_code == 200, shared.text
    assert shared.json()["submitted"] is True
    assert shared.json()["ticket_rating"] == 5
    overwrite = client.post(
        "/api/v1/public/satisfaction",
        params={"token": raw_token},
        json={
            "ticket_rating": 1,
            "service_rating": 1,
            "engineer_rating": 1,
            "comments": "Attempted overwrite.",
        },
    )
    assert overwrite.status_code == 200
    assert overwrite.json()["already_submitted"] is True
    database.refresh(survey)
    assert (survey.ticket_rating, survey.service_rating, survey.engineer_rating) == (5, 4, 5)


def test_portal_user_cannot_select_support_now_as_landing_page(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    portal_client = create_client_record(client, admin_headers, database, "PORTAL-HOME")
    create_portal_user(database, portal_client)
    login = client.post(
        "/api/v1/auth/login", json={"login": "portal", "password": "PortalPassword!123"}
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    assert client.get("/api/v1/auth/me", headers=headers).json()["default_page"] == "portal"
    response = client.put(
        "/api/v1/auth/me/profile-preferences",
        headers=headers,
        json={
            "default_page": "home",
            "default_dashboard_scope": "GENERAL",
            "default_saved_view_id": None,
            "theme_mode": "SYSTEM",
            "profile_picture_url": None,
        },
    )
    assert response.status_code == 409


def test_mosaic_creation_requires_visible_linked_product_module_service_path(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    portal_client = create_client_record(client, admin_headers, database, "MOSAIC")
    create_portal_user(database, portal_client)
    portal_login = client.post(
        "/api/v1/auth/login", json={"login": "portal", "password": "PortalPassword!123"}
    )
    portal_headers = {"Authorization": f"Bearer {portal_login.json()['access_token']}"}
    product = client.post(
        "/api/v1/products",
        headers=admin_headers,
        json={"code": "MOSAIC-P", "name": "Mosaic Product"},
    ).json()
    linked_module = client.post(
        f"/api/v1/products/{product['id']}/modules",
        headers=admin_headers,
        json={"code": "MOSAIC-M1", "name": "Linked Module"},
    ).json()
    other_module = client.post(
        f"/api/v1/products/{product['id']}/modules",
        headers=admin_headers,
        json={"code": "MOSAIC-M2", "name": "Other Module"},
    ).json()
    service = client.post(
        "/api/v1/services",
        headers=admin_headers,
        json={"code": "MOSAIC-S", "name": "Linked Service", "module_ids": [linked_module["id"]]},
    ).json()
    calendar_id = database.scalar(select(BusinessCalendar.id))
    contract = client.post(
        "/api/v1/contracts",
        headers=admin_headers,
        json={
            "contract_number": "MOSAIC-CONTRACT",
            "client_id": portal_client,
            "name": "Mosaic blanket contract",
            "start_date": str(date.today() - timedelta(days=1)),
            "end_date": str(date.today() + timedelta(days=30)),
            "calendar_id": calendar_id,
        },
    )
    assert contract.status_code == 201, contract.text
    catalog = client.get("/api/v1/portal/catalog", headers=portal_headers)
    assert catalog.status_code == 200, catalog.text
    assert catalog.json()["selected_client_id"] == portal_client
    catalog_service = next(
        item for item in catalog.json()["services"] if item["id"] == service["id"]
    )
    assert catalog_service["module_ids"] == [linked_module["id"]]
    ticket_type_id = database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT"))
    base = {
        "ticket_type_id": ticket_type_id,
        "client_id": portal_client,
        "product_id": product["id"],
        "service_id": service["id"],
        "impact": "MEDIUM",
        "urgency": "MEDIUM",
        "priority": "P2",
        "creation_method": "MOSAIC",
        "subject": "Guided Mosaic request",
        "description": "The governed Mosaic relationship must be persisted.",
    }
    incomplete = client.post("/api/v1/portal/tickets", headers=portal_headers, json=base)
    assert (
        incomplete.status_code == 409
        and incomplete.json()["error"]["code"] == "MOSAIC_SELECTION_INCOMPLETE"
    )
    standard_incomplete = client.post(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        json={**base, "creation_method": "PORTAL"},
    )
    assert standard_incomplete.status_code == 409
    assert standard_incomplete.json()["error"]["code"] == "SERVICE_MODULE_REQUIRED"
    assert standard_incomplete.json()["error"]["details"]["allowed_module_ids"] == [
        linked_module["id"]
    ]
    mismatch = client.post(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        json={**base, "product_module_id": other_module["id"]},
    )
    assert (
        mismatch.status_code == 409
        and mismatch.json()["error"]["code"] == "MOSAIC_SERVICE_MODULE_MISMATCH"
    )
    created = client.post(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        json={**base, "product_module_id": linked_module["id"]},
    )
    assert created.status_code == 201, created.text
    stored = database.get(Ticket, created.json()["id"])
    assert stored is not None
    assert (
        stored.source_channel,
        stored.product_id,
        stored.product_module_id,
        stored.service_id,
    ) == ("MOSAIC", product["id"], linked_module["id"], service["id"])


def test_portal_training_material_publication_is_safe_and_server_enforced(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    client_id = create_client_record(client, admin_headers, database, "TRAINING")
    create_portal_user(database, client_id)
    login = client.post(
        "/api/v1/auth/login", json={"login": "portal", "password": "PortalPassword!123"}
    )
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    material_payload = {
        "title": "Portal safe training",
        "description": "Published guidance",
        "is_required": False,
        "display_order": 1,
        "is_active": True,
        "show_in_client_portal": False,
    }
    material = client.post(
        "/api/v1/onboarding/materials", headers=admin_headers, json=material_payload
    )
    assert material.status_code == 201
    material_id = material.json()["id"]
    unsafe = client.post(
        f"/api/v1/onboarding/materials/{material_id}/resources",
        headers=admin_headers,
        json={
            "name": "Internal",
            "resource_type": "WEBSITE",
            "url": "https://intranet.local/guide",
            "is_active": True,
        },
    )
    assert unsafe.status_code == 201  # Internal resources remain valid internally.
    blocked = client.patch(
        f"/api/v1/onboarding/materials/{material_id}",
        headers=admin_headers,
        json={**material_payload, "show_in_client_portal": True},
    )
    assert blocked.status_code == 409
    client.patch(
        f"/api/v1/onboarding/material-resources/{unsafe.json()['id']}",
        headers=admin_headers,
        json={
            "name": "Internal",
            "resource_type": "WEBSITE",
            "url": "https://intranet.local/guide",
            "is_active": False,
        },
    )
    client.post(
        f"/api/v1/onboarding/materials/{material_id}/resources",
        headers=admin_headers,
        json={
            "name": "Public guide",
            "resource_type": "WEBSITE",
            "url": "https://docs.example.com/guide",
            "is_active": True,
        },
    )
    published = client.patch(
        f"/api/v1/onboarding/materials/{material_id}",
        headers=admin_headers,
        json={**material_payload, "show_in_client_portal": True},
    )
    assert published.status_code == 200
    portal = client.get("/api/v1/portal/training-materials", headers=portal_headers)
    assert portal.status_code == 200
    assert [row["title"] for row in portal.json()] == ["Portal safe training"]
    assert [resource["url"] for resource in portal.json()[0]["resources"]] == [
        "https://docs.example.com/guide"
    ]
    assert client.get("/api/v1/portal/training-materials", headers=admin_headers).status_code == 403
    audit = database.scalar(select(AuditLog).where(AuditLog.action == "PORTAL_PUBLICATION_CHANGED"))
    assert audit is not None


def test_portal_client_isolation_and_safe_comments(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    own_client = create_client_record(client, admin_headers, database, "PORTALOWN")
    other_client = create_client_record(client, admin_headers, database, "PORTALOTHER")
    create_portal_user(database, own_client)
    login = client.post(
        "/api/v1/auth/login",
        json={"login": "portal", "password": "PortalPassword!123"},
    )
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    ticket_type = database.scalar(select(TicketType).where(TicketType.code == "INCIDENT"))
    assert ticket_type is not None
    own_ticket = client.post(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        json={
            "ticket_type_id": ticket_type.id,
            "client_id": own_client,
            "impact": "MEDIUM",
            "urgency": "MEDIUM",
            "priority": "P2",
            "creation_method": "PORTAL",
            "subject": "Portal ticket subject",
            "description": "Portal user reports a reproducible service problem.",
        },
    )
    assert own_ticket.status_code == 201, own_ticket.text
    assert database.get(Ticket, own_ticket.json()["id"]).source_channel == "CLIENT_PORTAL"
    cross_create = client.post(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        json={
            "ticket_type_id": ticket_type.id,
            "client_id": other_client,
            "impact": "LOW",
            "urgency": "LOW",
            "priority": "P1",
            "subject": "Unauthorized ticket",
            "description": "This request targets another client organization.",
        },
    )
    assert cross_create.status_code == 403
    cross_entitlement = client.get(
        "/api/v1/entitlements/check",
        headers=portal_headers,
        params={"client_id": other_client, "ticket_type_id": ticket_type.id},
    )
    assert cross_entitlement.status_code == 404
    other_ticket = client.post(
        "/api/v1/tickets",
        headers=admin_headers,
        json={
            "ticket_type_id": ticket_type.id,
            "client_id": other_client,
            "impact": "LOW",
            "urgency": "LOW",
            "subject": "Other client ticket",
            "description": "This ticket must not be visible to the portal user.",
        },
    )
    assert other_ticket.status_code == 201
    internal_own_ticket = client.post(
        "/api/v1/tickets",
        headers=admin_headers,
        json={
            "ticket_type_id": ticket_type.id,
            "client_id": own_client,
            "impact": "LOW",
            "urgency": "LOW",
            "subject": "Employee-created client ticket",
            "description": "This client ticket was logged internally and must appear in the portal.",
        },
    )
    assert internal_own_ticket.status_code == 201, internal_own_ticket.text
    portal_list = client.get("/api/v1/portal/tickets", headers=portal_headers)
    assert portal_list.status_code == 200, portal_list.text
    assert portal_list.headers["x-total-count"] == "2"
    assert {item["id"] for item in portal_list.json()} == {
        own_ticket.json()["id"],
        internal_own_ticket.json()["id"],
    }
    first_page = client.get(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        params={"limit": 1, "offset": 0},
    )
    second_page = client.get(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        params={"limit": 1, "offset": 1},
    )
    assert first_page.headers["x-total-count"] == "2"
    assert len(first_page.json()) == len(second_page.json()) == 1
    assert first_page.json()[0]["id"] != second_page.json()[0]["id"]
    stored_ticket = database.get(Ticket, own_ticket.json()["id"])
    assert stored_ticket is not None
    stored_ticket.created_at = datetime(2026, 8, 25, 22, 30, tzinfo=UTC)
    database.commit()
    local_date = client.get(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        params={
            "date_from": "2026-08-26",
            "date_to": "2026-08-26",
            "timezone_offset_minutes": 180,
        },
    )
    assert local_date.status_code == 200, local_date.text
    assert own_ticket.json()["id"] in {item["id"] for item in local_date.json()}
    own_number = own_ticket.json()["ticket_number"]
    by_full_number = client.get(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        params={"ticket_number": f"  {own_number.lower()}  "},
    )
    assert [item["id"] for item in by_full_number.json()] == [own_ticket.json()["id"]]
    numeric_portion = own_number.rsplit("-", 1)[-1]
    by_numeric_portion = client.get(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        params={"ticket_number": numeric_portion},
    )
    assert own_ticket.json()["id"] in {item["id"] for item in by_numeric_portion.json()}
    hidden_number = other_ticket.json()["ticket_number"]
    hidden_search = client.get(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        params={"ticket_number": hidden_number},
    )
    assert hidden_search.status_code == 200
    assert hidden_search.json() == []
    internal_number_search = client.get(
        "/api/v1/tickets",
        headers=admin_headers,
        params={"ticket_number": hidden_number.lower()},
    )
    assert [item["id"] for item in internal_number_search.json()] == [other_ticket.json()["id"]]
    internal_detail = client.get(
        f"/api/v1/portal/tickets/{internal_own_ticket.json()['id']}",
        headers=portal_headers,
    )
    assert internal_detail.status_code == 200, internal_detail.text
    guessed = client.get(
        f"/api/v1/portal/tickets/{other_ticket.json()['id']}",
        headers=portal_headers,
    )
    assert guessed.status_code == 403
    guessed_attachments = client.get(
        f"/api/v1/tickets/{other_ticket.json()['id']}/attachments",
        headers=portal_headers,
    )
    assert guessed_attachments.status_code == 403
    internal_attachment = client.post(
        f"/api/v1/tickets/{own_ticket.json()['id']}/attachments",
        headers=admin_headers,
        files={"file": ("internal.csv", b"secret,diagnostic\n", "text/csv")},
    )
    assert internal_attachment.status_code == 201, internal_attachment.text
    assert internal_attachment.json()["portal_visible"] is False
    visible_attachments = client.get(
        f"/api/v1/tickets/{own_ticket.json()['id']}/attachments",
        headers=portal_headers,
    )
    assert visible_attachments.status_code == 200
    assert visible_attachments.json() == []
    hidden_download = client.get(
        f"/api/v1/tickets/{own_ticket.json()['id']}/attachments/"
        f"{internal_attachment.json()['id']}/download",
        headers=portal_headers,
    )
    assert hidden_download.status_code == 404
    public_attachment = client.post(
        f"/api/v1/tickets/{own_ticket.json()['id']}/attachments",
        headers=portal_headers,
        files={"file": ("public.csv", b"client,evidence\n", "text/csv")},
    )
    assert public_attachment.status_code == 201, public_attachment.text
    assert public_attachment.json()["portal_visible"] is True
    visible_attachments = client.get(
        f"/api/v1/tickets/{own_ticket.json()['id']}/attachments",
        headers=portal_headers,
    )
    assert [item["id"] for item in visible_attachments.json()] == [
        public_attachment.json()["id"]
    ]
    portal_timeline = client.get(
        f"/api/v1/tickets/{own_ticket.json()['id']}/timeline",
        headers=portal_headers,
    )
    assert "internal.csv" not in {item["description"] for item in portal_timeline.json()}
    assert "public.csv" in {item["description"] for item in portal_timeline.json()}
    contracts = client.get("/api/v1/contracts", headers=portal_headers)
    assert contracts.status_code == 403
    internal = client.post(
        f"/api/v1/tickets/{own_ticket.json()['id']}/comments",
        headers=admin_headers,
        json={"body": "Internal diagnostic details.", "is_internal": True},
    )
    assert internal.status_code == 201
    comments = client.get(
        f"/api/v1/portal/tickets/{own_ticket.json()['id']}/comments",
        headers=portal_headers,
    )
    assert comments.status_code == 200
    assert comments.json() == []


def test_portal_can_confirm_resolved_ticket_atomically(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    client_id = create_client_record(client, admin_headers, database, "PORTALCONFIRM")
    create_portal_user(database, client_id)
    login = client.post(
        "/api/v1/auth/login",
        json={"login": "portal", "password": "PortalPassword!123"},
    )
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    ticket_type = database.scalar(select(TicketType).where(TicketType.code == "INCIDENT"))
    assert ticket_type is not None
    created = client.post(
        "/api/v1/portal/tickets",
        headers=portal_headers,
        json={
            "ticket_type_id": ticket_type.id,
            "client_id": client_id,
            "impact": "MEDIUM",
            "urgency": "MEDIUM",
            "priority": "P2",
            "subject": "Confirm a completed portal incident",
            "description": "The customer will confirm this incident after engineering resolves it.",
        },
    )
    assert created.status_code == 201, created.text
    ticket = created.json()
    started = client.post(
        f"/api/v1/tickets/{ticket['id']}/transition",
        headers=admin_headers,
        json={"to_status_code": "IN_PROGRESS", "version": ticket["version"]},
    )
    assert started.status_code == 200, started.text
    resolved = client.post(
        f"/api/v1/tickets/{ticket['id']}/transition",
        headers=admin_headers,
        json={
            "to_status_code": "RESOLVED",
            "version": started.json()["version"],
            "resolution_summary": "The service was restored and verified.",
            "root_cause_summary": "A stale application configuration caused the interruption.",
        },
    )
    assert resolved.status_code == 200, resolved.text
    confirmed = client.post(
        f"/api/v1/portal/tickets/{ticket['id']}/confirm",
        headers=portal_headers,
        json={"version": resolved.json()["version"], "reason": "Service is working now."},
    )
    assert confirmed.status_code == 200, confirmed.text
    closed_status_id = database.scalar(select(TicketStatus.id).where(TicketStatus.code == "CLOSED"))
    assert confirmed.json()["status_id"] == closed_status_id
    histories = list(
        database.scalars(
            select(TicketStatusHistory)
            .where(TicketStatusHistory.ticket_id == ticket["id"])
            .order_by(TicketStatusHistory.id)
        )
    )
    status_codes = dict(database.execute(select(TicketStatus.id, TicketStatus.code)).all())
    assert [status_codes[item.to_status_id] for item in histories[-2:]] == [
        "CLIENT_CONFIRMATION",
        "CLOSED",
    ]
    assert [item.source for item in histories[-2:]] == ["CLIENT_PORTAL", "CLIENT_PORTAL"]


def test_portal_catalog_uses_contract_coverage_and_exclusions(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    own_client = create_client_record(client, admin_headers, database, "PORTALCATALOG")
    contract_owner = create_client_record(client, admin_headers, database, "SHAREDOWNER")
    create_portal_user(database, own_client)
    login = client.post(
        "/api/v1/auth/login",
        json={"login": "portal", "password": "PortalPassword!123"},
    )
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    included_product = client.post(
        "/api/v1/products",
        headers=admin_headers,
        json={"code": "PORTAL-IN", "name": "Portal Included Product"},
    ).json()
    excluded_product = client.post(
        "/api/v1/products",
        headers=admin_headers,
        json={"code": "PORTAL-OUT", "name": "Portal Excluded Product"},
    ).json()
    shared_product = client.post(
        "/api/v1/products",
        headers=admin_headers,
        json={"code": "PORTAL-SHARED-PRODUCT", "name": "Portal Shared Product"},
    ).json()
    shared_module = client.post(
        f"/api/v1/products/{shared_product['id']}/modules",
        headers=admin_headers,
        json={"code": "PORTAL-SHARED-MODULE", "name": "Portal Shared Module"},
    ).json()
    shared_service = client.post(
        "/api/v1/services",
        headers=admin_headers,
        json={"code": "PORTAL-SVC", "name": "Portal Shared Service"},
    ).json()
    calendar_id = database.scalar(select(BusinessCalendar.id))
    shared = client.post(
        "/api/v1/contracts",
        headers=admin_headers,
        json={
            "contract_number": "PORTAL-SHARED",
            "client_id": contract_owner,
            "linked_client_ids": [contract_owner, own_client],
            "is_shared_default": True,
            "name": "Linked portal shared contract",
            "start_date": str(date.today() - timedelta(days=1)),
            "end_date": str(date.today() + timedelta(days=30)),
            "calendar_id": calendar_id,
        },
    ).json()
    portal_contract = client.get(
        f"/api/v1/portal/contracts/{shared['id']}", headers=portal_headers
    )
    assert portal_contract.status_code == 200, portal_contract.text
    assert portal_contract.json()["contract_number"] == "PORTAL-SHARED"
    assert "linked_client_ids" not in portal_contract.json()
    assert "approval_group_id" not in portal_contract.json()
    internal_contract = client.get(
        f"/api/v1/contracts/{shared['id']}", headers=portal_headers
    )
    assert internal_contract.status_code == 403
    shared_coverage = client.post(
        f"/api/v1/contracts/{shared['id']}/coverage",
        headers=admin_headers,
        json={
            "product_id": excluded_product["id"],
            "service_id": shared_service["id"],
            "is_covered": True,
        },
    )
    assert shared_coverage.status_code == 201, shared_coverage.text
    shared_product_coverage = client.post(
        f"/api/v1/contracts/{shared['id']}/coverage",
        headers=admin_headers,
        json={
            "product_id": shared_product["id"],
            "product_module_id": shared_module["id"],
            "is_covered": True,
        },
    )
    assert shared_product_coverage.status_code == 201, shared_product_coverage.text
    specific = client.post(
        "/api/v1/contracts",
        headers=admin_headers,
        json={
            "contract_number": "PORTAL-SPECIFIC",
            "client_id": own_client,
            "name": "Portal customer-specific contract",
            "start_date": str(date.today() - timedelta(days=1)),
            "end_date": str(date.today() + timedelta(days=30)),
            "calendar_id": calendar_id,
        },
    ).json()
    include = client.post(
        f"/api/v1/contracts/{specific['id']}/coverage",
        headers=admin_headers,
        json={"product_id": included_product["id"], "is_covered": True},
    )
    exclude = client.post(
        f"/api/v1/contracts/{specific['id']}/coverage",
        headers=admin_headers,
        json={"product_id": excluded_product["id"], "is_covered": False},
    )
    assert include.status_code == 201, include.text
    assert exclude.status_code == 201, exclude.text
    catalog = client.get("/api/v1/portal/catalog", headers=portal_headers)
    assert catalog.status_code == 200, catalog.text
    assert {item["id"] for item in catalog.json()["products"]} == {
        included_product["id"],
        shared_product["id"],
    }
    assert {item["id"] for item in catalog.json()["modules"]} == {
        shared_module["id"],
    }
    # The customer-specific exclusion still wins for the paired product, while
    # the service remains discoverable through the linked shared-default rule.
    assert {item["id"] for item in catalog.json()["services"]} == {shared_service["id"]}


def test_portal_catalog_honors_client_scoped_bulk_assignments(
    client: TestClient,
    admin_headers: dict[str, str],
    database: Session,
) -> None:
    portal_client = create_client_record(client, admin_headers, database, "PORTALSCOPE")
    other_client = create_client_record(client, admin_headers, database, "PORTALOTHER")
    create_portal_user(database, portal_client)
    login = client.post(
        "/api/v1/auth/login",
        json={"login": "portal", "password": "PortalPassword!123"},
    )
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    visible_product = client.post(
        "/api/v1/products",
        headers=admin_headers,
        json={"code": "PORTAL-SCOPE-IN", "name": "Portal Scoped Product"},
    ).json()
    hidden_product = client.post(
        "/api/v1/products",
        headers=admin_headers,
        json={"code": "PORTAL-SCOPE-OUT", "name": "Other Client Product"},
    ).json()
    shared_service = client.post(
        "/api/v1/services",
        headers=admin_headers,
        json={"code": "PORTAL-SCOPE-SVC", "name": "All Client Service"},
    ).json()
    calendar_id = database.scalar(select(BusinessCalendar.id))
    contract = client.post(
        "/api/v1/contracts",
        headers=admin_headers,
        json={
            "contract_number": "PORTAL-SCOPED-ALL",
            "client_id": portal_client,
            "name": "Portal scoped all-client contract",
            "applies_to_all_clients": True,
            "is_shared_default": True,
            "start_date": str(date.today() - timedelta(days=1)),
            "end_date": str(date.today() + timedelta(days=30)),
            "calendar_id": calendar_id,
            "included_request_limit": 1,
        },
    )
    assert contract.status_code == 201, contract.text
    contract_id = contract.json()["id"]
    for product_id, client_id in (
        (visible_product["id"], portal_client),
        (hidden_product["id"], other_client),
    ):
        assignment = client.post(
            f"/api/v1/contracts/{contract_id}/assignments/bulk",
            headers=admin_headers,
            json={
                "products": [{"product_id": product_id, "module_ids": []}],
                "applies_to_all_clients": False,
                "client_ids": [client_id],
            },
        )
        assert assignment.status_code == 200, assignment.text
    all_clients_service = client.post(
        f"/api/v1/contracts/{contract_id}/assignments/bulk",
        headers=admin_headers,
        json={
            "service_ids": [shared_service["id"]],
            "applies_to_all_clients": True,
        },
    )
    assert all_clients_service.status_code == 200, all_clients_service.text

    ticket_type_id = database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT"))
    used_allowance = client.post(
        "/api/v1/tickets",
        headers=admin_headers,
        json={
            "ticket_type_id": ticket_type_id,
            "client_id": portal_client,
            "product_id": visible_product["id"],
            "impact": "LOW",
            "urgency": "LOW",
            "subject": "Use the shared contract allowance",
            "description": "This covered request exhausts the shared contract quota.",
        },
    )
    assert used_allowance.status_code == 201, used_allowance.text
    assert used_allowance.json()["entitlement_status"] == "COVERED"

    catalog = client.get("/api/v1/portal/catalog", headers=portal_headers)
    assert catalog.status_code == 200, catalog.text
    assert {item["id"] for item in catalog.json()["products"]} == {
        visible_product["id"],
    }
    assert {item["id"] for item in catalog.json()["services"]} == {shared_service["id"]}
    legacy_ticket = database.get(Ticket, used_allowance.json()["id"])
    assert legacy_ticket is not None
    legacy_ticket.contract_id = None
    policy = SlaPolicy(
        code="PORTAL-SCOPE-SLA",
        name="Portal SLA",
        contract_id=contract_id,
        calendar_id=calendar_id,
    )
    alternate_policy = SlaPolicy(
        code="PORTAL-ALTERNATE-SLA",
        name="Alternate portal SLA",
        contract_id=contract_id,
        calendar_id=calendar_id,
    )
    database.add_all([policy, alternate_policy])
    database.flush()
    database.add_all(
        [
            SlaTarget(
                policy_id=policy_id,
                product_id=product_id,
                priority="P1",
                first_response_minutes=15,
                resolution_minutes=resolution,
            )
            for policy_id, product_id, resolution in (
                (policy.id, None, 40),
                (policy.id, visible_product["id"], 40),
                (alternate_policy.id, visible_product["id"], 50),
            )
        ]
    )
    database.commit()
    ticket_date = legacy_ticket.created_at.replace(tzinfo=UTC).date().isoformat()
    insights = client.get(
        "/api/v1/portal/contract-insights",
        headers=portal_headers,
        params={"date_from": ticket_date, "date_to": ticket_date},
    )
    assert insights.status_code == 200, insights.text
    assert insights.json()["contracts"][0]["number"] == "PORTAL-SCOPED-ALL"
    assert insights.json()["coverage"]["products"] == ["Portal Scoped Product"]
    assert insights.json()["coverage"]["services"] == ["All Client Service"]
    assert insights.json()["sla_targets"] == [
        {
            "service": "All services",
            "priority": "P1",
            "first_response_minutes": 15,
            "resolution_minutes": resolution,
        }
        for resolution in (40, 50)
    ]
    assert insights.json()["metrics"]["total_requests"] == 1
    assert insights.json()["metrics"]["incident_count"] == 1
    # NEW/RESOLVED/open tickets are not "pending"; only PENDING_* workflow states count.
    assert insights.json()["metrics"]["pending_count"] == 0
    assert insights.json()["metrics"]["total_working_hours"] >= 0
