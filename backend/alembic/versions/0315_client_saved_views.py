"""Store personal Clients filter views."""

import sqlalchemy as sa
from alembic import op

revision = "0315_client_saved_views"
down_revision = "0314_contract_template_defaults"
branch_labels = None
depends_on = None


def upgrade() -> None:
    identifier = sa.BigInteger().with_variant(sa.Integer(), "sqlite")
    op.create_table(
        "client_saved_views",
        sa.Column("id", identifier, primary_key=True, autoincrement=True),
        sa.Column("user_id", identifier, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.Unicode(100), nullable=False),
        sa.Column("filters_json", sa.UnicodeText(), nullable=False),
        sa.UniqueConstraint("user_id", "name", name="uq_client_saved_views_user_name"),
    )


def downgrade() -> None:
    op.drop_table("client_saved_views")
