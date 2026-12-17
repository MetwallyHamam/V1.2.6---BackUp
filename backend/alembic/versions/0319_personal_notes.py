"""Store employee-owned sticky notes."""

import sqlalchemy as sa
from sqlalchemy.dialects.mssql import NVARCHAR

from alembic import op

revision = "0319_personal_notes"
down_revision = "0318_personal_todos"
branch_labels = None
depends_on = None

ID = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade() -> None:
    op.create_table(
        "personal_notes",
        sa.Column("id", ID, primary_key=True, autoincrement=True),
        sa.Column("owner_id", ID, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("request_key", sa.String(36), nullable=False),
        sa.Column("title", sa.Unicode(120), nullable=False),
        sa.Column("body", sa.UnicodeText().with_variant(NVARCHAR(), "mssql"), nullable=False),
        sa.Column("related_type", sa.String(10)),
        sa.Column("related_id", ID),
        sa.Column("pinned", sa.Boolean(), nullable=False),
        sa.Column("archived_at", sa.DateTime(timezone=True)),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.UniqueConstraint("owner_id", "request_key", name="uq_personal_notes_owner_request"),
    )
    op.create_index("ix_personal_notes_owner_view", "personal_notes", [
        "owner_id", "archived_at", "pinned", "updated_at", "id",
    ])


def downgrade() -> None:
    op.drop_table("personal_notes")
