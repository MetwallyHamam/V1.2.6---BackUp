import json
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import as_server_time
from app.modules.iam.models import AuditLog
from app.modules.projects.numbering import lock_number_allocation
from app.modules.tickets.models import TicketWorklog, TicketWorkSession

SESSION_LIMIT = timedelta(hours=2)
CHANGE_DEVELOPMENT_SOURCE = "CR_DEVELOPMENT"


def supports_work_timer(ticket_type_code: str, source_channel: str) -> bool:
    return source_channel == CHANGE_DEVELOPMENT_SOURCE or (
        ticket_type_code in {"INCIDENT", "SERVICE_REQUEST"} and source_channel != "SCHEDULED_SERVICE"
    )


def lock_worklog_owner(db: Session, user_id: int) -> None:
    lock_number_allocation(db, f"SupportHub.TicketWork.{user_id}")


def lock_ticket_work(db: Session, ticket_id: int) -> None:
    lock_number_allocation(db, f"SupportHub.TicketWorkState.{ticket_id}")


def running_session(db: Session, user_id: int) -> TicketWorkSession | None:
    return db.scalar(select(TicketWorkSession).where(
        TicketWorkSession.user_id == user_id, TicketWorkSession.ended_at.is_(None),
    ))


def _bounded_end(session: TicketWorkSession, now: datetime) -> datetime:
    started = as_server_time(session.started_at).astimezone(UTC)
    upper = min(now.astimezone(UTC), started + SESSION_LIMIT)
    return as_server_time(max(started, upper))


def pause_ticket_work(db: Session, ticket_id: int, now: datetime) -> None:
    lock_ticket_work(db, ticket_id)
    owners = db.scalars(select(TicketWorkSession.user_id).where(
        TicketWorkSession.ticket_id == ticket_id, TicketWorkSession.ended_at.is_(None),
    ).order_by(TicketWorkSession.user_id)).all()
    for owner in owners:
        pause_user_work(db, ticket_id, owner, now)


def pause_user_work(db: Session, ticket_id: int, user_id: int, now: datetime) -> None:
    lock_worklog_owner(db, user_id)
    current = running_session(db, user_id)
    if current is not None and current.ticket_id == ticket_id:
        current.ended_at = _bounded_end(current, now)


def start_ticket_work(db: Session, ticket_id: int, user_id: int, now: datetime) -> None:
    lock_worklog_owner(db, user_id)
    current = running_session(db, user_id)
    if current is not None:
        if current.ticket_id == ticket_id and _bounded_end(current, now) >= now:
            return
        current.ended_at = _bounded_end(current, now)
        db.flush()
    db.add(TicketWorkSession(ticket_id=ticket_id, user_id=user_id, started_at=now))


def submit_ticket_work(
    db: Session, ticket_id: int, actor_id: int, now: datetime, *,
    work_category: str | None = None, stage: str | None = None,
) -> None:
    sessions = db.scalars(select(TicketWorkSession).where(
        TicketWorkSession.ticket_id == ticket_id,
    ).order_by(TicketWorkSession.user_id, TicketWorkSession.started_at)).all()
    for owner in sorted({session.user_id for session in sessions}):
        lock_worklog_owner(db, owner)
    # A retried resolution may have already consumed the sessions while this request waited.
    sessions = db.scalars(select(TicketWorkSession).where(
        TicketWorkSession.ticket_id == ticket_id,
    ).order_by(TicketWorkSession.user_id, TicketWorkSession.started_at)
        .execution_options(populate_existing=True)).all()
    for session in sessions:
        start = as_server_time(session.started_at).astimezone(UTC)
        end = as_server_time(session.ended_at or _bounded_end(session, now)).astimezone(UTC)
        occupied = db.execute(select(TicketWorklog.started_at, TicketWorklog.ended_at).where(
            TicketWorklog.user_id == session.user_id, TicketWorklog.status != "REJECTED",
            TicketWorklog.started_at < as_server_time(end), TicketWorklog.ended_at > as_server_time(start),
        ).order_by(TicketWorklog.started_at))
        intervals = []
        cursor = start
        for existing_start, existing_end in occupied:
            next_start = min(end, as_server_time(existing_start).astimezone(UTC))
            if cursor < next_start:
                intervals.append((cursor, next_start))
            cursor = max(cursor, as_server_time(existing_end).astimezone(UTC))
        if cursor < end:
            intervals.append((cursor, end))
        for began, finished in intervals:
            minutes = int((finished - began).total_seconds() // 60)
            if minutes < 1:
                continue
            notes = "Automatically submitted from a tracked ticket work session. Review the recorded time."
            if stage:
                notes = f"Automatically submitted from tracked Change Request work: {stage}. Review the recorded time."
            if end - start >= SESSION_LIMIT:
                notes += " This session reached the two-hour limit."
            worklog = TicketWorklog(
                ticket_id=ticket_id, user_id=session.user_id,
                started_at=as_server_time(began), ended_at=as_server_time(finished),
                duration_minutes=minutes, status="SUBMITTED", is_automatic=True, work_category=work_category,
                notes=notes,
            )
            db.add(worklog)
            db.flush()
            db.add(AuditLog(
                actor_user_id=actor_id, entity_type="TicketWorklog", entity_id=str(worklog.id),
                action="ticket.worklog.auto_submitted",
                new_values_json=json.dumps({
                    "ticket_id": ticket_id, "user_id": session.user_id,
                    "started_at": worklog.started_at.isoformat(), "ended_at": worklog.ended_at.isoformat(),
                    "duration_minutes": minutes, "session_id": session.id,
                }),
            ))
        db.delete(session)
