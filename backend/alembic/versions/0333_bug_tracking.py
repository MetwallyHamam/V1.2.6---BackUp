"""Add bug tracking and ticket links."""

import sqlalchemy as sa

from alembic import op

revision = "0333_bug_tracking"
down_revision = "0332_shift_schedule_adjustment"
branch_labels = None
depends_on = None

Id = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade():
    op.create_table(
        "bugs",
        sa.Column("id", Id, primary_key=True, autoincrement=True),
        sa.Column("client_id", Id, sa.ForeignKey("clients.id")),
        sa.Column("branch_id", Id, sa.ForeignKey("branches.id")),
        sa.Column("product_id", Id, sa.ForeignKey("products.id")),
        sa.Column("product_module_id", Id, sa.ForeignKey("product_modules.id")),
        sa.Column("change_request_id", Id, sa.ForeignKey("tickets.id", ondelete="SET NULL")),
        sa.Column("reporter_id", Id, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("assignee_id", Id, sa.ForeignKey("users.id")),
        sa.Column("title", sa.Unicode(250), nullable=False),
        sa.Column("observed", sa.UnicodeText(), nullable=False),
        sa.Column("expected", sa.UnicodeText(), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("priority", sa.String(2), nullable=False),
        sa.Column("blocks_release", sa.Boolean(), nullable=False),
        sa.Column("public_summary", sa.Unicode(500)),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_bugs_client_status", "bugs", ["client_id", "status"])
    op.create_table(
        "bug_tickets",
        sa.Column(
            "ticket_id",
            Id,
            sa.ForeignKey("tickets.id", ondelete="CASCADE"),
            primary_key=True,
            autoincrement=False,
        ),
        sa.Column("bug_id", Id, sa.ForeignKey("bugs.id"), nullable=False),
    )
    op.create_index("ix_bug_tickets_bug_id", "bug_tickets", ["bug_id"])
    op.create_table(
        "bug_events",
        sa.Column("id", Id, primary_key=True, autoincrement=True),
        sa.Column("bug_id", Id, sa.ForeignKey("bugs.id"), nullable=False),
        sa.Column("actor_id", Id, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("note", sa.UnicodeText()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_bug_events_bug_id", "bug_events", ["bug_id"])


def downgrade():
    op.drop_table("bug_events")
    op.drop_table("bug_tickets")
    op.drop_table("bugs")
