"""Store resumable service checklist execution drafts."""

import sqlalchemy as sa

from alembic import op

revision = "0317_checklist_execution_draft"
down_revision = "0316_ticket_work_sessions"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("service_checklist_occurrences", sa.Column("execution_draft", sa.UnicodeText()))


def downgrade() -> None:
    op.drop_column("service_checklist_occurrences", "execution_draft")
