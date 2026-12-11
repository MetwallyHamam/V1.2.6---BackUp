"""Store client effort and recorded UAT attempt minutes."""

import sqlalchemy as sa
from alembic import op

revision = "0308_client_working_hours"
down_revision = "0307_delivery_coverage_requests"
branch_labels = None
depends_on = None


def create_activity_table() -> None:
    identifier = sa.BigInteger().with_variant(sa.Integer(), "sqlite")
    op.create_table(
        "client_work_activities",
        sa.Column("id", identifier, primary_key=True, autoincrement=True),
        sa.Column("client_id", identifier, sa.ForeignKey("clients.id"), nullable=False),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("work_date", sa.Date()),
        sa.Column("category", sa.String(20), nullable=False),
        sa.Column("minutes", sa.Integer(), nullable=False),
        sa.Column("description", sa.Unicode(500), nullable=False),
        sa.Column("source_key", sa.String(80), nullable=False),
        sa.Column("created_by_user_id", identifier, sa.ForeignKey("users.id")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("client_id", "year", "source_key", name="uq_client_work_activity_source"),
        sa.CheckConstraint("minutes > 0", name="ck_client_work_activity_minutes"),
        sa.CheckConstraint(
            "category IN ('SUPPORT', 'MEETINGS', 'CUSTOMIZATION', 'IMPLEMENTATION')",
            name="ck_client_work_activity_category",
        ),
    )
    op.create_index("ix_client_work_activities_client_year", "client_work_activities", ["client_id", "year"])


def upgrade() -> None:
    # The historical import can stage this table before the application upgrade.
    if op.get_context().as_sql or not sa.inspect(op.get_bind()).has_table("client_work_activities"):
        create_activity_table()
    op.add_column("uat_test_attempts", sa.Column("work_minutes", sa.Integer()))
    op.add_column("ticket_worklogs", sa.Column("work_category", sa.String(20)))


def downgrade() -> None:
    if not op.get_context().as_sql:
        db = op.get_bind()
        for statement in (
            "SELECT COUNT(*) FROM client_work_activities",
            "SELECT COUNT(*) FROM uat_test_attempts WHERE work_minutes IS NOT NULL",
            "SELECT COUNT(*) FROM ticket_worklogs WHERE work_category IS NOT NULL",
        ):
            if db.scalar(sa.text(statement)):
                raise RuntimeError("Preserve recorded client working hours before downgrading.")
    op.drop_column("ticket_worklogs", "work_category")
    op.drop_column("uat_test_attempts", "work_minutes")
    op.drop_table("client_work_activities")
