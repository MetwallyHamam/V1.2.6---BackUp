from sqlalchemy import select

from app.modules.tickets.models import TicketFlagAssignment

INQUIRY_FLAG_CODE = "INQUIRY_SLA_EXEMPT"
INQUIRY_INTERVAL = "INQUIRY_EXEMPT"
INQUIRY_CLOCK_STATE = "INQUIRY_PAUSED"
INQUIRY_FLAG_DEFAULTS = {
    "name": "Inquiry",
    "description": "Suspends SLA tracking and excludes the ticket from SLA performance while active.",
    "color": "#1565C0",
    "pauses_sla": True,
    "is_active": True,
    "sort_order": 5,
}


def inquiry_sla_exempt(ticket_id):
    return (
        select(TicketFlagAssignment.id)
        .where(
            TicketFlagAssignment.ticket_id == ticket_id,
            TicketFlagAssignment.flag_code_snapshot == INQUIRY_FLAG_CODE,
            TicketFlagAssignment.removed_at.is_(None),
        )
        .correlate_except(TicketFlagAssignment)
        .exists()
    )
