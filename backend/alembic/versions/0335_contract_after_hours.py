"""Control after-hours Client Portal ticket intake per contract."""

import sqlalchemy as sa
from alembic import op

revision = "0335_contract_after_hours"
down_revision = "0334_portal_bug_review"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "contracts",
        sa.Column("allow_after_hours_tickets", sa.Boolean(), nullable=False, server_default=sa.true()),
    )


def downgrade():
    op.drop_column("contracts", "allow_after_hours_tickets", mssql_drop_default=True)
