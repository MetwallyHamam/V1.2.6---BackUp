"""Add a separate permission for editing ticket resolutions."""

import sqlalchemy as sa

from alembic import op

revision = "0329_edit_ticket_resolution"
down_revision = "0328_root_cause_default"
branch_labels = None
depends_on = None

PERMISSION = "ticket.resolution.edit"


def upgrade() -> None:
    connection = op.get_bind()
    metadata = sa.MetaData()
    permissions = sa.Table("permissions", metadata, autoload_with=connection)
    profiles = sa.Table("profiles", metadata, autoload_with=connection)
    grants = sa.Table("profile_permissions", metadata, autoload_with=connection)

    permission_id = connection.scalar(sa.select(permissions.c.id).where(permissions.c.code == PERMISSION))
    if permission_id is not None:
        connection.execute(
            permissions.update().where(permissions.c.id == permission_id).values(is_active=True)
        )
        return

    connection.execute(permissions.insert().values(
        code=PERMISSION, module="ticket", description="Edit resolution details for assigned tickets.", is_high_risk=False, is_active=True,
    ))
    permission_id = connection.scalar(sa.select(permissions.c.id).where(permissions.c.code == PERMISSION))
    connection.execute(grants.insert().from_select(
        ["profile_id", "permission_id", "scope_type"],
        sa.select(profiles.c.id, sa.literal(permission_id), sa.literal("NONE")).where(
            profiles.c.code == "ADMINISTRATOR",
        ),
    ))


def downgrade() -> None:
    # Keep configured grants and overrides available for a later upgrade.
    permissions = sa.table("permissions", sa.column("code"), sa.column("is_active", sa.Boolean()))
    op.execute(permissions.update().where(permissions.c.code == PERMISSION).values(is_active=False))
