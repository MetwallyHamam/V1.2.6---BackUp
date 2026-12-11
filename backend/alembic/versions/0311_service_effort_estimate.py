"""Store catalog defaults and ticket effort estimates."""

import sqlalchemy as sa
from alembic import op

revision = "0311_service_effort_estimate"
down_revision = "0310_inquiry_sla_flag"
branch_labels = None
depends_on = None


def upgrade() -> None:
    for table in ("service_catalog_items", "tickets"):
        op.add_column(table, sa.Column("estimated_effort_minutes", sa.Integer()))


def downgrade() -> None:
    for table in ("tickets", "service_catalog_items"):
        op.drop_column(table, "estimated_effort_minutes")
