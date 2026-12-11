import json
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import as_server_time, server_now
from app.core.exceptions import ConflictError
from app.modules.contracts.models import SlaPolicy, TicketSlaClock, TicketSlaInterval
from app.modules.contracts.service import calculate_due_at, calculate_working_minutes
from app.modules.iam.models import AuditLog
from app.modules.tickets.inquiry import INQUIRY_CLOCK_STATE, inquiry_sla_exempt
from app.modules.tickets.models import Ticket, TicketFlag, TicketFlagAssignment

DEVELOPMENT_FLAG_CODE = "DEPARTMENT_HELP_DEVELOPMENT"
DEVELOPMENT_FLAG_DEFAULTS = {
    "name": "Development",
    "description": "Applied automatically to departmental help requests and their main ticket.",
    "color": "#6A1B9A",
    "pauses_sla": True,
    "is_active": True,
    "sort_order": 6,
}


def locked_ticket(db: Session, ticket_id: int) -> Ticket | None:
    return db.scalar(
        select(Ticket).where(Ticket.id == ticket_id)
        .with_hint(Ticket, "WITH (UPDLOCK, HOLDLOCK)", dialect_name="mssql")
        .with_for_update()
    )


def open_help_requests(db: Session, ticket_id: int) -> bool:
    return db.scalar(select(Ticket.id).where(
        Ticket.escalation_parent_ticket_id == ticket_id,
        Ticket.routing_status.in_(["NEW", "IN_PROGRESS"]),
        Ticket.returned_at.is_(None),
    ).limit(1)) is not None


def development_assignment(db: Session, ticket_id: int) -> TicketFlagAssignment | None:
    return db.scalar(select(TicketFlagAssignment).where(
        TicketFlagAssignment.ticket_id == ticket_id,
        TicketFlagAssignment.flag_code_snapshot == DEVELOPMENT_FLAG_CODE,
        TicketFlagAssignment.removed_at.is_(None),
    ))


def pause_for_development(db: Session, row: TicketFlagAssignment, actor_id: int) -> bool:
    if row.pauses_sla_snapshot:
        return True
    clock = db.scalar(select(TicketSlaClock).where(
        TicketSlaClock.ticket_id == row.ticket_id,
        TicketSlaClock.clock_type == "RESOLUTION",
    ).with_hint(TicketSlaClock, "WITH (UPDLOCK, HOLDLOCK)", dialect_name="mssql").with_for_update())
    if clock is None or clock.state != "RUNNING" or clock.completed_at is not None:
        return False
    interval = TicketSlaInterval(
        ticket_id=row.ticket_id, interval_type="FLAG_PAUSE", responsible_party="AUTHORIZED_EXCLUSION",
        comment=row.apply_reason, started_at=server_now(), created_by_user_id=actor_id,
    )
    db.add(interval)
    db.flush()
    row.interval_id = interval.id
    row.pauses_sla_snapshot = True
    clock.state = "PAUSED"
    return True


def keep_resolution_flag_pause(db: Session, clock: TicketSlaClock) -> None:
    existing_pause = db.scalar(select(TicketSlaInterval.id).where(
        TicketSlaInterval.ticket_id == clock.ticket_id,
        TicketSlaInterval.interval_type == "FLAG_PAUSE",
        TicketSlaInterval.ended_at.is_(None),
    ).limit(1))
    if existing_pause is not None:
        clock.state = "PAUSED"
    elif clock.state == "RUNNING":
        development = development_assignment(db, clock.ticket_id)
        if development:
            pause_for_development(db, development, development.applied_by_user_id)


def apply_development(db: Session, ticket: Ticket, actor_id: int, reason: str) -> None:
    row = development_assignment(db, ticket.id)
    if row is None:
        flag = db.scalar(select(TicketFlag).where(TicketFlag.code == DEVELOPMENT_FLAG_CODE))
        if flag is None:
            raise ConflictError("DEVELOPMENT_FLAG_MISSING", "The automatic Development flag is unavailable.")
        row = TicketFlagAssignment(
            ticket_id=ticket.id, flag_id=flag.id, flag_code_snapshot=flag.code, flag_name_snapshot=flag.name,
            flag_color_snapshot=flag.color, pauses_sla_snapshot=False, apply_reason=reason, applied_by_user_id=actor_id,
        )
        db.add(row)
        db.flush()
        db.add(AuditLog(
            actor_user_id=actor_id, entity_type="TicketFlagAssignment", entity_id=str(row.id),
            action="ticket.flag.applied", reason=reason,
            new_values_json=json.dumps({"ticket_id": ticket.id, "flag": flag.code}),
        ))
    pause_for_development(db, row, actor_id)


def close_resolution_pause(db: Session, row: TicketFlagAssignment, now: datetime) -> bool:
    interval = db.get(TicketSlaInterval, row.interval_id) if row.interval_id else None
    if not interval or interval.ended_at is not None:
        raise ConflictError("SLA_PAUSE_INTERVAL_INVALID", "The SLA pause cannot be resumed safely.")
    clock = db.scalar(select(TicketSlaClock).where(
        TicketSlaClock.ticket_id == row.ticket_id, TicketSlaClock.clock_type == "RESOLUTION",
    ))
    if clock is None:
        raise ConflictError("SLA_PAUSE_INTERVAL_INVALID", "The paused SLA clock cannot be resumed safely.")
    if clock.state == "NOT_APPLICABLE":
        interval.ended_at = now
        return False
    if clock.state != "PAUSED":
        raise ConflictError("SLA_PAUSE_INTERVAL_INVALID", "The paused SLA clock cannot be resumed safely.")
    policy = db.get(SlaPolicy, clock.policy_id)
    calendar_id = clock.calendar_id or (policy.calendar_id if policy else None)
    if calendar_id is None:
        raise ConflictError("SLA_PAUSE_INTERVAL_INVALID", "The paused SLA clock has no working calendar.")
    interval.ended_at = now
    start = max(as_server_time(interval.started_at), as_server_time(clock.started_at))
    minutes = calculate_working_minutes(db, calendar_id, start, now)
    if minutes:
        clock.due_at = calculate_due_at(db, calendar_id, as_server_time(clock.due_at), minutes)
    inquiry = db.scalar(select(Ticket.id).where(
        Ticket.id == row.ticket_id, inquiry_sla_exempt(Ticket.id),
    ))
    clock.state = INQUIRY_CLOCK_STATE if inquiry else "RUNNING"
    return not inquiry


def remove_development(db: Session, ticket: Ticket, actor_id: int) -> None:
    row = development_assignment(db, ticket.id)
    if row is None or open_help_requests(db, ticket.id):
        return
    now = server_now()
    resumed = row.pauses_sla_snapshot and close_resolution_pause(db, row, now)
    reason = "Departmental help returned"
    row.removed_at = now
    row.removed_by_user_id = actor_id
    row.removal_reason = reason
    terminal_at = ticket.resolved_at or ticket.closed_at or ticket.cancelled_at
    if resumed and terminal_at:
        from app.modules.tickets.service import complete_sla_clocks

        complete_sla_clocks(db, ticket, {"RESOLUTION"}, as_server_time(terminal_at))
    db.add(AuditLog(
        actor_user_id=actor_id, entity_type="TicketFlagAssignment", entity_id=str(row.id),
        action="ticket.flag.removed", reason=reason,
        new_values_json=json.dumps({"ticket_id": ticket.id, "resumed_sla": resumed}),
    ))
