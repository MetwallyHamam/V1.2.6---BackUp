"""Approve untouched worklogs created from ticket timers."""

import sqlalchemy as sa
from alembic import op

from app.core.clock import server_now

revision = "0330_auto_approve_worklogs"
down_revision = "0329_edit_ticket_resolution"
branch_labels = None
depends_on = None


def upgrade() -> None:
    connection = op.get_bind()
    metadata = sa.MetaData()
    worklogs = sa.Table("ticket_worklogs", metadata, autoload_with=connection)
    audit = sa.Table("audit_logs", metadata, autoload_with=connection)
    eligible = sa.and_(
        worklogs.c.is_automatic == sa.true(),
        worklogs.c.status == "SUBMITTED",
        worklogs.c.version == 1,
        worklogs.c.approved_at.is_(None),
    )
    now = server_now()
    approved_ids = connection.execute(worklogs.update().where(eligible).values(
        status="APPROVED",
        approved_at=now,
        updated_at=now,
        version=worklogs.c.version + 1,
    ).returning(worklogs.c.id)).scalars().all()
    for start in range(0, len(approved_ids), 500):
        connection.execute(audit.insert(), [
            {
                "entity_type": "TicketWorklog",
                "entity_id": str(worklog_id),
                "action": "ticket.worklog.auto_approved",
                "reason": "Approved previously submitted ticket-timer worklog.",
                "created_at": now,
            }
            for worklog_id in approved_ids[start : start + 500]
        ])


def downgrade() -> None:
    # Keep completed approval decisions and their audit history.
    pass
