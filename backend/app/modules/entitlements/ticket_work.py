"""Contract approval decisions that prevent operational ticket work."""

from sqlalchemy import and_, func, or_, select
from sqlalchemy.orm import Session
from sqlalchemy.sql.elements import ColumnElement

from app.core.exceptions import ConflictError
from app.modules.entitlements.models import EntitlementApproval
from app.modules.tickets.models import Ticket

REJECTED_ENTITLEMENT = "APPROVAL_REJECTED"


def rejected_ticket_predicate() -> ColumnElement[bool]:
    latest_decision = (
        select(EntitlementApproval.status)
        .where(
            EntitlementApproval.ticket_id == Ticket.id,
            EntitlementApproval.requested_action == "REQUIRE_APPROVAL",
        )
        .order_by(EntitlementApproval.id.desc())
        .limit(1)
        .correlate(Ticket)
        .scalar_subquery()
    )
    entitlement = func.coalesce(Ticket.entitlement_status, "")
    return or_(
        entitlement == REJECTED_ENTITLEMENT,
        and_(entitlement == "EXCLUDED", func.coalesce(latest_decision, "").in_(["REJECTED", "CANCELLED"])),
    )


def ticket_approval_rejected(db: Session, ticket: Ticket) -> bool:
    if ticket.entitlement_status == REJECTED_ENTITLEMENT:
        return True
    if ticket.entitlement_status != "EXCLUDED":
        return False
    return db.scalar(select(Ticket.id).where(Ticket.id == ticket.id, rejected_ticket_predicate())) is not None


def ensure_ticket_not_rejected(db: Session, ticket: Ticket) -> None:
    if ticket_approval_rejected(db, ticket):
        raise ConflictError("TICKET_ENTITLEMENT_REJECTED", "Contract approval was rejected. This ticket cannot be worked on.")
