"""Export a read-only snapshot of local profile grants without user identities."""

import json
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.db.session import engine
from app.modules.iam.models import Permission, Profile, ProfilePermission


def main() -> None:
    if engine.url.host not in {"localhost", "127.0.0.1", "::1"} or engine.url.database != "MillensysSupportHub":
        raise RuntimeError("Expected the local MillensysSupportHub database.")
    with Session(engine) as db:
        profiles = list(db.scalars(select(Profile).order_by(Profile.code)))
        grants: dict[int, list[dict[str, object]]] = {profile.id: [] for profile in profiles}
        for profile_id, permission in db.execute(
            select(ProfilePermission.profile_id, Permission)
            .join(Permission, Permission.id == ProfilePermission.permission_id)
            .order_by(Permission.code)
        ):
            grants[profile_id].append({
                "code": permission.code,
                "active": permission.is_active,
                "high_risk": permission.is_high_risk,
            })
        snapshot = {
            "captured_at": server_now().isoformat(),
            "database": engine.url.database,
            "scope": "Profile definitions only. Effective user access also depends on active assignments, explicit overrides, record scope and workflow state.",
            "profiles": [
                {"code": profile.code, "name": profile.name, "active": profile.is_active, "grants": grants[profile.id]}
                for profile in profiles
            ],
        }
    output = Path(__file__).resolve().parents[2] / "outputs" / "profile-grants-audit.json"
    output.write_text(json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(profiles)} profiles, {sum(map(len, grants.values()))} grant links")


if __name__ == "__main__":
    main()
