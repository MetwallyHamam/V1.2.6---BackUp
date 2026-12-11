"""Associate a delivery handover with an explicitly chosen company project."""

import sqlalchemy as sa
from alembic import op

revision = "0309_handover_project_link"
down_revision = "0308_client_working_hours"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("project_handovers") as batch:
        batch.add_column(sa.Column("company_project_id", sa.BigInteger().with_variant(sa.Integer(), "sqlite")))
        batch.create_foreign_key(
            "fk_handover_company_project", "company_projects", ["company_project_id"], ["id"]
        )


def downgrade() -> None:
    linked = op.get_bind().scalar(sa.text(
        "SELECT COUNT(*) FROM project_handovers WHERE company_project_id IS NOT NULL"
    ))
    if linked:
        raise RuntimeError("Preserve existing handover project links by rolling forward.")
    with op.batch_alter_table("project_handovers") as batch:
        batch.drop_constraint("fk_handover_company_project", type_="foreignkey")
        batch.drop_column("company_project_id")
