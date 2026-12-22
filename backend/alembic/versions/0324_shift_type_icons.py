"""Allow administrators to choose an icon per shift type."""

import sqlalchemy as sa

from alembic import op

revision = "0324_shift_type_icons"
down_revision = "0323_contact_whatsapp_username"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("shift_types", sa.Column("icon_key", sa.String(24), nullable=True))


def downgrade() -> None:
    op.drop_column("shift_types", "icon_key")
