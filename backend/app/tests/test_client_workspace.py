from datetime import timedelta
from urllib.parse import urlsplit

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.modules.clients.models import Client, ClientStatus, ClientWorkPlanItem
from app.modules.iam.models import User
from app.modules.service_management.models import ChangeRequestDetail
from app.modules.tickets.models import Ticket, TicketStatus, TicketType
from app.tests.test_client_portal import create_portal_user


def test_workspace_totals_are_independent_of_the_record_page(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    active = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    actor = database.scalar(select(User.id).where(User.username == "admin"))
    ticket_type = database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT"))
    new_status = database.scalar(select(TicketStatus.id).where(TicketStatus.code == "NEW"))
    resolved_status = database.scalar(select(TicketStatus.id).where(TicketStatus.code == "RESOLVED"))
    assert active and actor and ticket_type and new_status and resolved_status
    customer = Client(code="PAGED-WORKSPACE", name="Paged workspace", status_id=active)
    database.add(customer)
    database.flush()
    now = server_now()
    database.add_all([
        Ticket(
            ticket_number=f"WORKSPACE-{index}",
            ticket_type_id=ticket_type,
            client_id=customer.id,
            created_by_user_id=actor,
            status_id=new_status if index < 202 else resolved_status,
            impact="MEDIUM", urgency="MEDIUM", priority="P3",
            subject=f"Workspace record {index}", description="Workspace test records.",
            created_at=now, updated_at=now, resolved_at=None if index < 202 else now,
        )
        for index in range(205)
    ])
    database.commit()
    path = f"/api/v1/clients/{customer.id}/workspace"
    seen: set[int] = set()
    for offset, expected_size in ((0, 200), (200, 5)):
        response = client.get(path, headers=admin_headers, params={"record_offset": offset})
        assert response.status_code == 200, response.text
        data = response.json()
        assert (data["open_total"], data["finished_total"]) == (202, 3)
        ids = {row["id"] for row in data["open"] + data["finished"]}
        assert len(ids) == expected_size
        assert seen.isdisjoint(ids)
        seen.update(ids)


def test_workspace_meeting_conversion_and_live_sharing(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    active = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    customer = Client(code="WORKSPACE", name="Workspace customer", status_id=active)
    other = Client(code="OTHER-WORKSPACE", name="Other customer", status_id=active)
    admin = database.scalar(select(User).where(User.username == "admin"))
    admin.participates_in_operations = True
    database.add_all([customer, other])
    database.commit()
    path = f"/api/v1/clients/{customer.id}/workspace"
    posted = client.post(f"{path}/items", headers=admin_headers, json={
        "title": "Review currency request", "section": "ERP", "next_step": "Customer to provide requirements",
        "published": True, "agenda": True, "status": "WAITING_CLIENT",
    })
    assert posted.status_code == 201, posted.text
    plan = posted.json()
    hidden = client.post(f"{path}/items", headers=admin_headers, json={"title": "Private team note", "agenda": True})
    assert hidden.status_code == 201, hidden.text
    elsewhere = client.post(f"/api/v1/clients/{other.id}/workspace/items", headers=admin_headers, json={
        "title": "Different company's agenda", "agenda": True, "published": True,
    })
    assert elsewhere.status_code == 201, elsewhere.text

    now = server_now()
    meeting = client.post("/api/v1/internal-operations", headers=admin_headers, json={
        "title": "Customer review meeting", "operation_type": "MEETING",
        "starts_at": (now + timedelta(days=1)).isoformat(), "ends_at": (now + timedelta(days=1, hours=1)).isoformat(),
        "client_id": customer.id, "assignee_user_ids": [admin.id], "include_client_agenda": True,
    })
    assert meeting.status_code == 201, meeting.text
    assert {topic["id"] for topic in meeting.json()["meeting_agenda"]} == {plan["id"], hidden.json()["id"]}

    ticket_type_id = database.scalar(select(TicketType.id).where(TicketType.code == "SERVICE_REQUEST"))
    ticket_payload = {
        "work_plan_item_id": plan["id"], "work_plan_item_version": plan["version"],
        "ticket_type_id": ticket_type_id, "client_id": customer.id,
        "subject": "Currency request review", "description": "Review the customer currency request.",
        "impact": "MEDIUM", "urgency": "MEDIUM",
    }
    ticket_response = client.post("/api/v1/tickets", headers=admin_headers, json=ticket_payload)
    assert ticket_response.status_code == 201, ticket_response.text
    ticket_id = ticket_response.json()["id"]
    assert database.get(ClientWorkPlanItem, plan["id"]).linked_ticket_id == ticket_id
    assert client.post("/api/v1/tickets", headers=admin_headers, json=ticket_payload).status_code == 409
    assert client.post("/api/v1/tickets", headers=admin_headers, json={**ticket_payload, "client_id": other.id}).status_code == 404

    at_workspace = client.get(path, headers=admin_headers)
    assert at_workspace.status_code == 200, at_workspace.text
    assert [row["id"] for row in at_workspace.json()["open"]] == [ticket_id]
    share_data = {"label": "Client meeting", "period": "MONTH", "ticket_ids": [ticket_id]}
    shares = [
        client.post(f"{path}/shares", headers=admin_headers, json={**share_data, "snapshot": snapshot})
        for snapshot in (False, True)
    ]
    assert all(response.status_code == 201 for response in shares), [response.text for response in shares]
    live_share, snapshot_share = (response.json() for response in shares)

    def public(share):
        url = urlsplit(share["url"])
        return client.get("/api/v1/public/client-overview/" + url.path.split("/")[-1])

    public_live = public(live_share)
    assert public_live.status_code == 200, public_live.text
    assert public_live.headers["Cache-Control"] == "no-store"
    assert [row["title"] for row in public_live.json()["agenda"]] == [plan["title"]]
    assert [row["id"] for row in public_live.json()["open"]] == [ticket_id]

    ticket = database.get(Ticket, ticket_id)
    ticket.status_id = database.scalar(select(TicketStatus.id).where(TicketStatus.code == "RESOLVED"))
    ticket.resolved_at = now
    database.commit()
    assert [row["id"] for row in public(live_share).json()["finished"]] == [ticket_id]
    assert [row["id"] for row in public(snapshot_share).json()["open"]] == [ticket_id]
    assert client.post(f"{path}/shares/{live_share['id']}/revoke", headers=admin_headers).status_code == 200
    assert public(live_share).status_code == 404

    portal_user = create_portal_user(database, customer.id)
    login = client.post("/api/v1/auth/login", json={
        "login": portal_user.username, "password": "PortalPassword!123",
    })
    assert login.status_code == 200, login.text
    portal_headers = {"Authorization": "Bearer " + login.json()["access_token"]}
    portal = client.get("/api/v1/portal/client-work-plan", headers=portal_headers, params={"client_id": customer.id})
    assert portal.status_code == 200, portal.text
    assert [item["title"] for item in portal.json()] == [plan["title"]]
    assert portal.json()[0]["linked_ticket_id"] == ticket_id
    assert client.get("/api/v1/portal/client-work-plan", headers=portal_headers, params={"client_id": other.id}).status_code == 404

    change_type = database.scalar(select(TicketType.id).where(TicketType.code == "CHANGE_REQUEST"))
    private_plan = hidden.json()
    cr = client.post("/api/v1/tickets", headers=admin_headers, json={
        **ticket_payload, "ticket_type_id": change_type,
        "work_plan_item_id": private_plan["id"], "work_plan_item_version": private_plan["version"],
        "change_request": {
            "guided_workflow": True, "request_kind": "UPDATE_EXISTING_FEATURE",
            "purpose": "Review the currency rate rules.", "detailed_description": "Change the currency rate workflow.",
            "business_impact": "Accurate reporting.", "expected_result": "Confirmed currency rate handling.",
        },
    })
    assert cr.status_code == 201, cr.text
    assert database.scalar(select(ChangeRequestDetail).where(ChangeRequestDetail.ticket_id == cr.json()["id"]))
    assert database.get(ClientWorkPlanItem, private_plan["id"]).linked_ticket_id == cr.json()["id"]
