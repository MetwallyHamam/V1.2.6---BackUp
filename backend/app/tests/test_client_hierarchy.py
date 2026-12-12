from datetime import datetime, time, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.clients.hierarchy import (
    get_client_path,
    get_descendants,
    get_scope_ids,
    is_descendant,
)
from app.core.clock import server_timezone, server_today
from app.modules.clients.models import Client, ClientStatus, ClientWorkActivity
from app.modules.contracts.models import BusinessCalendar, Contract, ContractClientLink
from app.modules.iam.models import AuditLog, User, UserClientScope
from app.modules.iam.service import effective_permissions
from app.modules.tickets.models import Ticket, TicketStatus, TicketType


def _create(api, headers, status_id: int, code: str, name: str, parent_client_id: int | None = None):
    response = api.post(
        "/api/v1/clients",
        headers=headers,
        json={"code": code, "name": name, "status_id": status_id, "parent_client_id": parent_client_id},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_client_register_filters_contract_dates_and_linked_clients(client, admin_headers, database: Session):
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    named = {
        key: _create(client, admin_headers, status_id, f"CF-{key}", f"Contract filter {key}")["id"]
        for key in ("direct", "linked", "none", "active")
    }
    database.get(Client, named["linked"]).is_active = False
    today = server_today()
    calendar = database.scalar(select(BusinessCalendar.id))
    expired = Contract(
        client_id=named["direct"], contract_number="CF-EXPIRED", name="Expired assignment",
        start_date=today - timedelta(days=30), end_date=today - timedelta(days=1),
        status="ACTIVE", calendar_id=calendar,
    )
    active = Contract(
        client_id=named["active"], contract_number="CF-ACTIVE", name="Active assignment",
        start_date=today, end_date=today + timedelta(days=30), status="ACTIVE", calendar_id=calendar,
    )
    database.add_all([expired, active])
    database.flush()
    database.add(ContractClientLink(contract_id=expired.id, client_id=named["linked"]))
    database.commit()

    for state, account, expected in (
        ("EXPIRED", "ALL", {"direct", "linked"}),
        ("EXPIRED", "INACTIVE", {"linked"}),
        ("NONE", "ALL", {"none"}),
        ("ACTIVE", "ALL", {"active"}),
        ("EXPIRING_SOON", "ALL", {"active"}),
    ):
        result = client.get("/api/v1/clients/search-page", headers=admin_headers, params={
            "search": "Contract filter", "contract_status": state, "account_status": account,
        })
        assert result.status_code == 200, result.text
        assert {item["id"] for item in result.json()["items"]} == {named[key] for key in expected}
        assert result.json()["total"] == len(expected)


def test_client_register_filters_out_ticket_and_non_ticket_activity(client, admin_headers, database: Session):
    status = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    named = {key: _create(client, admin_headers, status, f"IDLE-{key}", f"Activity filter {key}")["id"]
             for key in ("ticket", "manual", "older", "empty")}
    today = server_today()
    start = today - timedelta(days=5)
    owner = database.scalar(select(User.id).limit(1))
    ticket_at = datetime.combine(start, time.min, tzinfo=server_timezone())
    database.add(Ticket(
        ticket_number="IDLE-FILTER-TEST", client_id=named["ticket"],
        ticket_type_id=database.scalar(select(TicketType.id).limit(1)),
        status_id=database.scalar(select(TicketStatus.id).limit(1)), created_by_user_id=owner,
        impact="LOW", urgency="LOW", priority="P4", subject="Activity filter ticket",
        description="Created on the first day of the filter.", created_at=ticket_at, last_activity_at=ticket_at,
    ))
    for key, day in (("manual", today), ("older", start - timedelta(days=1))):
        database.add(ClientWorkActivity(
            client_id=named[key], year=day.year, work_date=day, category="SUPPORT",
            minutes=30, description="Manual work", source_key=f"idle-test-{key}", created_by_user_id=owner,
        ))
    database.commit()
    endpoint = "/api/v1/clients/search-page"
    result = client.get(endpoint, headers=admin_headers, params={
        "search": "Activity filter", "no_activity_from": start.isoformat(), "no_activity_to": today.isoformat(), "limit": 1,
    })
    assert result.status_code == 200, result.text
    assert result.json()["total"] == 2
    assert result.json()["items"][0]["id"] == named["empty"]
    invalid = client.get(endpoint, headers=admin_headers, params={"no_activity_from": today.isoformat()})
    assert invalid.status_code == 409


def test_client_saved_view_lifecycle(client, admin_headers):
    endpoint = "/api/v1/clients/saved-views"
    payload = {"name": "Renewals", "filters": {"contract_status": "EXPIRING_SOON", "city_id": 1}}
    created = client.post(endpoint, headers=admin_headers, json=payload)
    assert created.status_code == 201, created.text
    view_id = created.json()["id"]
    assert created.json()["filters"] == payload["filters"]
    assert client.post(endpoint, headers=admin_headers, json=payload).status_code == 409
    payload = {"name": "Inactive accounts", "filters": {"account_status": "INACTIVE"}}
    updated = client.put(f"{endpoint}/{view_id}", headers=admin_headers, json=payload)
    assert updated.status_code == 200, updated.text
    assert client.get(endpoint, headers=admin_headers).json() == [{"id": view_id, **payload}]
    assert client.delete(f"{endpoint}/{view_id}", headers=admin_headers).status_code == 204
    assert client.get(endpoint, headers=admin_headers).json() == []


def test_hierarchy_traversal_endpoints_and_standalone_compatibility(client, admin_headers, database: Session) -> None:
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    root = _create(client, admin_headers, status_id, "HROOT", "Hierarchy Root")
    child = _create(client, admin_headers, status_id, "HCHILD", "Hierarchy Child", root["id"])
    leaf = _create(client, admin_headers, status_id, "HLEAF", "Hierarchy Leaf", child["id"])
    standalone = _create(client, admin_headers, status_id, "HALONE", "Standalone")

    assert [item.id for item in get_client_path(database, leaf["id"])] == [root["id"], child["id"], leaf["id"]]
    assert [item.id for item in get_descendants(database, root["id"])] == [child["id"], leaf["id"]]
    assert get_scope_ids(database, root["id"], "DIRECT_CHILDREN") == [root["id"], child["id"]]
    assert is_descendant(database, root["id"], leaf["id"])

    response = client.get(f"/api/v1/clients/{root['id']}/hierarchy", headers=admin_headers)
    assert response.status_code == 200
    assert response.json()["client"]["descendant_count"] == 2
    assert response.json()["descendants"][1]["hierarchy_path"] == "Hierarchy Root > Hierarchy Child > Hierarchy Leaf"
    assert client.get(f"/api/v1/clients/{standalone['id']}", headers=admin_headers).json()["parent_client_id"] is None


def test_hierarchy_rejects_cycles_missing_parent_and_parent_delete(client, admin_headers, database: Session) -> None:
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    root = _create(client, admin_headers, status_id, "CROOT", "Cycle Root")
    child = _create(client, admin_headers, status_id, "CCHILD", "Cycle Child", root["id"])

    response = client.patch(f"/api/v1/clients/{root['id']}", headers=admin_headers, json={"parent_client_id": child["id"]})
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "CLIENT_HIERARCHY_CYCLE"
    response = client.patch(f"/api/v1/clients/{root['id']}", headers=admin_headers, json={"parent_client_id": root["id"]})
    assert response.status_code == 409
    response = client.post("/api/v1/clients", headers=admin_headers, json={"code": "BADP", "name": "Bad Parent", "status_id": status_id, "parent_client_id": 999999})
    assert response.status_code == 404
    response = client.delete(f"/api/v1/clients/{root['id']}", headers=admin_headers)
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "CLIENT_HAS_CHILDREN"

    response = client.patch(f"/api/v1/clients/{child['id']}", headers=admin_headers, json={"parent_client_id": None})
    assert response.status_code == 200
    audit = database.scalar(select(AuditLog).where(AuditLog.entity_type == "Client", AuditLog.entity_id == str(child["id"]), AuditLog.action == "client.updated").order_by(AuditLog.id.desc()))
    assert audit is not None and "old_hierarchy_path" in (audit.new_values_json or "")


def test_department_master_remains_active_and_assignable(client, admin_headers, database: Session) -> None:
    response = client.post("/api/v1/departments", headers=admin_headers, json={"code": "WAVE1", "name": "Wave 1 Department", "is_active": True})
    assert response.status_code == 201, response.text
    listed = client.get("/api/v1/departments", headers=admin_headers)
    assert any(item["id"] == response.json()["id"] for item in listed.json())

    department_id = response.json()["id"]
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    record = _create(client, admin_headers, status_id, "SHARED", "Shared Client")
    for name in ("First edit", "Second edit"):
        updated = client.patch(
            f"/api/v1/clients/{record['id']}",
            headers=admin_headers,
            json={"name": name, "shared_department_ids": [department_id]},
        )
        assert updated.status_code == 200, updated.text
        assert updated.json()["shared_department_ids"] == [department_id]


def test_explicit_portal_hierarchy_scope_expands_clients_but_defaults_exact(client, admin_headers, database: Session) -> None:
    status_id = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    root = _create(client, admin_headers, status_id, "PSROOT", "Portal Scope Root")
    child = _create(client, admin_headers, status_id, "PSCHILD", "Portal Scope Child", root["id"])
    leaf = _create(client, admin_headers, status_id, "PSLEAF", "Portal Scope Leaf", child["id"])
    user = database.scalar(select(User).where(User.username == "admin"))
    database.add(UserClientScope(user_id=user.id, client_id=root["id"], scope_mode="CLIENT_ONLY")); database.commit()
    assert effective_permissions(database, user).client_scope_ids == [root["id"]]
    scope = database.get(UserClientScope, (user.id, root["id"]))
    scope.scope_mode = "CLIENT_AND_ALL_DESCENDANTS"; database.commit()
    assert effective_permissions(database, user).client_scope_ids == [root["id"], child["id"], leaf["id"]]
