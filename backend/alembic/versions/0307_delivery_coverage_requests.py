"""Track amendment requests from project delivery scopes."""

import sqlalchemy as sa

from alembic import op

revision = "0307_delivery_coverage_requests"
down_revision = "0306_delivery_scope_contracts"
branch_labels = None
depends_on = None


def upgrade() -> None:
    identifier = sa.BigInteger().with_variant(sa.Integer(), "sqlite")
    op.create_table(
        "delivery_coverage_requests",
        sa.Column("id", identifier, primary_key=True, autoincrement=True),
        sa.Column("scope_id", identifier, sa.ForeignKey("project_delivery_scopes.id"), nullable=False),
        sa.Column("contract_id", identifier, sa.ForeignKey("contracts.id"), nullable=False),
        sa.Column("requested_by_user_id", identifier, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("requested_effective_from", sa.Date(), nullable=False),
        sa.Column("reason", sa.String(1000), nullable=False),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("reviewed_by_user_id", identifier, sa.ForeignKey("users.id")),
        sa.Column("reviewed_at", sa.DateTime(timezone=True)),
        sa.Column("review_note", sa.String(1000)),
        sa.Column("applied_effective_from", sa.Date()),
        sa.Column("applied_coverage_id", identifier),
        sa.CheckConstraint("status IN ('PENDING','APPROVED','REJECTED')", name="ck_delivery_coverage_request_status"),
    )
    op.create_index("ix_delivery_coverage_requests_contract_id", "delivery_coverage_requests", ["contract_id"])
    op.create_index("ix_delivery_coverage_request_queue", "delivery_coverage_requests", ["status", "id"])
    op.create_index(
        "uq_delivery_coverage_request_pending", "delivery_coverage_requests", ["scope_id", "contract_id"],
        unique=True, sqlite_where=sa.text("status = 'PENDING'"), mssql_where=sa.text("status = 'PENDING'"),
    )


def downgrade() -> None:
    table = sa.table("delivery_coverage_requests", sa.column("id"))
    if op.get_bind().execute(sa.select(table.c.id).limit(1)).first() is not None:
        raise RuntimeError("Coverage requests exist. Preserve their review history and roll forward.")
    op.drop_table("delivery_coverage_requests")
