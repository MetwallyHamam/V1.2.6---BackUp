from datetime import timedelta
from unittest.mock import Mock

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.dialects import mssql
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.modules.iam.models import User
from app.modules.iam.security import create_access_token
from app.modules.notifications.email_service import process_email_outbox
from app.modules.notifications.models import EventOutbox, Notification
from app.modules.personal_todos.reminders import TODO_EMAIL_EVENT, queue_due_todos
from app.tests.conftest import TEST_SETTINGS

PATH = "/api/v1/personal-todos"


def test_personal_todo_owner_and_lifecycle(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    created = client.post(PATH, headers=admin_headers, json={"title": "  Call the client  "})
    assert created.status_code == 201, created.text
    todo = created.json()
    assert todo["title"] == "Call the client"
    assert client.get(PATH, headers=admin_headers).json()[0]["id"] == todo["id"]

    owner = database.scalar(select(User).where(User.username == "admin"))
    assert owner is not None
    other = User(
        username="todo-other", username_normalized="todo-other",
        email="todo-other@example.test", email_normalized="todo-other@example.test",
        full_name="Other Employee", password_hash=owner.password_hash, user_type="EMPLOYEE",
        is_active=True, require_password_change=False,
    )
    database.add(other)
    database.commit()
    other_headers = {"Authorization": f"Bearer {create_access_token(other.id, TEST_SETTINGS)}"}
    assert client.get(PATH, headers=other_headers).json() == []
    assert client.get(f"{PATH}/{todo['id']}", headers=other_headers).status_code == 404
    assert client.post(f"{PATH}/{todo['id']}/complete", headers=other_headers, json={"version": todo["version"]}).status_code == 404

    complete = client.post(f"{PATH}/{todo['id']}/complete", headers=admin_headers, json={"version": todo["version"]})
    assert complete.status_code == 200 and complete.json()["completed_at"]
    assert client.get(PATH, headers=admin_headers).json() == []
    assert client.get(PATH, headers=admin_headers, params={"completed": True}).json()[0]["id"] == todo["id"]
    assert client.post(f"{PATH}/{todo['id']}/snooze", headers=admin_headers, json={"version": todo["version"], "minutes": 15}).status_code == 409
    reopened = client.post(
        f"{PATH}/{todo['id']}/reopen", headers=admin_headers, json={"version": complete.json()["version"]},
    )
    assert reopened.status_code == 200 and reopened.json()["completed_at"] is None


def test_due_reminder_query_uses_sql_server_bit_equality() -> None:
    database = Mock(spec=Session)
    database.execute.return_value = []
    assert queue_due_todos(database) == 0
    statement = database.execute.call_args.args[0]
    sql = str(statement.compile(dialect=mssql.dialect(), compile_kwargs={"literal_binds": True}))
    assert "users.is_active = 1" in sql


def test_due_reminder_is_queued_once_and_completed_task_cancels_email(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    now = server_now()
    due = now + timedelta(minutes=5)
    reminder = {"title": "Private call", "reminder_at": due.isoformat(), "email_reminder": True}
    first = client.post(PATH, headers=admin_headers, json=reminder).json()
    second = client.post(PATH, headers=admin_headers, json=reminder).json()
    assert queue_due_todos(database, now=now) == 0
    owner = database.scalar(select(User).where(User.username == "admin"))
    assert owner is not None
    owner.is_active = False
    database.commit()
    assert queue_due_todos(database, now=due + timedelta(seconds=1)) == 0
    owner.is_active = True
    database.commit()
    assert queue_due_todos(database, now=due + timedelta(seconds=1)) == 2
    assert queue_due_todos(database, now=due + timedelta(seconds=2)) == 0
    assert database.scalar(select(func.count()).select_from(Notification).where(
        Notification.notification_type == "PERSONAL_TODO",
    )) == 2
    assert database.scalar(select(func.count()).select_from(EventOutbox).where(
        EventOutbox.event_type == TODO_EMAIL_EVENT,
    )) == 2
    response = client.post(
        f"{PATH}/{first['id']}/complete", headers=admin_headers, json={"version": first["version"]},
    )
    assert response.status_code == 200, response.text
    messages: list[tuple[str, str, str]] = []

    def send(to: str, subject: str, body: str) -> None:
        messages.append((to, subject, body))

    counts = process_email_outbox(database, TEST_SETTINGS, sender=send, now=due + timedelta(seconds=3))
    assert counts["sent"] == 1 and counts["skipped"] == 1
    assert f"/my-workspace?todo={second['id']}" in messages[0][2]
    assert "Private call" not in messages[0][2]
    assert process_email_outbox(database, TEST_SETTINGS, sender=send)["sent"] == 0
    assert len(messages) == 1


def test_snooze_reschedules_without_moving_due_date(
    client: TestClient, admin_headers: dict[str, str], database: Session,
) -> None:
    now = server_now()
    response = client.post(PATH, headers=admin_headers, json={
        "title": "Follow up",
        "due_at": (now + timedelta(hours=3)).isoformat(),
        "reminder_at": (now + timedelta(minutes=5)).isoformat(),
    })
    todo = response.json()
    snoozed = client.post(f"{PATH}/{todo['id']}/snooze", headers=admin_headers, json={
        "version": todo["version"], "minutes": 60,
    })
    assert snoozed.status_code == 200, snoozed.text
    assert snoozed.json()["due_at"] == todo["due_at"]
    assert queue_due_todos(database, now=now + timedelta(minutes=10)) == 0
    assert queue_due_todos(database, now=now + timedelta(minutes=61)) == 1



def test_color_priority_and_search(client: TestClient, admin_headers: dict[str, str]) -> None:
    urgent_response = client.post(PATH, headers=admin_headers, json={
        "title": "ALFA 50% follow-up", "color": "ocean", "priority": "urgent",
    })
    assert urgent_response.status_code == 201
    urgent = urgent_response.json()
    normal = client.post(PATH, headers=admin_headers, json={"title": "Routine"}).json()
    assert normal["color"] == "neutral" and normal["priority"] == "normal"
    assert [todo["id"] for todo in client.get(PATH, headers=admin_headers).json()] == [urgent["id"], normal["id"]]
    found = client.get(PATH, headers=admin_headers, params={"search": "alfa 50%"}).json()
    assert [(todo["color"], todo["priority"]) for todo in found] == [("ocean", "urgent")]
    updated = client.put(f"{PATH}/{urgent['id']}", headers=admin_headers, json={
        "title": "Edited by an older client", "version": urgent["version"],
    }).json()
    assert (updated["color"], updated["priority"]) == ("ocean", "urgent")
    assert client.post(PATH, headers=admin_headers, json={"title": "Invalid", "color": "white"}).status_code == 422
