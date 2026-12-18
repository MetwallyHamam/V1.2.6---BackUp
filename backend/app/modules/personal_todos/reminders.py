import json
from datetime import datetime

from sqlalchemy import select, true, update
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.modules.iam.models import User
from app.modules.notifications.models import EventOutbox, Notification
from app.modules.personal_todos.models import PersonalTodo

TODO_EMAIL_EVENT = "PERSONAL_TODO_EMAIL"


def todo_link(todo_id: int) -> str:
    return f"/my-workspace?todo={todo_id}"


def queue_due_todos(db: Session, *, now: datetime | None = None, limit: int = 100) -> int:
    now = now or server_now()
    due = (
        PersonalTodo.reminder_at <= now,
        PersonalTodo.reminder_queued_at.is_(None),
        PersonalTodo.completed_at.is_(None),
    )
    candidates = list(db.execute(
        select(PersonalTodo.id, PersonalTodo.version).join(User, User.id == PersonalTodo.owner_id)
        .where(*due, User.is_active == true(), User.user_type == "EMPLOYEE")
        .order_by(PersonalTodo.reminder_at, PersonalTodo.id).limit(limit)
    ))
    queued = 0
    for todo_id, version in candidates:
        claim = db.execute(
            update(PersonalTodo).where(PersonalTodo.id == todo_id, PersonalTodo.version == version, *due)
            .values(reminder_queued_at=now).returning(
                PersonalTodo.owner_id, PersonalTodo.title, PersonalTodo.reminder_key, PersonalTodo.email_reminder,
            )
        ).one_or_none()
        if claim is None:
            continue
        key = f"personal-todo:{todo_id}:{claim.reminder_key}"
        link = todo_link(todo_id)
        db.add(Notification(
            recipient_user_id=claim.owner_id, notification_type="PERSONAL_TODO", severity="INFO",
            title="To-do reminder", message=claim.title, deep_link=link, deduplication_key=key,
        ))
        if claim.email_reminder:
            db.add(EventOutbox(
                event_type=TODO_EMAIL_EVENT, aggregate_type="personal_todo", aggregate_id=str(todo_id),
                deduplication_key=key, payload_json=json.dumps({"reminder_key": claim.reminder_key}),
            ))
        queued += 1
    db.commit()
    return queued
