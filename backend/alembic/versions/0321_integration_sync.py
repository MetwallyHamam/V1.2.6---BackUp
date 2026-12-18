"""Add scoped configurable integration connectors and durable external IDs."""

import sqlalchemy as sa

from alembic import op

revision = "0321_integration_sync"
down_revision = "0320_personal_card_style"
branch_labels = None
depends_on = None

Id = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade() -> None:
    op.create_table(
        "integration_sync_connectors",
        sa.Column("id", Id, primary_key=True, autoincrement=True),
        sa.Column("name", sa.String(150), nullable=False),
        sa.Column("key_prefix", sa.String(24), nullable=False),
        sa.Column("key_hash", sa.String(64), nullable=False),
        sa.Column("actor_user_id", Id, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("client_id", Id, sa.ForeignKey("clients.id")),
        sa.Column("operations_json", sa.Text(), nullable=False),
        sa.Column("mappings_json", sa.Text(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("last_used_at", sa.DateTime(timezone=True)),
        sa.UniqueConstraint("name", name="uq_sync_connector_name"),
        sa.UniqueConstraint("key_prefix", name="uq_sync_connector_key_prefix"),
    )
    op.create_table(
        "integration_sync_links",
        sa.Column("id", Id, primary_key=True, autoincrement=True),
        sa.Column("connector_id", Id, sa.ForeignKey("integration_sync_connectors.id"), nullable=False),
        sa.Column("entity", sa.String(12), nullable=False),
        sa.Column("external_id", sa.String(150), nullable=False),
        sa.Column("record_id", Id, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("connector_id", "entity", "external_id", name="uq_sync_external_record"),
        sa.UniqueConstraint("connector_id", "entity", "record_id", name="uq_sync_internal_record"),
    )
    op.create_table(
        "integration_sync_events",
        sa.Column("id", Id, primary_key=True, autoincrement=True),
        sa.Column("connector_id", Id, sa.ForeignKey("integration_sync_connectors.id"), nullable=False),
        sa.Column("event_id", sa.String(150), nullable=False),
        sa.Column("operation", sa.String(30), nullable=False),
        sa.Column("fingerprint", sa.String(64), nullable=False),
        sa.Column("result_json", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("connector_id", "event_id", name="uq_sync_event"),
    )
    op.create_index("ix_sync_event_history", "integration_sync_events", ["connector_id", "id"])


def downgrade() -> None:
    op.drop_index("ix_sync_event_history", table_name="integration_sync_events")
    op.drop_table("integration_sync_events")
    op.drop_table("integration_sync_links")
    op.drop_table("integration_sync_connectors")
