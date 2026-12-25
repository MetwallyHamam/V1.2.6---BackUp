"""Index the small ticket-change watermark query."""

from alembic import op

revision = "0336_ticket_grid_live_index"
down_revision = "0335_contract_after_hours"
branch_labels = None
depends_on = None


def upgrade():
    op.create_index("ix_tickets_updated_id", "tickets", ["updated_at", "id"])


def downgrade():
    op.drop_index("ix_tickets_updated_id", table_name="tickets")
