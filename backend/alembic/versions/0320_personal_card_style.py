"""Add saved colors and priorities to personal to-dos and notes."""

import sqlalchemy as sa

from alembic import op

revision = "0320_personal_card_style"
down_revision = "0319_personal_notes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    for table in ("personal_todos", "personal_notes"):
        op.add_column(table, sa.Column("color", sa.String(12), nullable=False, server_default="neutral"))
        op.add_column(table, sa.Column("priority", sa.String(12), nullable=False, server_default="normal"))


def downgrade() -> None:
    for table in ("personal_todos", "personal_notes"):
        op.drop_column(table, "priority", mssql_drop_default=True)
        op.drop_column(table, "color", mssql_drop_default=True)
