from sqlalchemy import select

from app.modules.iam.models import Permission, Profile, ProfilePermission
from app.modules.iam.permission_lifecycle import NON_GRANTABLE


def test_legacy_permissions_are_searchable_but_cannot_be_added(
    client, admin_headers, database
) -> None:
    catalog = client.get("/api/v1/permissions", headers=admin_headers).json()
    unavailable = {item["code"]: item["grant_status"] for item in catalog
                   if item["grant_status"] != "available"}
    assert unavailable == NON_GRANTABLE
    retired = database.scalar(select(Permission).where(Permission.code == "ticket.bulk.delete"))
    assert retired is not None
    blocked = client.post("/api/v1/profiles", headers=admin_headers, json={
        "name": "Blocked legacy grant", "profile_type": "EMPLOYEE",
        "permission_ids": [retired.id],
    })
    assert blocked.status_code == 409, blocked.text
    assert blocked.json()["error"]["code"] == "PERMISSION_NOT_GRANTABLE"

    profile = Profile(code="LIFECYCLE", name="Legacy profile", profile_type="EMPLOYEE")
    database.add(profile)
    database.flush()
    database.add(ProfilePermission(profile_id=profile.id, permission_id=retired.id, scope_type="TEAM"))
    database.commit()
    path = f"/api/v1/profiles/{profile.id}/permissions"
    payload = {"permission_ids": [retired.id], "reason": "Retain an existing historical grant"}
    assert client.put(path, headers=admin_headers, json=payload).status_code == 200
    database.expire_all()
    existing = database.get(ProfilePermission, (profile.id, retired.id))
    assert existing is not None and existing.scope_type == "TEAM"
    clone = client.post(f"/api/v1/profiles/{profile.id}/clone", headers=admin_headers,
                        params={"name": "Legacy clone"})
    assert clone.status_code == 201, clone.text
    clone_permissions = client.get(f"/api/v1/profiles/{clone.json()['id']}/permissions",
                                   headers=admin_headers)
    assert clone_permissions.json() == []
    assert client.put(path, headers=admin_headers, json={**payload, "permission_ids": []}).status_code == 200
    assert client.put(path, headers=admin_headers, json=payload).status_code == 409
