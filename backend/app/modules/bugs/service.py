from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError
from app.modules.bugs.models import Bug, BugTicket
from app.modules.tickets.models import Ticket


def require_verified_blockers(db: Session, change_ticket_id: int) -> None:
    blocker = db.scalar(
        select(Bug.id)
        .where(
            Bug.change_request_id == change_ticket_id,
            Bug.blocks_release.is_(True),
            Bug.status != "CLOSED",
        )
        .order_by(Bug.id)
        .limit(1)
    )
    if blocker is not None:
        raise ConflictError(
            "CHANGE_HAS_BLOCKING_BUGS",
            "Verify and close all release-blocking bugs before proceeding.",
        )


def active_ticket_bug_link():
    return BugTicket.__table__.join(Bug, Bug.id == BugTicket.bug_id).join(
        Ticket, Ticket.id == BugTicket.ticket_id
    )


def matching_ticket_scope():
    return or_(
        and_(
            Bug.client_id == Ticket.client_id,
            or_(Bug.branch_id.is_(None), Bug.branch_id == Ticket.branch_id),
        ),
        and_(
            Bug.client_id.is_(None),
            Bug.product_id == Ticket.product_id,
            or_(Bug.product_module_id.is_(None), Bug.product_module_id == Ticket.product_module_id),
        ),
    )


def attach_bug_links(db: Session, tickets: list[Ticket]) -> list[Ticket]:
    links = (
        dict(
            db.execute(
                select(BugTicket.ticket_id, BugTicket.bug_id)
                .select_from(active_ticket_bug_link())
                .where(
                    BugTicket.ticket_id.in_([ticket.id for ticket in tickets]),
                    matching_ticket_scope(),
                )
            ).all()
        )
        if tickets
        else {}
    )
    for ticket in tickets:
        ticket.bug_id = links.get(ticket.id)
    return tickets
