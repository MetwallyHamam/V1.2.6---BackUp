from sqlalchemy import func, select

from app.modules.iam.models import Permission, Profile, UserProfile
from scripts.provision_replacement_profiles import ROLES, provision


def test_replacements_are_additive_and_unassigned(database) -> None:
    # This fixture seeds master data without running the dashboard migration.
    if database.scalar(select(Permission.id).where(
        Permission.code == "topmanagementdashboard.view"
    )) is None:
        database.add(Permission(
            code="topmanagementdashboard.view", module="dashboard",
            description="View top management dashboard",
        ))
        database.flush()
    before_profiles = set(database.scalars(select(Profile.code)))
    before_assignments = database.scalar(select(func.count()).select_from(UserProfile))
    preview = provision(database, apply=False)
    assert len(preview) == len(ROLES) == 13
    assert set(database.scalars(select(Profile.code))) == before_profiles

    assert provision(database, apply=True) == preview
    database.flush()
    assert provision(database, apply=True) == preview
    assert set(database.scalars(select(Profile.code))) == before_profiles | {role.code for role in ROLES}
    assert database.scalar(select(func.count()).select_from(UserProfile)) == before_assignments

    for role in ROLES:
        assert not role.permissions.intersection({
            "user.manage", "profile.manage", "configuration.manage", "permission.grant.in_context",
            "ticket.view.all", "project.manage", "ticket_report.share.manage",
        })
