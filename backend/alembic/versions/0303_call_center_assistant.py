"""Enable the dedicated Support Assistant for the Call Center profile."""

import sqlalchemy as sa
from alembic import op

revision = "0303_call_center_assistant"
down_revision = "0302_page_access_permissions"
branch_labels = None
depends_on = None

PERMISSION = "support_assistant.call_center.access"


def upgrade() -> None:
    connection = op.get_bind()
    connection.execute(sa.text(
        "INSERT INTO permissions (code,module,description,is_high_risk,is_active) "
        "SELECT :code,'support_assistant','Open the dedicated Call Center Assistant.',0,1 "
        "WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE code=:code)"
    ), {"code": PERMISSION})
    connection.execute(sa.text(
        "INSERT INTO profile_permissions (profile_id,permission_id,scope_type) "
        "SELECT p.id,q.id,'NONE' FROM profiles p CROSS JOIN permissions q "
        "WHERE p.code='CALL_CENTER' AND q.code=:code AND NOT EXISTS ("
        "SELECT 1 FROM profile_permissions g WHERE g.profile_id=p.id AND g.permission_id=q.id)"
    ), {"code": PERMISSION})


def downgrade() -> None:
    # Preserve grants made after upgrade when reverting application code.
    pass
