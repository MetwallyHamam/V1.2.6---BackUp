"""Link project delivery scopes to their assigned contracts."""

import sqlalchemy as sa

from alembic import op

revision = "0306_delivery_scope_contracts"
down_revision = "0305_handover_customizations"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("project_delivery_scopes") as batch:
        batch.add_column(sa.Column("contract_id", sa.BigInteger().with_variant(sa.Integer(), "sqlite")))
        batch.create_foreign_key(
            "fk_project_delivery_scope_contract", "contracts", ["contract_id"], ["id"]
        )
        batch.create_index("ix_project_delivery_scope_contract", ["contract_id"])


def downgrade() -> None:
    with op.batch_alter_table("project_delivery_scopes") as batch:
        batch.drop_index("ix_project_delivery_scope_contract")
        batch.drop_constraint("fk_project_delivery_scope_contract", type_="foreignkey")
        batch.drop_column("contract_id")
