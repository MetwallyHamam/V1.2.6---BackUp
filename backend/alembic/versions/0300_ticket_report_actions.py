"""Separate ticket report publishing and external sharing from export."""

import sqlalchemy as sa

from alembic import op

revision = "0300_ticket_report_actions"
down_revision = "0299_internal_projects"
branch_labels = None
depends_on = None

REPORT_ACTIONS = {
    "ticket_report.publish": "Publish a ticket report version.",
    "ticket_report.share.manage": "Create, view, and revoke external ticket report links.",
}


def upgrade() -> None:
    connection = op.get_bind()
    metadata = sa.MetaData()
    permissions = sa.Table("permissions", metadata, autoload_with=connection)
    grants = sa.Table("profile_permissions", metadata, autoload_with=connection)
    overrides = sa.Table("user_permission_overrides", metadata, autoload_with=connection)
    export_id = connection.scalar(
        sa.select(permissions.c.id).where(permissions.c.code == "report.export")
    )
    for code, description in REPORT_ACTIONS.items():
        permission_id = connection.scalar(
            sa.select(permissions.c.id).where(permissions.c.code == code)
        )
        if permission_id is not None:
            connection.execute(
                permissions.update().where(permissions.c.id == permission_id).values(is_active=True)
            )
            continue
        connection.execute(permissions.insert().values(
            code=code, module="ticket_report", description=description,
            is_high_risk=True, is_active=True,
        ))
        permission_id = connection.scalar(
            sa.select(permissions.c.id).where(permissions.c.code == code)
        )
        if export_id is None:
            continue
        connection.execute(grants.insert().from_select(
            ["profile_id", "permission_id", "scope_type"],
            sa.select(grants.c.profile_id, sa.literal(permission_id), grants.c.scope_type)
            .where(grants.c.permission_id == export_id),
        ))
        # The original report.export guard remains enforced, so its DENY
        # overrides continue to block these actions. Preserve ALLOW windows.
        copied = [
            "user_id", "effect", "scope_type", "scope_reference_id",
            "valid_from", "valid_to", "reason", "approved_by_user_id", "created_by_user_id",
        ]
        connection.execute(overrides.insert().from_select(
            ["permission_id", *copied],
            sa.select(sa.literal(permission_id), *(overrides.c[name] for name in copied))
            .where(overrides.c.permission_id == export_id, overrides.c.effect == "ALLOW"),
        ))


def downgrade() -> None:
    # Keep references, administrator changes, and grant history for re-upgrade.
    permissions = sa.table(
        "permissions", sa.column("code", sa.String), sa.column("is_active", sa.Boolean)
    )
    op.execute(
        permissions.update().where(permissions.c.code.in_(REPORT_ACTIONS)).values(is_active=False)
    )
