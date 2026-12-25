from datetime import timedelta
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.modules.clients.models import ClientStatus
from app.modules.contracts.models import SlaPolicy, SlaPolicyVersion, SlaTarget, SlaTargetVersion
from app.modules.iam.models import AuditLog, User
from app.modules.tickets.models import Ticket, TicketComment, TicketFollower, TicketSatisfaction, TicketStatus, TicketTask, TicketType, TicketWorklog


def _ticket(client: TestClient, headers: dict[str, str], database: Session, type_code: str = "INCIDENT") -> int:
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    crm = client.post("/api/v1/clients", headers=headers, json={"code": "GOVERNANCE", "name": "Governance Client", "status_id": status_id})
    ticket_type_id = database.scalar(select(TicketType.id).where(TicketType.code == type_code))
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

def test_bulk_major_incident_links_selected_tickets_atomically(client, admin_headers, database):
    from app.modules.service_management.models import MajorIncident, MajorIncidentTicketLink

    primary_id = _ticket(client, admin_headers, database)
    primary = database.get(Ticket, primary_id)
    created = client.post("/api/v1/tickets", headers=admin_headers, json={
        "ticket_type_id": primary.ticket_type_id, "client_id": primary.client_id,
        "impact": "MEDIUM", "urgency": "MEDIUM", "subject": "Second report of same outage",
        "description": "A second caller reported the same service interruption.",
    })
    assert created.status_code == 201, created.text
    affected_id = created.json()["id"]
    actor = database.scalar(select(User).where(User.username == "admin"))
    endpoint = f"/api/v1/tickets/{primary_id}/major-incident"
    details = {
        "severity": "SEV2", "incident_commander_user_id": actor.id,
        "business_impact": "Service is unavailable.", "current_status_summary": "Investigating shared outage.",
    }
    rejected = client.post(endpoint, headers=admin_headers, json={**details, "related_ticket_ids": [affected_id, 999999]})
    assert rejected.status_code == 404
    assert database.scalar(select(MajorIncident.id)) is None

    data = {**details, "related_ticket_ids": [primary_id, affected_id, affected_id]}
    result = client.post(endpoint, headers=admin_headers, json=data)
    assert result.status_code == 201, result.text
    incident_id = result.json()["id"]
    retry = client.post(endpoint, headers=admin_headers, json=data)
    assert retry.status_code == 201 and retry.json()["id"] == incident_id
    links = database.scalars(select(MajorIncidentTicketLink).where(MajorIncidentTicketLink.major_incident_id == incident_id))
    assert {(row.ticket_id, row.link_type) for row in links} == {(primary_id, "PRIMARY"), (affected_id, "AFFECTED")}


def test_major_incident_creates_primary_from_service_requests(client, admin_headers, database):
    from app.modules.configuration.models import TicketFormFieldSetting
    from app.modules.service_management.models import MajorIncident, MajorIncidentTicketLink

    source_id = _ticket(client, admin_headers, database, "SERVICE_REQUEST")
    source = database.get(Ticket, source_id)
    created = client.post("/api/v1/tickets", headers=admin_headers, json={
        "ticket_type_id": source.ticket_type_id,
        "client_id": source.client_id,
        "impact": "MEDIUM",
        "urgency": "MEDIUM",
        "subject": "Another affected service request",
        "description": "A second report of the same service disruption.",
    })
    assert created.status_code == 201, created.text
    related_id = created.json()["id"]
    draft = client.post("/api/v1/major-incidents/declaration-draft", headers=admin_headers, json={
        "ticket_ids": [source_id, related_id],
    })
    assert draft.status_code == 200, draft.text
    assert {item["id"]: item["description"] for item in draft.json()} == {
        source_id: source.description,
        related_id: "A second report of the same service disruption.",
    }
    actor = database.scalar(select(User).where(User.username == "admin"))
    engineer = User(
        username="incident-escalation", username_normalized="incident-escalation",
        email="incident-escalation@example.com", email_normalized="incident-escalation@example.com",
        full_name="Incident Escalation Engineer", user_type="EMPLOYEE",
        department="Support", is_active=True, password_hash=actor.password_hash, require_password_change=False,
    )
    assignment = database.scalar(select(TicketFormFieldSetting).where(
        TicketFormFieldSetting.field_key == "assigned_user_id",
    ))
    if assignment is None:
        assignment = TicketFormFieldSetting(field_key="assigned_user_id", is_visible=True)
        database.add(assignment)
    assignment.is_required = True
    database.add(engineer)
    database.commit()
    endpoint = f"/api/v1/tickets/{source_id}/major-incident"
    new_primary = {
        "subject": "Shared service interruption", "request_id": str(uuid4()),
        "assigned_user_id": actor.id, "follower_user_ids": [engineer.id],
        "escalation": {
            "engineer_id": engineer.id, "level": "SENIOR_ENGINEER",
            "reason": "Investigate the shared outage.",
        },
    }
    data = {
        "severity": "SEV2",
        "incident_commander_user_id": actor.id,
        "business_impact": "Service disrupted across the site.",
        "current_status_summary": "The team is investigating the shared outage.",
        "new_primary": new_primary,
        "related_ticket_ids": [related_id],
    }
    invalid = client.post(endpoint, headers=admin_headers, json={**data, "related_ticket_ids": [999999]})
    assert invalid.status_code == 404
    invalid = client.post(endpoint, headers=admin_headers, json={
        **data, "new_primary": {**new_primary, "escalation": {**new_primary["escalation"], "engineer_id": actor.id}},
    })
    assert invalid.status_code == 409
    assert set(database.scalars(select(Ticket.id))) == {source_id, related_id}

    result = client.post(endpoint, headers=admin_headers, json=data)
    assert result.status_code == 201, result.text
    incident = result.json()
    primary_id = incident["primary_ticket_id"]
    primary = database.get(Ticket, primary_id)
    assert database.get(TicketType, primary.ticket_type_id).code == "INCIDENT"
    assert primary.client_id == source.client_id
    assert primary.subject == data["new_primary"]["subject"]
    assert primary.assigned_user_id == actor.id
    assert database.get(TicketFollower, (primary_id, engineer.id)) is not None
    task = database.get(TicketTask, incident["escalation_task_id"])
    assert task.assigned_user_id == engineer.id
    assert task.ticket_id == primary_id
    retry = client.post(endpoint, headers=admin_headers, json=data)
    assert retry.status_code == 201 and retry.json()["id"] == incident["id"]
    assert set(database.scalars(select(Ticket.id))) == {primary_id, source_id, related_id}
    links = database.scalars(select(MajorIncidentTicketLink).where(
        MajorIncidentTicketLink.major_incident_id == incident["id"],
    ))
    assert {(link.ticket_id, link.link_type) for link in links} == {
        (primary_id, "PRIMARY"), (source_id, "AFFECTED"), (related_id, "AFFECTED"),
    }
    updates_url = f"/api/v1/major-incidents/{incident['id']}/updates"
    published = client.post(updates_url, headers=admin_headers, json={
        "update_type": "CLIENT", "client_message": "We are investigating the service outage.",
        "affected_ticket_ids": [related_id],
    })
    assert published.status_code == 201, published.text
    comments = list(database.scalars(select(TicketComment).where(TicketComment.is_internal.is_(False))))
    assert [(comment.ticket_id, comment.body) for comment in comments] == [
        (related_id, "We are investigating the service outage."),
    ]
    login = client.post("/api/v1/auth/login", json={"login": engineer.username, "password": "DevelopmentPassword!123"})
    assert login.status_code == 200, login.text
    assigned_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    queue = client.get("/api/v1/major-incidents/my-escalations", headers=assigned_headers)
    assert queue.status_code == 200 and [item["id"] for item in queue.json()] == [incident["id"]]
    result_url = f"/api/v1/major-incidents/{incident['id']}/escalation-result"
    assert client.post(result_url, headers=admin_headers, json={"result": "Verified findings."}).status_code == 404
    returned = client.post(result_url, headers=assigned_headers, json={"result": "Verified findings."})
    assert returned.status_code == 200, returned.text
    assert client.get("/api/v1/major-incidents/my-escalations", headers=assigned_headers).json() == []
    results = list(database.scalars(select(TicketComment).where(TicketComment.is_internal.is_(True))))
    assert len(results) == 1 and results[0].ticket_id == primary_id
    assert results[0].body.endswith("Verified findings.")

    source.assigned_user_id = actor.id
    source.status_id = database.scalar(select(TicketStatus.id).where(TicketStatus.code == "IN_PROGRESS"))
    database.commit()
    stored_incident = database.get(MajorIncident, incident["id"])
    stored_incident.status = "RESPONSE_ACTIVE"
    stored_incident.problem_follow_up_owner_user_id = actor.id
    stored_incident.problem_follow_up_due_at = server_now() + timedelta(days=1)
    database.commit()
    restore_url = f"/api/v1/major-incidents/{incident['id']}/transition"
    restored = client.post(restore_url, headers=admin_headers, json={
        "status": "SERVICE_RESTORED", "version": stored_incident.version,
        "affected_resolution_summary": "Restored and verified the shared service.",
        "root_cause_summary": "Shared service interruption.",
    })
    assert restored.status_code == 200, restored.text
    assert restored.json()["affected_closure"] == {"closed": 2, "already_closed": 0, "exceptions": []}
    database.refresh(source)
    database.refresh(primary)
    related = database.get(Ticket, related_id)
    assert database.get(TicketStatus, source.status_id).code == "CLOSED"
    assert database.get(TicketStatus, related.status_id).code == "CLOSED"
    assert source.resolved_at and related.resolved_at
    assert database.get(TicketStatus, primary.status_id).code != "CLOSED"


def test_ticket_grid_revision_tracks_creation_and_updates(client, admin_headers, database, monkeypatch):
    from app.modules.tickets import grid_revision

    initial = grid_revision.read_grid_revision(database)
    ticket_id = _ticket(client, admin_headers, database)
    created = grid_revision.read_grid_revision(database)
    assert created != initial
    assert grid_revision.read_grid_revision(database) == created

    ticket = database.get(Ticket, ticket_id)
    ticket.subject = "Updated subject visible in the Tickets grid"
    ticket.version += 1
    database.commit()
    updated = grid_revision.read_grid_revision(database)
    assert updated != created

    monkeypatch.setattr(grid_revision, "_cached_revision", None)
    monkeypatch.setattr(grid_revision, "_expires_at", 0.0)
    response = client.get("/api/v1/notifications/ticket-grid-revision", headers=admin_headers)
    assert response.status_code == 200, response.text
    assert response.json() == {"revision": updated}
    assert response.headers["cache-control"] == "no-store"
    assert client.get("/api/v1/notifications/ticket-grid-revision").status_code == 401
