"""Grant policy for catalog entries that do not represent a current action."""

from collections.abc import Iterable
from typing import Literal

from app.core.exceptions import ConflictError

PermissionLifecycle = Literal["available", "replaced", "policy_controlled", "planned"]

NON_GRANTABLE: dict[str, PermissionLifecycle] = {
    "cross_department.request.manage": "replaced",
    "dashboard.customize.profile": "replaced",
    "dashboard.customize.user": "replaced",
    "ticket.bulk.delete": "replaced",
    "ticket.reassign": "replaced",
    "hr.view": "policy_controlled",
    "onboarding.hierarchy.view": "policy_controlled",
    "onboarding.item.update.own": "policy_controlled",
    "onboarding.material.view": "policy_controlled",
    "internal_operation.assign": "planned",
    "internal_operation.override_conflict": "planned",
    "kpi.manage.templates": "planned",
    "news.analytics": "planned",
    "service_checklist.waive_item": "planned",
    "shift.export": "planned",
}


def ensure_grantable(codes: Iterable[str]) -> None:
    blocked = sorted(set(codes).intersection(NON_GRANTABLE))
    if blocked:
        raise ConflictError(
            "PERMISSION_NOT_GRANTABLE",
            "These catalog entries cannot be added as new grants: " + ", ".join(blocked),
        )
