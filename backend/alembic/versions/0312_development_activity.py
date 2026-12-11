"""Allow Development on manually recorded client activities."""

import sqlalchemy as sa
from alembic import op

revision = "0312_development_activity"
down_revision = "0311_service_effort_estimate"
branch_labels = None
depends_on = None

TABLE = "client_work_activities"
CONSTRAINT = "ck_client_work_activity_category"
ORIGINAL = "category IN ('SUPPORT', 'MEETINGS', 'CUSTOMIZATION', 'IMPLEMENTATION')"
WITH_DEVELOPMENT = "category IN ('SUPPORT', 'MEETINGS', 'CUSTOMIZATION', 'IMPLEMENTATION', 'DEVELOPMENT')"


def upgrade() -> None:
    with op.batch_alter_table(TABLE) as batch:
        batch.drop_constraint(CONSTRAINT, type_="check")
        batch.create_check_constraint(CONSTRAINT, WITH_DEVELOPMENT)


def downgrade() -> None:
    if not op.get_context().as_sql and op.get_bind().scalar(sa.text(
        "SELECT COUNT(*) FROM client_work_activities WHERE category = 'DEVELOPMENT'"
    )):
        raise RuntimeError("Preserve recorded Development activities before downgrading.")
    with op.batch_alter_table(TABLE) as batch:
        batch.drop_constraint(CONSTRAINT, type_="check")
        batch.create_check_constraint(CONSTRAINT, ORIGINAL)
