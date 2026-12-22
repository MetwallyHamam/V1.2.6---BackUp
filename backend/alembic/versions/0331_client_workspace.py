"""Add client work plans and revocable client overview links."""

from alembic import op
import sqlalchemy as sa

revision = "0331_client_workspace"
down_revision = "0330_auto_approve_worklogs"
branch_labels = None
depends_on = None


def upgrade() -> None:
    identifier = sa.BigInteger().with_variant(sa.Integer(), "sqlite")
    op.create_table(
        "client_work_plan_items",
        sa.Column("id", identifier, primary_key=True, autoincrement=True),
        sa.Column("client_id", identifier, sa.ForeignKey("clients.id"), nullable=False),
        sa.Column("title", sa.Unicode(250), nullable=False),
        sa.Column("section", sa.Unicode(120), nullable=False),
        sa.Column("details", sa.UnicodeText(), nullable=False),
        sa.Column("next_step", sa.Unicode(500), nullable=False),
        sa.Column("owner", sa.Unicode(150), nullable=False),
        sa.Column("status", sa.String(30), nullable=False),
        sa.Column("target_date", sa.Date()),
        sa.Column("published", sa.Boolean(), nullable=False),
        sa.Column("agenda", sa.Boolean(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("linked_ticket_id", identifier, sa.ForeignKey("tickets.id", ondelete="SET NULL")),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("archived_at", sa.DateTime(timezone=True)),
    )
    op.create_index("ix_client_work_plan_client", "client_work_plan_items", ["client_id", "archived_at", "position"])
    op.create_table(
        "client_meeting_agenda_items",
        sa.Column("meeting_id", identifier, sa.ForeignKey("internal_operations.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("item_id", identifier, sa.ForeignKey("client_work_plan_items.id"), primary_key=True),
    )
    op.create_table(
        "client_overview_shares",
        sa.Column("id", identifier, primary_key=True, autoincrement=True),
        sa.Column("client_id", identifier, sa.ForeignKey("clients.id"), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False, unique=True),
        sa.Column("label", sa.Unicode(150), nullable=False),
        sa.Column("period", sa.String(15), nullable=False),
        sa.Column("date_from", sa.Date()),
        sa.Column("date_to", sa.Date()),
        sa.Column("ticket_ids_json", sa.Text(), nullable=False),
        sa.Column("snapshot_json", sa.UnicodeText()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True)),
    )
    op.create_index("ix_client_overview_shares_client", "client_overview_shares", ["client_id", "created_at"])


def downgrade() -> None:
    op.drop_table("client_overview_shares")
    op.drop_table("client_meeting_agenda_items")
    op.drop_table("client_work_plan_items")
