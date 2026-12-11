"""Allow explicit internal projects without customer references."""

import sqlalchemy as sa

from alembic import op

revision = "0299_internal_projects"
down_revision = "0298_project_delivery_scopes"
branch_labels = None
depends_on = None

TABLE = "company_projects"
CUSTOMER_COLUMNS = ("account_id", "organization_id", "client_id")
SCOPE_CHECK = "(kind = 'CUSTOMER' AND account_id IS NOT NULL AND organization_id IS NOT NULL AND client_id IS NOT NULL) OR (kind = 'INTERNAL' AND account_id IS NULL AND organization_id IS NULL AND client_id IS NULL AND primary_branch_id IS NULL)"


def upgrade() -> None:
    with op.batch_alter_table(TABLE) as batch:
        batch.add_column(sa.Column("kind", sa.String(16), nullable=False, server_default="CUSTOMER"))
        for column in CUSTOMER_COLUMNS:
            batch.alter_column(column, existing_type=sa.BigInteger(), nullable=True)
        batch.create_check_constraint("ck_company_projects_kind_scope", SCOPE_CHECK)


def downgrade() -> None:
    projects = sa.table(TABLE, sa.column("id"), sa.column("kind"))
    if op.get_bind().execute(
        sa.select(projects.c.id).where(projects.c.kind == "INTERNAL").limit(1)
    ).first() is not None:
        raise RuntimeError("Internal projects exist. Preserve their data and roll forward.")
    with op.batch_alter_table(TABLE) as batch:
        batch.drop_constraint("ck_company_projects_kind_scope", type_="check")
        batch.drop_index("ix_company_projects_hierarchy_active")
        for column in CUSTOMER_COLUMNS:
            batch.alter_column(column, existing_type=sa.BigInteger(), nullable=False)
        batch.drop_column("kind", mssql_drop_default=True)
        batch.create_index("ix_company_projects_hierarchy_active", [*CUSTOMER_COLUMNS, "is_active"])
