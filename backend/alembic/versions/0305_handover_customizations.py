"""Store categorized project handover customization details."""

import sqlalchemy as sa

from alembic import op

revision = "0305_handover_customizations"
down_revision = "0304_call_center_tab_permissions"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("project_handovers", sa.Column("customizations_json", sa.UnicodeText(), nullable=True))


def downgrade() -> None:
    op.drop_column("project_handovers", "customizations_json")
