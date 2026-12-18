"""Link automatic preventive maintenance checklists to client contracts."""

import sqlalchemy as sa

from alembic import op

revision = "0322_contract_checklist"
down_revision = "0321_integration_sync"
branch_labels = None
depends_on = None

Id = sa.BigInteger().with_variant(sa.Integer(), "sqlite")


def upgrade() -> None:
    with op.batch_alter_table("clients") as batch:
        batch.add_column(sa.Column("checklist_engineer_user_id", Id, nullable=True))
        batch.create_foreign_key("fk_clients_checklist_engineer", "users", ["checklist_engineer_user_id"], ["id"])
    with op.batch_alter_table("service_checklist_schedules") as batch:
        batch.add_column(sa.Column("contract_id", Id, nullable=True))
        batch.add_column(sa.Column("is_contract_managed", sa.Boolean(), nullable=False, server_default=sa.false()))
        batch.create_foreign_key("fk_checklist_schedule_contract", "contracts", ["contract_id"], ["id"], ondelete="SET NULL")
    op.create_index("uq_checklist_contract_client", "service_checklist_schedules", ["client_id"], unique=True,
                    mssql_where=sa.text("is_contract_managed = 1"), sqlite_where=sa.text("is_contract_managed = 1"))


def downgrade() -> None:
    op.drop_index("uq_checklist_contract_client", table_name="service_checklist_schedules")
    with op.batch_alter_table("service_checklist_schedules") as batch:
        batch.drop_constraint("fk_checklist_schedule_contract", type_="foreignkey")
        batch.drop_column("is_contract_managed")
        batch.drop_column("contract_id")
    with op.batch_alter_table("clients") as batch:
        batch.drop_constraint("fk_clients_checklist_engineer", type_="foreignkey")
        batch.drop_column("checklist_engineer_user_id")
