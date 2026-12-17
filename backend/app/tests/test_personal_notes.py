from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.iam.models import User
from app.modules.iam.security import create_access_token
from app.tests.conftest import TEST_SETTINGS

PATH = "/api/v1/personal-notes"


def test_accounts_cannot_read_or_modify_another_users_note(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    created = client.post(PATH, headers=admin_headers, json={"body": "Private details"})
    assert created.status_code == 201, created.text
    note = created.json()
    owner = database.scalar(select(User).where(User.username == "admin"))
    assert owner is not None
    other = User(
        username="note-other", username_normalized="note-other",
        email="note-other@example.test", email_normalized="note-other@example.test",
        full_name="Other Employee", password_hash=owner.password_hash, user_type="EMPLOYEE",
        is_active=True, require_password_change=False,
    )
    database.add(other)
    database.commit()
    headers = {"Authorization": f"Bearer {create_access_token(other.id, TEST_SETTINGS)}"}
    note_path = f"{PATH}/{note['id']}"
    assert client.get(PATH, headers=headers).json() == []
    assert client.get(note_path, headers=headers).status_code == 404
    assert client.put(note_path, headers=headers, json={"body": "Changed", "version": note["version"]}).status_code == 404
    assert client.post(f"{note_path}/state", headers=headers, json={"action": "archive", "version": note["version"]}).status_code == 404


def test_pin_edit_archive_restore_and_search(client: TestClient, admin_headers: dict[str, str]) -> None:
    older = client.post(PATH, headers=admin_headers, json={
        "body": "Call about 20% discount",
        "related_type": "TICKET",
        "related_id": 42,
    }).json()
    newer = client.post(PATH, headers=admin_headers, json={"title": "Recent", "body": "Other note"}).json()
    url = f"{PATH}/{older['id']}"
    pinned = client.post(f"{url}/state", headers=admin_headers, json={"action": "pin", "version": older["version"]})
    assert pinned.status_code == 200, pinned.text
    assert [n["id"] for n in client.get(PATH, headers=admin_headers).json()] == [older["id"], newer["id"]]
    assert [n["id"] for n in client.get(PATH, headers=admin_headers, params={"search": "%"}).json()] == [older["id"]]
    assert client.put(url, headers=admin_headers, json={"body": "Stale", "version": older["version"]}).status_code == 409

    edited = client.put(url, headers=admin_headers, json={
        "title": "Follow up", "body": "Call about 20% discount", "version": pinned.json()["version"],
        "related_type": "TICKET", "related_id": 42,
    })
    assert edited.status_code == 200, edited.text
    archived = client.post(f"{url}/state", headers=admin_headers, json={"action": "archive", "version": edited.json()["version"]})
    assert archived.status_code == 200 and archived.json()["archived_at"]
    assert [n["id"] for n in client.get(PATH, headers=admin_headers).json()] == [newer["id"]]
    assert client.get(PATH, headers=admin_headers, params={"archived": True}).json()[0]["title"] == "Follow up"

    restored = client.post(f"{url}/state", headers=admin_headers, json={"action": "restore", "version": archived.json()["version"]})
    assert restored.status_code == 200 and restored.json()["archived_at"] is None
    assert restored.json()["pinned"] is True
    assert restored.json()["related_id"] == 42
    assert client.post(PATH, headers=admin_headers, json={"body": "  "}).status_code == 422



def test_retrying_initial_save_returns_existing_note(client: TestClient, admin_headers: dict[str, str]) -> None:
    data = {"body": "Save once", "request_key": "daf04fad-d13c-438b-a808-a6338fef3341"}
    first = client.post(PATH, headers=admin_headers, json=data)
    second = client.post(PATH, headers=admin_headers, json=data)
    assert first.status_code == second.status_code == 201
    assert first.json()["id"] == second.json()["id"]
    assert len(client.get(PATH, headers=admin_headers).json()) == 1



def test_note_color_priority_are_saved_and_search_finds_body(client: TestClient, admin_headers: dict[str, str]) -> None:
    response = client.post(PATH, headers=admin_headers, json={
        "body": "Maintenance follow-up", "color": "lavender", "priority": "high",
    })
    assert response.status_code == 201
    note = response.json()
    assert client.post(PATH, headers=admin_headers, json={"body": "Invalid", "priority": "critical"}).status_code == 422
    found = client.get(PATH, headers=admin_headers, params={"search": "maintenance"}).json()
    assert [(item["color"], item["priority"]) for item in found] == [("lavender", "high")]
    updated = client.put(f"{PATH}/{note['id']}", headers=admin_headers, json={
        "body": "Updated", "version": note["version"],
    }).json()
    assert (updated["color"], updated["priority"]) == ("lavender", "high")
