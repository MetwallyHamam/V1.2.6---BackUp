from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.integrations import sync_routes
from app.modules.integrations.models import SyncEvent, SyncRecordLink

API = "/api/v1/integrations/sync"


def connector(client: TestClient, headers: dict[str, str], name: str = "CRM", **extra):
    response = client.post(f"{API}/admin/connectors", headers=headers, json={
        "name": name,
        "operations": ["client.create", "client.update", "ticket.create", "ticket.update"],
        **extra,
    })
    assert response.status_code == 201, response.text
    return response.json()


def test_scoped_sync_client_and_ticket_lifecycle(client: TestClient, admin_headers, database: Session):
    created = connector(client, admin_headers)
    headers = {"X-API-Key": created["api_key"]}
    request = {"event_id": "create-client-1", "external_id": "C-001", "data": {"name": "External Clinic"}}
    first = client.post(f"{API}/clients", headers=headers, json=request)
    assert first.status_code == 201, first.text
    duplicate = client.post(f"{API}/clients", headers=headers, json=request)
    assert duplicate.json()["duplicate"] is True
    conflict = client.post(f"{API}/clients", headers=headers, json={**request, "data": {"name": "Other clinic"}})
    assert conflict.status_code == 409
    updated = client.patch(f"{API}/clients", headers=headers, json={
        "event_id": "update-client-1", "external_id": "C-001", "data": {"name": "Renamed Clinic", "phone_number": "01234"},
    })
    assert updated.status_code == 200, updated.text
    read = client.get(f"{API}/clients/C-001", headers=headers)
    assert read.json()["data"]["name"] == "Renamed Clinic"

    ticket = client.post(f"{API}/tickets", headers=headers, json={
        "event_id": "create-ticket-1", "external_id": "T-001",
        "data": {"client_external_id": "C-001", "subject": "External incident", "description": "External incident description"},
    })
    assert ticket.status_code == 201, ticket.text
    result = ticket.json()
    changed = client.patch(f"{API}/tickets", headers=headers, json={
        "event_id": "update-ticket-1", "external_id": "T-001",
        "data": {"version": result["version"], "reason": "External update", "subject": "Changed incident"},
    })
    assert changed.status_code == 200, changed.text
    assert client.get(f"{API}/tickets/T-001", headers=headers).json()["data"]["subject"] == "Changed incident"
    other = connector(client, admin_headers, "Other CRM")
    assert client.get(f"{API}/tickets/T-001", headers={"X-API-Key": other["api_key"]}).status_code == 404
    assert len(list(database.scalars(select(SyncRecordLink)))) == 2
    assert len(list(database.scalars(select(SyncEvent)))) == 4
    assert client.post(f"{API}/admin/connectors/{created['id']}/revoke", headers=admin_headers).status_code == 200
    assert client.get(f"{API}/tickets/T-001", headers=headers).status_code == 401


def test_configurable_mapping_preview_pull_and_documentation(client: TestClient, admin_headers, monkeypatch):
    mapping = {"event_id": "event", "external_id": "customer.id", "data.name": "customer.fullName"}
    created = connector(client, admin_headers, mappings={"client.create": mapping})
    headers = {"X-API-Key": created["api_key"]}
    payload = {"event": "remote-1", "customer": {"id": "X-1", "fullName": "Mapped Client"}}
    preview = client.post(f"{API}/admin/connectors/{created['id']}/preview/client.create", headers=admin_headers, json=payload)
    assert preview.status_code == 200, preview.text
    assert preview.json()["data"]["name"] == "Mapped Client"
    pushed = client.post(f"{API}/mapped/client.create", headers=headers, json=payload)
    assert pushed.status_code == 200, pushed.text

    monkeypatch.setattr(sync_routes, "execute", lambda *_args, **_kwargs: {"records": [
        {"event": "remote-2", "customer": {"id": "X-2", "fullName": "Pulled Client"}},
    ]})
    request = {"target": "external-crm", "operation": "client.create", "items_path": "records", "apply": False}
    path = f"{API}/admin/connectors/{created['id']}/pull"
    assert client.post(path, headers=admin_headers, json=request).json()["count"] == 1
    assert client.get(f"{API}/clients/X-2", headers=headers).status_code == 404
    run = client.post(path, headers=admin_headers, json={**request, "apply": True})
    assert run.status_code == 200, run.text
    assert run.json()["results"][0]["result"]["external_id"] == "X-2"

    schema = client.get(f"{API}/openapi.json").json()
    assert "/integrations/sync/clients" in schema["paths"]
    assert schema["components"]["securitySchemes"]["MIHUBIntegrationKey"]["name"] == "X-API-Key"
    assert client.get(f"{API}/docs").status_code == 200
