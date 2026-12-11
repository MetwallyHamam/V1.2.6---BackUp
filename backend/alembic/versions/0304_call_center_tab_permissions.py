"""Register independently managed Call Center Assistant tabs."""

import sqlalchemy as sa
from alembic import op

revision = "0304_call_center_tab_permissions"
down_revision = "0303_call_center_assistant"
branch_labels = None
depends_on = None

TABS = (
    ("pre_ticket_queue", "Show the Pre-ticket Queue tab in Call Center Assistant.", "ticket.pre_ticket.queue.view"),
    ("created_tickets", "Show Tickets I Created in Call Center Assistant.", "ticket.view.own"),
    ("own_pre_tickets", "Show My Pre-tickets in Call Center Assistant.", "ticket.pre_ticket.view.own"),
    ("create_pre_ticket", "Show New Pre-ticket in Call Center Assistant.", "ticket.pre_ticket.create"),
)


def upgrade() -> None:
    connection = op.get_bind()
    for tab, description, action in TABS:
        code = f"support_assistant.call_center.{tab}.view"
        connection.execute(sa.text(
            "INSERT INTO permissions (code,module,description,is_high_risk,is_active) "
            "SELECT :code,'support_assistant',:description,0,1 "
            "WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE code=:code)"
        ), {"code": code, "description": description})
        connection.execute(sa.text(
            "INSERT INTO profile_permissions (profile_id,permission_id,scope_type) "
            "SELECT p.id,target.id,'NONE' FROM profiles p CROSS JOIN permissions target "
            "WHERE p.code='CALL_CENTER' AND target.code=:code AND EXISTS ("
            "SELECT 1 FROM profile_permissions g JOIN permissions source ON source.id=g.permission_id "
            "WHERE g.profile_id=p.id AND source.code=:action AND source.is_active=1) "
            "AND NOT EXISTS (SELECT 1 FROM profile_permissions g "
            "WHERE g.profile_id=p.id AND g.permission_id=target.id)"
        ), {"code": code, "action": action})


def downgrade() -> None:
    # Preserve operator-managed grants when reverting application code.
    pass
