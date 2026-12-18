from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import server_today
from app.modules.clients.models import Client, ClientStatus
from app.modules.contracts.models import BusinessCalendar, Contract
from app.modules.iam.models import User
from app.modules.notifications.models import Notification
from app.modules.service_checklists.models import (
    ServiceChecklistOccurrence,
    ServiceChecklistSchedule,
)
from app.modules.tickets.models import Ticket, TicketTask


def test_delivery_date_provisions_one_client_checklist_and_updates_engineer(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    engineer = database.scalar(select(User).where(User.username == "admin"))
    assert engineer is not None
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    calendar_id = database.scalar(select(BusinessCalendar.id))
    created = client.post("/api/v1/clients", headers=admin_headers, json={
        "code": "CONTRACT-CHECKLIST", "name": "Contract checklist client", "status_id": status_id,
        "checklist_engineer_user_id": engineer.id,
    })
    assert created.status_code == 201, created.text
    client_id = created.json()["id"]
    assert created.json()["checklist_engineer_user_id"] == engineer.id
    assert database.scalar(select(ServiceChecklistSchedule).where(ServiceChecklistSchedule.client_id == client_id)) is None
    today = server_today()
    delivery = today + timedelta(days=3)
    contract = client.post("/api/v1/contracts", headers=admin_headers, json={
        "contract_number": "CHECKLIST-DELIVERY", "client_id": client_id, "name": "Contract checklist service",
        "start_date": str(today), "end_date": str(today + timedelta(days=365)), "calendar_id": calendar_id,
    })
    assert contract.status_code == 201, contract.text
    contract_id = contract.json()["id"]
    assert database.scalar(select(ServiceChecklistSchedule).where(ServiceChecklistSchedule.client_id == client_id)) is None
    update = client.patch(f"/api/v1/contracts/{contract_id}", headers=admin_headers, json={"delivery_date": str(delivery)})
    assert update.status_code == 200, update.text
    assert update.json()["delivery_date"] == str(delivery)
    schedule = database.scalar(select(ServiceChecklistSchedule).where(ServiceChecklistSchedule.client_id == client_id))
    assert schedule is not None and schedule.is_contract_managed
    assert schedule.contract_id == contract_id and schedule.starts_at.date() == delivery
    assert schedule.assigned_user_id == engineer.id and schedule.interval_days == 30
    assert database.scalar(select(Notification.id).where(Notification.recipient_user_id == engineer.id, Notification.notification_type == "SERVICE_CHECKLIST_ASSIGNED")) is not None
    event = database.scalar(select(ServiceChecklistOccurrence).where(ServiceChecklistOccurrence.schedule_id == schedule.id))
    assert event is not None and event.scheduled_at.date() == delivery
    details = client.get(f"/api/v1/service-checklists/occurrences/{event.id}", headers=admin_headers)
    assert details.status_code == 200, details.text
    assert [item["title"] for item in details.json()["items"]] == [
        "Backup database", "Backup Publish", "Backup services", "Backup doctor templates", "Backup doctor profiles", "Log cleanup",
    ]
    ticket = database.get(Ticket, event.ticket_id)
    assert ticket is not None and ticket.contract_id == contract_id and ticket.assigned_user_id == engineer.id
    repeat = client.patch(f"/api/v1/contracts/{contract_id}", headers=admin_headers, json={"delivery_date": str(delivery)})
    assert repeat.status_code == 200, repeat.text
    assert len(list(database.scalars(select(ServiceChecklistSchedule).where(ServiceChecklistSchedule.client_id == client_id)))) == 1
    assert len(list(database.scalars(select(ServiceChecklistOccurrence).where(ServiceChecklistOccurrence.schedule_id == schedule.id)))) == 1
    unassign = client.patch(f"/api/v1/clients/{client_id}", headers=admin_headers, json={"checklist_engineer_user_id": None})
    assert unassign.status_code == 200, unassign.text
    database.expire_all()
    assert schedule.assigned_user_id is None and event.assigned_user_id is None and ticket.assigned_user_id is None
    assert all(task.assigned_user_id is None for task in database.scalars(select(TicketTask).where(TicketTask.ticket_id == ticket.id)))
    suspended = client.patch(f"/api/v1/contracts/{contract_id}", headers=admin_headers, json={"status": "SUSPENDED"})
    assert suspended.status_code == 200, suspended.text
    database.expire_all()
    assert not schedule.is_active and event.status == "CANCELLED"


def test_bulk_provision_is_bounded_idempotent_and_uses_delivery_anchor(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    calendar_id = database.scalar(select(BusinessCalendar.id))
    today = server_today()
    delivery = today - timedelta(days=44)
    customer = Client(code="LEGACY-CHECKLIST", name="Legacy checklist client", status_id=status_id)
    database.add(customer)
    database.flush()
    database.add(Contract(contract_number="LEGACY-CHECKLIST", client_id=customer.id, name="Legacy service",
                          status="ACTIVE", is_active=True, start_date=delivery, delivery_date=delivery,
                          end_date=today + timedelta(days=120), calendar_id=calendar_id))
    database.commit()
    endpoint = "/api/v1/service-checklists/contract-provision"
    before = client.get(endpoint, headers=admin_headers)
    assert before.status_code == 200, before.text
    assert before.json()["missing"] == 1
    run = client.post(endpoint, headers=admin_headers, params={"limit": 1})
    assert run.status_code == 200, run.text
    assert run.json() == {"created": 1, "remaining": 0}
    schedule = database.scalar(select(ServiceChecklistSchedule).where(ServiceChecklistSchedule.client_id == customer.id))
    assert schedule is not None and schedule.starts_at.date() == delivery and schedule.assigned_user_id is None
    event = database.scalar(select(ServiceChecklistOccurrence).where(ServiceChecklistOccurrence.schedule_id == schedule.id))
    assert event is not None and event.scheduled_at.date() == delivery + timedelta(days=30)
    duplicate = client.post(endpoint, headers=admin_headers, params={"limit": 1})
    assert duplicate.json() == {"created": 0, "remaining": 0}
    detail = client.get(f"/api/v1/service-checklists/occurrences/{event.id}", headers=admin_headers).json()
    completed = client.post(f"/api/v1/service-checklists/occurrences/{event.id}/quick-complete", headers=admin_headers, json={
        "version": detail["version"], "complete": True, "service_provided": "Preventive maintenance performed",
        "completion_summary": "All six maintenance tasks verified.",
        "items": [{"item_id": item["id"], "choice": "DONE", "resource_path": f"verified/{item['id']}",
                   "evidence_reference": f"verified/{item['id']}", "check_date": str(today)} for item in detail["items"]],
    })
    assert completed.status_code == 200, completed.text
    next_event = database.get(ServiceChecklistOccurrence, completed.json()["next_occurrence_id"])
    assert next_event is not None and next_event.scheduled_at.date() == delivery + timedelta(days=60)
    next_detail = client.get(f"/api/v1/service-checklists/occurrences/{next_event.id}", headers=admin_headers).json()
    assert len(next_detail["items"]) == 6 and all(item["evidence_required"] for item in next_detail["items"])

