"""Install the Inquiry and departmental help ticket flags."""

import sqlalchemy as sa
from alembic import op

revision = "0310_inquiry_sla_flag"
down_revision = "0309_handover_project_link"
branch_labels = None
depends_on = None


def upgrade() -> None:
    insert_flag = sa.text(
        "INSERT INTO ticket_flags "
        "(code,name,description,color,pauses_sla,is_active,sort_order,created_at,updated_at) "
        "SELECT :code,:name,:description,:color,1,1,:sort_order,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP "
        "WHERE NOT EXISTS (SELECT 1 FROM ticket_flags WHERE code = :code)"
    )
    bind = op.get_bind()
    bind.execute(insert_flag, {
        "code": "INQUIRY_SLA_EXEMPT", "name": "Inquiry", "color": "#1565C0", "sort_order": 5,
        "description": "Suspends SLA tracking and excludes the ticket from SLA performance while active.",
    })
    bind.execute(insert_flag, {
        "code": "DEPARTMENT_HELP_DEVELOPMENT", "name": "Development", "color": "#6A1B9A", "sort_order": 6,
        "description": "Applied automatically to departmental help requests and their main ticket.",
    })


def downgrade() -> None:
    bind = op.get_bind()
    if bind.scalar(sa.text(
        "SELECT COUNT(*) FROM ticket_flag_assignments WHERE flag_code_snapshot IN ('INQUIRY_SLA_EXEMPT','DEPARTMENT_HELP_DEVELOPMENT')"
    )):
        raise RuntimeError("Preserve Inquiry and Development flag history by rolling forward.")
    bind.execute(sa.text("DELETE FROM ticket_flags WHERE code IN ('INQUIRY_SLA_EXEMPT','DEPARTMENT_HELP_DEVELOPMENT')"))
