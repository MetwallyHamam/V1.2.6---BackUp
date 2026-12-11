"""Preserve visit scheduler access when assignment is enforced separately."""

import sqlalchemy as sa

from alembic import op

revision = "0301_visit_assignment_grants"
down_revision = "0300_ticket_report_actions"
branch_labels = None
depends_on = None


def upgrade() -> None:
    connection = op.get_bind()
    metadata = sa.MetaData()
    permissions = sa.Table("permissions", metadata, autoload_with=connection)
    grants = sa.Table("profile_permissions", metadata, autoload_with=connection)
    overrides = sa.Table("user_permission_overrides", metadata, autoload_with=connection)
    schedule_id = connection.scalar(
        sa.select(permissions.c.id).where(permissions.c.code == "visit.schedule")
    )
    assign_id = connection.scalar(
        sa.select(permissions.c.id).where(permissions.c.code == "visit.assign")
    )
    if schedule_id is None:
        # An empty database receives the permissions from the master-data seed.
        return
    if assign_id is None:
        connection.execute(permissions.insert().values(
            code="visit.assign", module="visit",
            description="Assign or change engineers on a visit.",
            is_high_risk=False, is_active=True,
        ))
        assign_id = connection.scalar(
            sa.select(permissions.c.id).where(permissions.c.code == "visit.assign")
        )
    existing = grants.alias("existing")
    connection.execute(grants.insert().from_select(
        ["profile_id", "permission_id", "scope_type"],
        sa.select(grants.c.profile_id, sa.literal(assign_id), grants.c.scope_type)
        .where(grants.c.permission_id == schedule_id)
        .where(~sa.exists(sa.select(1).where(
            existing.c.profile_id == grants.c.profile_id,
            existing.c.permission_id == assign_id,
        ))),
    ))
    copied = [
        "user_id", "effect", "scope_type", "scope_reference_id",
        "valid_from", "valid_to", "reason", "approved_by_user_id", "created_by_user_id",
    ]
    existing_override = overrides.alias("existing_override")
    connection.execute(overrides.insert().from_select(
        ["permission_id", *copied],
        sa.select(sa.literal(assign_id), *(overrides.c[name] for name in copied))
        .where(overrides.c.permission_id == schedule_id, overrides.c.effect == "ALLOW")
        .where(~sa.exists(sa.select(1).where(
            existing_override.c.permission_id == assign_id,
            existing_override.c.user_id == overrides.c.user_id,
            existing_override.c.effect == "ALLOW",
            existing_override.c.valid_from == overrides.c.valid_from,
            existing_override.c.valid_to.is_not_distinct_from(overrides.c.valid_to),
        ))),
    ))


def downgrade() -> None:
    # Keep both historical and migrated grants. The previous API does not
    # enforce visit.assign, and removing grants here would destroy intent.
    pass
