"""Allow Investigation on manually recorded client activities."""

import sqlalchemy as sa
from alembic import op

revision = "0313_investigation_activity"
down_revision = "0312_development_activity"
branch_labels = None
depends_on = None

TABLE = "client_work_activities"
CONSTRAINT = "ck_client_work_activity_category"
ORIGINAL = "category IN ('SUPPORT', 'MEETINGS', 'CUSTOMIZATION', 'IMPLEMENTATION', 'DEVELOPMENT')"
WITH_INVESTIGATION = (
    "category IN ('SUPPORT', 'MEETINGS', 'CUSTOMIZATION', 'IMPLEMENTATION', 'DEVELOPMENT', 'INVESTIGATION')"
)


def upgrade() -> None:
    with op.batch_alter_table(TABLE) as batch:
        batch.drop_constraint(CONSTRAINT, type_="check")
        batch.create_check_constraint(CONSTRAINT, WITH_INVESTIGATION)


def downgrade() -> None:
    if not op.get_context().as_sql and op.get_bind().scalar(sa.text(
        "SELECT COUNT(*) FROM client_work_activities WHERE category = 'INVESTIGATION'"
    )):
        raise RuntimeError("Preserve recorded Investigation activities before downgrading.")
    with op.batch_alter_table(TABLE) as batch:
        batch.drop_constraint(CONSTRAINT, type_="check")
        batch.create_check_constraint(CONSTRAINT, ORIGINAL)
