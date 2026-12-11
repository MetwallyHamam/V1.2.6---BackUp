"""Preview or assign the three local administrators to the administration-only profile."""

import argparse
import json
from pathlib import Path

from sqlalchemy import or_, select
from sqlalchemy.dialects.mssql import DATETIME2
from sqlalchemy.orm import Session
from sqlalchemy import cast

from app.core.clock import server_now
from app.db.session import engine, normalize_database_datetime
from app.modules.iam.models import AuditLog, Permission, Profile, ProfilePermission, User, UserProfile
from app.modules.iam.service import effective_permissions

MARKER = "workspace.admin.access"
GRANTS = frozenset({
    MARKER, "user.manage", "profile.manage", "permission.grant.in_context",
    "configuration.manage", "audit.view", "maintenance.view", "maintenance.manage",
    "maintenance.run", "data_migration.manage", "dashboard.manage_widgets",
    "feature_policy.view", "feature_policy.manage", "client.view", "client.manage",
    "contact.manage", "installation.read", "installation.manage", "ticket.flag.view",
    "ticket.flag.manage", "contract.template.view", "contract.template.manage",
    "customer_structure.policy.view", "customer_structure.policy.manage",
})


def run(apply: bool) -> None:
    if engine.url.host not in {"localhost", "127.0.0.1", "::1"} or engine.url.database != "MillensysSupportHub":
        raise RuntimeError("Expected the local MillensysSupportHub database.")
    with Session(engine.execution_options(isolation_level="SERIALIZABLE")) as db:
        now = server_now()
        wall_now = normalize_database_datetime(now, "mssql")
        assignments = list(db.scalars(
            select(UserProfile).join(Profile).join(User, User.id == UserProfile.user_id).where(
                Profile.code == "ADMINISTRATOR", Profile.is_active.in_([True]),
                User.is_active.in_([True]), UserProfile.is_active.in_([True]),
                cast(UserProfile.valid_from, DATETIME2) <= wall_now,
                or_(UserProfile.valid_to.is_(None), cast(UserProfile.valid_to, DATETIME2) > wall_now),
            )
        ))
        if len(assignments) != 3:
            raise RuntimeError(f"Expected exactly three active built-in Administrator assignments, found {len(assignments)}.")
        permissions = {permission.code: permission for permission in db.scalars(
            select(Permission).where(Permission.code.in_(GRANTS), Permission.is_active.in_([True]))
        )}
        missing = GRANTS - permissions.keys() - {MARKER}
        if missing:
            raise RuntimeError(f"Unknown or inactive administration permissions: {sorted(missing)}")
        print(f"Three current administrators will receive {len(GRANTS)} dedicated permissions.")
        if not apply:
            return
        if db.scalar(select(Profile.id).where(Profile.code == "SYSTEM_ADMINISTRATOR")):
            raise RuntimeError("The target profile already exists. Review it before changing assignments.")
        if MARKER not in permissions:
            marker = Permission(
                code=MARKER, module="workspace", description="Use the administration-only workspace",
                is_high_risk=True,
            )
            db.add(marker)
            db.flush()
            permissions[MARKER] = marker
        profile = Profile(
            code="SYSTEM_ADMINISTRATOR", name="System Administrator",
            description="Administration, Master Data, and Imports.",
            profile_type="ADMINISTRATOR", risk_level="CRITICAL",
        )
        db.add(profile)
        db.flush()
        db.add_all(ProfilePermission(profile_id=profile.id, permission_id=permission.id)
                   for permission in permissions.values())
        backup = Path(__file__).resolve().parents[2] / "outputs" / (
            f"administrator-assignments-before-{now:%Y%m%d-%H%M%S}.json"
        )
        with backup.open("x", encoding="utf-8") as output:
            json.dump({
                "previous": [
                    {"assignment_id": item.id, "user_id": item.user_id, "profile_id": item.profile_id}
                    for item in assignments
                ],
                "new_profile_id": profile.id,
            }, output, indent=2)
        for previous in assignments:
            previous.is_active = False
            db.add(UserProfile(
                user_id=previous.user_id, profile_id=profile.id,
                is_primary=previous.is_primary, valid_from=previous.valid_from, valid_to=previous.valid_to,
                assignment_reason="Local administration-only rollout approved by operator",
            ))
            db.add(AuditLog(
                entity_type="User", entity_id=str(previous.user_id),
                action="user.profile.administration_workspace_assigned",
                reason="Local administration-only rollout approved by operator",
                old_values_json=json.dumps({"profile_id": previous.profile_id}),
                new_values_json=json.dumps({"profile_id": profile.id}),
            ))
        db.flush()
        for previous in assignments:
            user = db.get(User, previous.user_id)
            if user is None or set(effective_permissions(db, user).permissions) != GRANTS:
                raise RuntimeError("Effective access differs from the approved profile. Rollout rolled back.")
        db.commit()
        print(f"Applied and verified. Previous assignments: {backup}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    run(parser.parse_args().apply)
