"""Grant the Call Center system profile scoped branch creation."""

import sqlalchemy as sa

from alembic import op

revision = "0326_call_center_branch_create"
down_revision = "0325_call_center_ticket_client"
branch_labels = None
depends_on = None


def upgrade() -> None:
    connection = op.get_bind()
    connection.execute(sa.text(
        "INSERT INTO permissions (code, module, description, is_high_risk, is_active) "
        "SELECT 'client.branch.create', 'client', 'Create branches for clients in scope', 0, 1 "
        "WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE code='client.branch.create')"
    ))
    connection.execute(sa.text(
        "INSERT INTO profile_permissions (profile_id,permission_id,scope_type) "
        "SELECT p.id, q.id, 'NONE' FROM profiles p CROSS JOIN permissions q "
        "WHERE p.code='CALL_CENTER' AND p.is_system=1 AND q.code='client.branch.create' "
        "AND NOT EXISTS (SELECT 1 FROM profile_permissions grants "
        "WHERE grants.profile_id=p.id AND grants.permission_id=q.id)"
    ))


def downgrade() -> None:
    # Preserve any permission assignments edited separately by an administrator.
    pass
