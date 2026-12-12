"""Track active ticket work and preserve automatic worklog provenance."""

import sqlalchemy as sa

from alembic import op

revision = "0316_ticket_work_sessions"
down_revision = "0315_client_saved_views"
branch_labels = None
depends_on = None


def upgrade() -> None:
    ident = sa.BigInteger().with_variant(sa.Integer(), "sqlite")
    op.add_column("ticket_worklogs", sa.Column("is_automatic", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.create_table(
        "ticket_work_sessions",
        sa.Column("id", ident, primary_key=True),
        sa.Column("ticket_id", ident, sa.ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id", ident, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ended_at", sa.DateTime(timezone=True)),
    )
    op.create_index("ix_ticket_work_sessions_ticket", "ticket_work_sessions", ["ticket_id"])
    op.create_index(
        "uq_ticket_work_sessions_running", "ticket_work_sessions", ["user_id"], unique=True,
        sqlite_where=sa.text("ended_at IS NULL"), mssql_where=sa.text("ended_at IS NULL"),
    )


def downgrade() -> None:
    bind = op.get_bind()
    sessions = sa.table("ticket_work_sessions", sa.column("id"))
    logs = sa.table("ticket_worklogs", sa.column("id"), sa.column("is_automatic", sa.Boolean()))
    if bind.execute(sa.select(sessions.c.id).limit(1)).first() is not None or bind.execute(
        sa.select(logs.c.id).where(logs.c.is_automatic == sa.true()).limit(1)
    ).first() is not None:
        raise RuntimeError("Preserve tracked work sessions and automatic worklogs before downgrading.")
    op.drop_table("ticket_work_sessions")
    with op.batch_alter_table("ticket_worklogs") as batch:
        batch.drop_column("is_automatic", mssql_drop_default=True)
