"""Persist maintenance backup attempts across worker restarts."""

import sqlalchemy as sa

from alembic import op

revision = "0327_maintenance_backup_retry"
down_revision = "0326_call_center_branch_create"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("maintenance_runs") as batch:
        batch.add_column(sa.Column("attempt_count", sa.Integer(), nullable=False, server_default="0"))
        batch.add_column(sa.Column("retry_limit", sa.Integer(), nullable=False, server_default="0"))
        batch.add_column(sa.Column("retry_at", sa.DateTime(timezone=True), nullable=True))
        batch.add_column(sa.Column("request_retention_days", sa.Integer(), nullable=True))
        batch.add_column(sa.Column("request_keep_last", sa.Integer(), nullable=True))
        batch.add_column(sa.Column("pending_artifact_path", sa.String(1000), nullable=True))
        batch.create_index("ix_maintenance_runs_queue", ["status", "retry_at", "id"])


def downgrade() -> None:
    with op.batch_alter_table("maintenance_runs") as batch:
        batch.drop_index("ix_maintenance_runs_queue")
        for column in (
            "pending_artifact_path", "request_keep_last", "request_retention_days",
            "retry_at", "retry_limit", "attempt_count",
        ):
            batch.drop_column(column, mssql_drop_default=column in {"retry_limit", "attempt_count"})
