"""Link Major Incident escalation work to its primary ticket task."""

import sqlalchemy as sa
from alembic import op

revision = "0337_major_escalation_task"
down_revision = "0336_ticket_grid_live_index"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("major_incidents", sa.Column("escalation_task_id", sa.BigInteger().with_variant(sa.Integer(), "sqlite"), nullable=True))


def downgrade():
    op.drop_column("major_incidents", "escalation_task_id")
