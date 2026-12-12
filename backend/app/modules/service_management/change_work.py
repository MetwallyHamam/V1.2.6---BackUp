"""Work timer policy for governed and guided Change Requests."""

from datetime import datetime

from sqlalchemy.orm import Session

from app.modules.iam.models import User
from app.modules.service_management.models import ChangeRequestDetail
from app.modules.tickets.models import Ticket
from app.modules.tickets.work_sessions import (
    lock_ticket_work,
    start_ticket_work,
    submit_ticket_work,
)


def change_stage_category(status: str, request_kind: str) -> str | None:
    if status in {"CREATED", "UNDER_ASSESSMENT", "VALIDATION"}:
        return "INVESTIGATION"
    if status == "IMPLEMENTING":
        return "CUSTOMIZATION" if request_kind == "UPDATE_EXISTING_FEATURE" else "IMPLEMENTATION"
    if status == "WAITING_FOR_DEPLOYMENT":
        return "IMPLEMENTATION"
    return None


def can_track_change_stage(ticket: Ticket, detail: ChangeRequestDetail, actor: User) -> bool:
    assessor = detail.change_status in {"CREATED", "UNDER_ASSESSMENT"} and detail.assessment_owner_user_id == actor.id
    return (
        actor.user_type == "EMPLOYEE"
        and (ticket.assigned_user_id == actor.id or assessor)
        and change_stage_category(detail.change_status, detail.request_kind) is not None
    )


def transition_change_work(
    db: Session, ticket: Ticket, detail: ChangeRequestDetail, previous: str, actor: User, now: datetime,
) -> None:
    if previous == detail.change_status:
        return
    lock_ticket_work(db, ticket.id)
    category = change_stage_category(previous, detail.request_kind)
    if category is not None:
        submit_ticket_work(
            db, ticket.id, actor.id, now, work_category=category,
            stage=previous.replace("_", " ").lower(),
        )
    # Guided deployment waits explicitly for the engineer to begin work.
    if detail.change_status in {"UNDER_ASSESSMENT", "IMPLEMENTING", "VALIDATION"} and can_track_change_stage(
        ticket, detail, actor,
    ):
        start_ticket_work(db, ticket.id, actor.id, now)
