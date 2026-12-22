"""Grant the existing ticket client-change permission to Call Center."""

import sqlalchemy as sa

from alembic import op

revision = "0325_call_center_ticket_client"
down_revision = "0324_shift_type_icons"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.get_bind().execute(sa.text(
        "INSERT INTO profile_permissions (profile_id,permission_id,scope_type) "
        "SELECT p.id, q.id, 'NONE' FROM profiles p "
        "CROSS JOIN permissions q "
        "WHERE p.code='CALL_CENTER' AND p.is_system=1 "
        "AND q.code='ticket.change.client' "
        "AND NOT EXISTS (SELECT 1 FROM profile_permissions grant_row "
        "WHERE grant_row.profile_id=p.id AND grant_row.permission_id=q.id)"
    ))


def downgrade() -> None:
    # Keep grants that may also have been assigned separately by an administrator.
    pass
