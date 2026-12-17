from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import current_employee
from app.core.clock import server_now
from app.core.exceptions import ConflictError, NotFoundError
from app.db.session import get_db
from app.modules.iam.models import User
from app.modules.personal_notes.models import PersonalNote
from app.modules.personal_notes.schemas import NoteCreate, NoteEdit, NoteRead, NoteState, NoteWrite

router = APIRouter(prefix="/personal-notes", tags=["personal notes"])


def owned_note(db: Session, actor: User, note_id: int) -> PersonalNote:
    row = db.scalar(select(PersonalNote).where(
        PersonalNote.id == note_id, PersonalNote.owner_id == actor.id,
    ))
    if row is None:
        raise NotFoundError("Note not found.")
    return row


def require_version(row: PersonalNote, version: int) -> None:
    if row.version != version:
        raise ConflictError("NOTE_CHANGED", "This note changed in another session. Reload it before saving.")


def apply_fields(row: PersonalNote, data: NoteWrite) -> None:
    row.title = data.title.strip()
    row.body = data.body
    if "color" in data.model_fields_set:
        row.color = data.color
    if "priority" in data.model_fields_set:
        row.priority = data.priority
    row.related_type = data.related_type
    row.related_id = data.related_id


@router.get("", response_model=list[NoteRead])
def list_notes(
    archived: bool = False,
    search: str = Query(default="", max_length=200),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    actor: User = Depends(current_employee),
) -> list[PersonalNote]:
    statement = select(PersonalNote).where(
        PersonalNote.owner_id == actor.id,
        PersonalNote.archived_at.is_not(None) if archived else PersonalNote.archived_at.is_(None),
    )
    if term := search.strip():
        if db.bind is not None and db.bind.dialect.name == "mssql":
            term = term.replace("[", "[[]")
        statement = statement.where(or_(
            PersonalNote.title.icontains(term, autoescape=True),
            PersonalNote.body.icontains(term, autoescape=True),
        ))
    return list(db.scalars(statement.order_by(
        PersonalNote.pinned.desc(), PersonalNote.updated_at.desc(), PersonalNote.id.desc(),
    ).offset(offset).limit(limit)))


@router.get("/{note_id}", response_model=NoteRead)
def read_note(note_id: int, db: Session = Depends(get_db), actor: User = Depends(current_employee)) -> PersonalNote:
    return owned_note(db, actor, note_id)


@router.post("", response_model=NoteRead, status_code=201)
def create_note(data: NoteCreate, db: Session = Depends(get_db), actor: User = Depends(current_employee)) -> PersonalNote:
    row = PersonalNote(owner_id=actor.id)
    if data.request_key is not None:
        row.request_key = str(data.request_key)
        existing = select(PersonalNote).where(
            PersonalNote.owner_id == actor.id, PersonalNote.request_key == row.request_key,
        )
        if saved := db.scalar(existing):
            return saved
    else:
        existing = None
    apply_fields(row, data)
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if existing is not None and (saved := db.scalar(existing)) is not None:
            return saved
        raise
    return row


@router.put("/{note_id}", response_model=NoteRead)
def edit_note(
    note_id: int, data: NoteEdit, db: Session = Depends(get_db), actor: User = Depends(current_employee),
) -> PersonalNote:
    row = owned_note(db, actor, note_id)
    require_version(row, data.version)
    if row.archived_at is not None:
        raise ConflictError("NOTE_ARCHIVED", "Restore this note before editing it.")
    apply_fields(row, data)
    db.commit()
    return row


@router.post("/{note_id}/state", response_model=NoteRead)
def change_note_state(
    note_id: int, data: NoteState, db: Session = Depends(get_db), actor: User = Depends(current_employee),
) -> PersonalNote:
    row = owned_note(db, actor, note_id)
    require_version(row, data.version)
    if data.action == "archive":
        if row.archived_at is None:
            row.archived_at = server_now()
    elif data.action == "restore":
        row.archived_at = None
    elif row.archived_at is not None:
        raise ConflictError("NOTE_ARCHIVED", "Restore this note before pinning it.")
    else:
        row.pinned = data.action == "pin"
    db.commit()
    return row
