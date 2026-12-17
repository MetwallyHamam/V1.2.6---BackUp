"""Store employee-owned to-dos and reminder state."""

import sqlalchemy as sa

from alembic import op

revision = "0318_personal_todos"
down_revision = "0317_checklist_execution_draft"
branch_labels = None
depends_on = None

ID = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade() -> None:
    op.create_table(
        "personal_todos",
        sa.Column("id", ID, primary_key=True, autoincrement=True),
        sa.Column("owner_id", ID, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.Unicode(200), nullable=False),
        sa.Column("due_at", sa.DateTime(timezone=True)),
        sa.Column("reminder_at", sa.DateTime(timezone=True)),
        sa.Column("email_reminder", sa.Boolean(), nullable=False),
        sa.Column("related_type", sa.String(10)),
        sa.Column("related_id", ID),
        sa.Column("completed_at", sa.DateTime(timezone=True)),
        sa.Column("reminder_key", sa.String(32), nullable=False),
        sa.Column("reminder_queued_at", sa.DateTime(timezone=True)),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
    )
    op.create_index("ix_personal_todos_owner_completion", "personal_todos", ["owner_id", "completed_at", "id"])
    op.create_index("ix_personal_todos_reminder", "personal_todos", ["reminder_queued_at", "completed_at", "reminder_at"])


def downgrade() -> None:
    op.drop_table("personal_todos")
