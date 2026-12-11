"""Add canonical project delivery-scope storage."""

import sqlalchemy as sa

from alembic import op

revision = "0298_project_delivery_scopes"
down_revision = "0297_project_wizard_drafts"
branch_labels = None
depends_on = None


def upgrade() -> None:
    id_type = sa.BigInteger().with_variant(sa.Integer(), "sqlite")
    op.create_table(
        "project_delivery_scopes",
        sa.Column("id", id_type, primary_key=True, autoincrement=True),
        sa.Column("scope_key", sa.String(160), nullable=False),
        sa.Column("kind", sa.String(16), nullable=False),
        sa.Column("project_id", id_type, sa.ForeignKey("company_projects.id"), nullable=False),
        sa.Column("client_id", id_type, sa.ForeignKey("clients.id")),
        sa.Column("branch_id", id_type, sa.ForeignKey("branches.id")),
        sa.Column("product_id", id_type, sa.ForeignKey("products.id")),
        sa.Column("product_module_id", id_type, sa.ForeignKey("product_modules.id")),
        sa.Column("environment_id", id_type, sa.ForeignKey("environments.id")),
        sa.Column("installation_id", id_type, sa.ForeignKey("client_installations.id")),
        sa.UniqueConstraint("project_id", "scope_key", name="uq_project_delivery_scope_key"),
        sa.CheckConstraint(
            "(kind = 'CUSTOMER' AND client_id IS NOT NULL) OR "
            "(kind = 'INTERNAL' AND client_id IS NULL AND branch_id IS NULL "
            "AND installation_id IS NULL)",
            name="ck_project_delivery_scope_kind",
        ),
    )
    op.create_index(
        "ix_project_delivery_scope_client", "project_delivery_scopes", ["client_id", "branch_id"]
    )


def downgrade() -> None:
    connection = op.get_bind()
    scopes = sa.table("project_delivery_scopes", sa.column("id"))
    if connection.execute(sa.select(scopes.c.id).limit(1)).first() is not None:
        raise RuntimeError("Delivery scopes exist. Preserve their data and roll forward.")
    op.drop_table("project_delivery_scopes")
