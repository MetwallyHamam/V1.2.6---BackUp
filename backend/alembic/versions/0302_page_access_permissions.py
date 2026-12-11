"""Give Work Assignments and Customer Structure independent page access."""

import sqlalchemy as sa
from alembic import op

revision = "0302_page_access_permissions"
down_revision = "0301_visit_assignment_grants"
branch_labels = None
depends_on = None


def upgrade() -> None:
    connection = op.get_bind()
    for code, module, description, related in (
        ("work_assignment.access", "work_assignment", "Open the Work Assignments page.",
         ("work_assignment.create", "work_assignment.claim", "work_assignment.view.department",
          "work_assignment.view.all", "work_assignment.manage", "work_assignment.share")),
        ("customer_structure.access", "customer_structure", "Open the Customer Structure page.",
         ("customer_structure.policy.view", "customer_structure.policy.manage")),
    ):
        connection.execute(sa.text(
            "INSERT INTO permissions (code,module,description,is_high_risk,is_active) "
            "SELECT :code,:module,:description,0,1 "
            "WHERE NOT EXISTS (SELECT 1 FROM permissions WHERE code=:code)"
        ), {"code": code, "module": module, "description": description})
        connection.execute(sa.text(
            "INSERT INTO profile_permissions (profile_id,permission_id,scope_type) "
            "SELECT p.id,target.id,'NONE' FROM profiles p CROSS JOIN permissions target "
            "WHERE target.code=:code AND (p.code='ADMINISTRATOR' OR EXISTS ("
            "SELECT 1 FROM profile_permissions g JOIN permissions source ON source.id=g.permission_id "
            "WHERE g.profile_id=p.id AND source.code IN :related AND source.is_active=1)) "
            "AND NOT EXISTS (SELECT 1 FROM profile_permissions existing "
            "WHERE existing.profile_id=p.id AND existing.permission_id=target.id)"
        ).bindparams(sa.bindparam("related", expanding=True)), {"code": code, "related": related})


def downgrade() -> None:
    # Keep grants made after upgrade so downgrading does not erase access decisions.
    pass
