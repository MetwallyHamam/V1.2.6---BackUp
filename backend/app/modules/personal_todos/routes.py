from datetime import UTC, timedelta
from uuid import uuid4

from fastapi import APIRouter, Depends, Query
from sqlalchemy import case, select
from sqlalchemy.orm import Session

from app.api.dependencies import current_employee
from app.core.clock import as_server_time, server_now
from app.core.exceptions import ConflictError, NotFoundError
from app.db.session import get_db
from app.modules.iam.models import User
from app.modules.personal_todos.models import PersonalTodo
from app.modules.personal_todos.schemas import TodoAction, TodoEdit, TodoRead, TodoSnooze, TodoWrite

router = APIRouter(prefix="/personal-todos", tags=["personal to-dos"])


def owned_todo(db: Session, actor: User, todo_id: int) -> PersonalTodo:
    row = db.scalar(select(PersonalTodo).where(
        PersonalTodo.id == todo_id, PersonalTodo.owner_id == actor.id,
    ))
    if row is None:
        raise NotFoundError("To-do not found.")
    return row


def check_version(row: PersonalTodo, version: int) -> None:
    if row.version != version:
        raise ConflictError("TODO_CHANGED", "The to-do changed. Refresh it and try again.")


def apply_fields(row: PersonalTodo, data: TodoWrite) -> None:
    previous = as_server_time(row.reminder_at) if row.reminder_at else None
    reminder = as_server_time(data.reminder_at) if data.reminder_at else None
    if reminder != previous:
        if reminder and reminder <= server_now():
            raise ConflictError("TODO_REMINDER_PAST", "Choose a future reminder time.")
        row.reminder_key = uuid4().hex
        row.reminder_queued_at = None
    row.title = data.title
    row.due_at = as_server_time(data.due_at) if data.due_at else None
    row.reminder_at = reminder
    row.email_reminder = data.email_reminder
    if "color" in data.model_fields_set:
        row.color = data.color
    if "priority" in data.model_fields_set:
        row.priority = data.priority
    row.related_type = data.related_type
    row.related_id = data.related_id


@router.get("", response_model=list[TodoRead])
def list_todos(
    completed: bool = False,
    search: str = Query(default="", max_length=200),
    offset: int = Query(0, ge=0),
    limit: int = Query(30, ge=1, le=100),
    db: Session = Depends(get_db),
    actor: User = Depends(current_employee),
) -> list[PersonalTodo]:
    statement = select(PersonalTodo).where(
        PersonalTodo.owner_id == actor.id,
        PersonalTodo.completed_at.is_not(None) if completed else PersonalTodo.completed_at.is_(None),
    )
    if term := search.strip():
        if db.bind is not None and db.bind.dialect.name == "mssql":
            term = term.replace("[", "[[]")
        statement = statement.where(PersonalTodo.title.icontains(term, autoescape=True))
    return list(db.scalars(statement.order_by(
        PersonalTodo.completed_at.desc(),
        case((PersonalTodo.due_at.is_(None), 1), else_=0),
        PersonalTodo.due_at,
        case(
            (PersonalTodo.priority == "urgent", 0),
            (PersonalTodo.priority == "high", 1),
            (PersonalTodo.priority == "normal", 2),
            else_=3,
        ),
        PersonalTodo.id.desc(),
    ).offset(offset).limit(limit)))


@router.get("/{todo_id}", response_model=TodoRead)
def read_todo(todo_id: int, db: Session = Depends(get_db), actor: User = Depends(current_employee)) -> PersonalTodo:
    return owned_todo(db, actor, todo_id)


@router.post("", response_model=TodoRead, status_code=201)
def create_todo(data: TodoWrite, db: Session = Depends(get_db), actor: User = Depends(current_employee)) -> PersonalTodo:
    row = PersonalTodo(owner_id=actor.id)
    apply_fields(row, data)
    db.add(row)
    db.commit()
    return row


@router.put("/{todo_id}", response_model=TodoRead)
def edit_todo(todo_id: int, data: TodoEdit, db: Session = Depends(get_db), actor: User = Depends(current_employee)) -> PersonalTodo:
    row = owned_todo(db, actor, todo_id)
    check_version(row, data.version)
    apply_fields(row, data)
    db.commit()
    return row


@router.post("/{todo_id}/complete", response_model=TodoRead)
def complete_todo(todo_id: int, data: TodoAction, db: Session = Depends(get_db), actor: User = Depends(current_employee)) -> PersonalTodo:
    row = owned_todo(db, actor, todo_id)
    check_version(row, data.version)
    if row.completed_at is None:
        row.completed_at = server_now()
        row.reminder_key = uuid4().hex
    db.commit()
    return row


@router.post("/{todo_id}/reopen", response_model=TodoRead)
def reopen_todo(todo_id: int, data: TodoAction, db: Session = Depends(get_db), actor: User = Depends(current_employee)) -> PersonalTodo:
    row = owned_todo(db, actor, todo_id)
    check_version(row, data.version)
    if row.completed_at is not None:
        row.completed_at = None
        # A future reminder resumes. An elapsed reminder needs a new time.
        if row.reminder_at and as_server_time(row.reminder_at) <= server_now():
            row.reminder_at = None
            row.reminder_queued_at = None
            row.email_reminder = False
    db.commit()
    return row


@router.post("/{todo_id}/snooze", response_model=TodoRead)
def snooze_todo(todo_id: int, data: TodoSnooze, db: Session = Depends(get_db), actor: User = Depends(current_employee)) -> PersonalTodo:
    row = owned_todo(db, actor, todo_id)
    check_version(row, data.version)
    if row.completed_at is not None:
        raise ConflictError("TODO_COMPLETED", "Reopen the to-do before snoozing it.")
    row.reminder_at = as_server_time(server_now().astimezone(UTC) + timedelta(minutes=data.minutes))
    row.reminder_key = uuid4().hex
    row.reminder_queued_at = None
    db.commit()
    return row
