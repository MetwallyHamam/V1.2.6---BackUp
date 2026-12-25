"""Add the review queue for portal bug reports."""

import sqlalchemy as sa

from alembic import op

revision = "0334_portal_bug_review"
down_revision = "0333_bug_tracking"
branch_labels = None
depends_on = None

Id = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade():
    op.create_table(
        "portal_bug_reports",
        sa.Column(
            "ticket_id",
            Id,
            sa.ForeignKey("tickets.id", ondelete="CASCADE"),
            primary_key=True,
            autoincrement=False,
        ),
        sa.Column("expected", sa.UnicodeText(), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        sa.Column("review_note", sa.UnicodeText()),
        sa.Column("reviewer_id", Id, sa.ForeignKey("users.id")),
        sa.Column("reviewed_at", sa.DateTime(timezone=True)),
    )
    op.create_index("ix_portal_bug_reports_status", "portal_bug_reports", ["status", "ticket_id"])


def downgrade():
    op.drop_table("portal_bug_reports")
