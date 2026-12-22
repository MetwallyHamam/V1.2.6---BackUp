"""Make the resolution root cause optional and configurable."""
import sqlalchemy as sa
from alembic import op

revision = "0328_root_cause_default"
down_revision = "0327_maintenance_backup_retry"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("root_causes", sa.Column("is_default", sa.Boolean(), nullable=False, server_default="0"))
    causes = sa.table("root_causes", sa.column("id"), sa.column("code"), sa.column("name"),
                      sa.column("is_active", sa.Boolean()), sa.column("is_default", sa.Boolean()))
    code_match = sa.func.upper(causes.c.code) == "OTHER"
    previous = (sa.select(causes.c.id).where(
        causes.c.is_active == sa.true(),
        sa.or_(code_match, sa.func.lower(sa.func.trim(causes.c.name)) == "other"),
    ).order_by(sa.case((code_match, 0), else_=1), causes.c.id).limit(1).scalar_subquery())
    op.execute(causes.update().where(causes.c.id == previous).values(is_default=True))
    op.create_index("uq_root_cause_default", "root_causes", ["is_default"], unique=True,
                    sqlite_where=sa.text("is_default = 1"), mssql_where=sa.text("is_default = 1"),
                    postgresql_where=sa.text("is_default"))


def downgrade() -> None:
    op.drop_index("uq_root_cause_default", table_name="root_causes")
    with op.batch_alter_table("root_causes") as batch:
        batch.drop_column("is_default", mssql_drop_default=True)
