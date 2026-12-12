"""Add reusable contract delivery and visit defaults."""

import sqlalchemy as sa
from alembic import op

revision = "0314_contract_template_defaults"
down_revision = "0313_investigation_activity"
branch_labels = None
depends_on = None


def upgrade() -> None:
    identifier = sa.BigInteger().with_variant(sa.Integer(), "sqlite")
    with op.batch_alter_table("contract_templates") as batch:
        batch.add_column(sa.Column("default_acceptance_date", sa.Date()))
        batch.add_column(sa.Column("default_delivery_date", sa.Date()))
        batch.add_column(sa.Column("project_manager_user_id", identifier))
        batch.add_column(sa.Column("visit_defaults", sa.JSON()))
        batch.create_foreign_key("fk_contract_template_project_manager", "users", ["project_manager_user_id"], ["id"])
    with op.batch_alter_table("contracts") as batch:
        batch.add_column(sa.Column("delivery_date", sa.Date()))
        batch.add_column(sa.Column("project_manager_user_id", identifier))
        batch.create_foreign_key("fk_contract_project_manager", "users", ["project_manager_user_id"], ["id"])
    services = (
        ("CONTRACT_CHECKLIST", "Checklist", "10000"),
        ("CONTRACT_MAINTENANCE", "Maintenance", "10013"),
        ("CONTRACT_MONITORING", "Monitoring", None),
        ("CONTRACT_NOTIFICATIONS", "Notifications", None),
    )
    for code, name, legacy_code in services:
        op.get_bind().execute(sa.text("""
            INSERT INTO service_catalog_items (code, name, is_active, is_default_resolution_service)
            SELECT :code, :name, 1, 0
            WHERE NOT EXISTS (
                SELECT 1 FROM service_catalog_items WHERE code = :code OR name = :name OR code = :legacy_code
            )
        """), {"code": code, "name": name, "legacy_code": legacy_code})


def downgrade() -> None:
    with op.batch_alter_table("contracts") as batch:
        batch.drop_constraint("fk_contract_project_manager", type_="foreignkey")
        batch.drop_column("project_manager_user_id")
        batch.drop_column("delivery_date")
    with op.batch_alter_table("contract_templates") as batch:
        batch.drop_constraint("fk_contract_template_project_manager", type_="foreignkey")
        for column in ("visit_defaults", "project_manager_user_id", "default_delivery_date", "default_acceptance_date"):
            batch.drop_column(column)
