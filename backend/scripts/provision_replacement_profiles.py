"""Create unassigned workflow profiles in the designated local SupportHub database."""

import argparse
import json
from dataclasses import dataclass
from pathlib import Path

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.db.compatibility import EXPECTED_DATABASE_REVISION
from app.modules.iam.models import AuditLog, Permission, Profile, ProfilePermission, UserProfile
from app.modules.iam.permission_lifecycle import ensure_grantable
from supporthub_runtime import load_web_config_environment


@dataclass(frozen=True)
class Role:
    code: str
    name: str
    landing: str
    workflow: str
    permissions: frozenset[str]


def grants(*codes: str) -> frozenset[str]:
    return frozenset(codes)


PERSONAL = grants("news.view", "onboarding.view.own")
SUPPORT = PERSONAL | grants(
    "workspace.support.access", "ticket.view.own", "support_assistant.mine.view",
    "support_assistant.backlog.view", "ticket.comment.public", "ticket.comment.internal",
    "ticket.start.progress", "ticket.change.status", "ticket.escalate", "knowledge.view",
)
SUPPORT_SENIOR = SUPPORT | grants(
    "ticket.resolve", "ticket.reopen", "ticket.edit.assigned", "ticket.edit.subject",
    "ticket.edit.description", "knowledge.create",
)
SUPPORT_LEAD = SUPPORT_SENIOR | grants(
    "ticket.view.team", "support_assistant.queue.view", "support_assistant.follow_up.view",
    "support_assistant.sla_risk.view", "ticket.assign.team", "ticket.assign.self",
    "cross_department.history.view", "project.portfolio.view",
)
IMPLEMENTATION = PERSONAL | grants(
    "workspace.implementation.access", "project.portfolio.view", "implementation.task.view",
    "implementation.task.execute", "implementation.task.worklog",
    "implementation.task.evidence.create",
)
IMPLEMENTATION_SENIOR = IMPLEMENTATION | grants(
    "implementation.task.blocker.manage", "implementation.unplanned.create",
)
PROJECT = PERSONAL | grants(
    "workspace.project_management.access", "project.portfolio.view",
)
PROJECT_SENIOR = PROJECT | grants(
    "project.manage.assigned", "project.assignment.request", "client.view",
    "implementation.task.view", "handover.view", "handover.prepare",
)

ROLES = (
    Role("ROLE_CALL_CENTER", "Call Center (Replacement)", "ticket-create",
         "Register customer tickets and complaints, maintain caller contacts, and process or convert pre-tickets for Support intake.",
         PERSONAL | grants(
             "workspace.support.access", "support_assistant.pre_ticket.view",
             "ticket.create", "ticket.view.own", "ticket.comment.public",
             "ticket.pre_ticket.create", "ticket.pre_ticket.view.own", "ticket.pre_ticket.queue.view",
             "ticket.pre_ticket.queue.process", "ticket.pre_ticket.convert_assign",
             "client.view", "contact.manage", "contact.link_existing", "contract.view", "complaint.create",
         )),
    Role("ROLE_SUPPORT_JUNIOR", "Support Junior", "my-workspace",
         "Work assigned tickets, update progress and notes, and escalate issues to the appropriate owner.",
         SUPPORT),
    Role("ROLE_SUPPORT_SENIOR", "Support Senior", "my-workspace",
         "Handle complex assigned tickets, resolve or reopen eligible cases, and draft knowledge articles.",
         SUPPORT_SENIOR),
    Role("ROLE_SUPPORT_TEAM_LEADER", "Support Team Leader", "tickets",
         "Coordinate visible team queues, assign tickets, handle escalations, and read shared implementation history for accessible projects.",
         SUPPORT_LEAD),
    Role("ROLE_SUPPORT_MANAGER", "Support Manager (Replacement)", "tickets",
         "Oversee support teams and department-routed work, coordinate handovers, and decide eligible entitlement exceptions.",
         SUPPORT_LEAD | grants(
             "ticket.view.department", "ticket.close", "entitlement_approval.view",
             "entitlement_approval.decide", "analytics.dictionary.view", "analytics.support_readiness.view",
             "handover.view", "handover.review", "handover.accept", "handover.activate_support",
         )),
    Role("ROLE_IMPLEMENTATION_JUNIOR", "Implementation Junior", "home",
         "Execute assigned implementation tasks, log time, and attach evidence on projects in scope.",
         IMPLEMENTATION),
    Role("ROLE_IMPLEMENTATION_SENIOR", "Implementation Senior", "home",
         "Deliver assigned implementation work, manage blockers, and record unplanned work for approval.",
         IMPLEMENTATION_SENIOR),
    Role("ROLE_IMPLEMENTATION_MANAGER", "Implementation Manager (Replacement)", "home",
         "Respond to implementation requests, allocate work, review delivery, and decide unplanned work within project scope.",
         IMPLEMENTATION_SENIOR | grants(
             "project.assignment.respond", "implementation.task.manage", "implementation.task.assign",
             "implementation.task.review", "implementation.unplanned.approve",
             "cross_department.request.create", "cross_department.request.respond",
             "cross_department.event.publish", "handover.view", "handover.prepare", "handover.submit",
             "analytics.dictionary.view", "analytics.implementation.view",
         )),
    Role("ROLE_PROJECT_JUNIOR", "Project Management Junior", "home",
         "Read accessible project plans, schedules, and portfolio status.",
         PROJECT),
    Role("ROLE_PROJECT_SENIOR", "Project Management Senior", "home",
         "Maintain plans and delivery scope on owned projects, request implementation, and prepare Support handovers.",
         PROJECT_SENIOR),
    Role("ROLE_PROJECT_MANAGER", "Project Management Manager", "home",
         "Create projects, manage owned project plans, coordinate cross-department delivery, and submit Support handovers.",
         PROJECT_SENIOR | grants(
             "project.create", "handover.submit", "cross_department.request.create",
             "cross_department.event.publish", "analytics.dictionary.view", "analytics.project.view",
         )),
    Role("ROLE_TOP_MANAGEMENT", "Top Management (Replacement)", "top-management",
         "Review executive, project delivery, and finance dashboards and view governed reports.",
         PERSONAL | grants(
             "topmanagementdashboard.view", "dashboard.executive", "finance.dashboard.view",
             "report.view", "analytics.dictionary.view", "analytics.executive.view",
             "analytics.project.view", "analytics.support_readiness.view",
         )),
    Role("ROLE_HR", "HR (Replacement)", "my-workspace",
         "Assign and maintain onboarding plans and materials, and review submitted KPI records through the HR workflow.",
         PERSONAL | grants(
             "onboarding.assign", "onboarding.progress.view.department", "onboarding.item.override",
             "onboarding.template.manage", "onboarding.material.manage", "onboarding.category.manage",
             "kpi.view.department", "kpi.hr.view_submitted", "kpi.hr.acknowledge", "kpi.batch.view",
         )),
)


def provision(db: Session, *, apply: bool) -> list[dict[str, object]]:
    requested = frozenset().union(*(role.permissions for role in ROLES))
    ensure_grantable(requested)
    permissions = {
        item.code: item for item in db.scalars(select(Permission).where(Permission.code.in_(requested)))
    }
    unavailable = sorted(
        code for code in requested
        if code not in permissions or not permissions[code].is_active or permissions[code].is_high_risk
    )
    if unavailable:
        raise RuntimeError("Unavailable or high-risk permissions: " + ", ".join(unavailable))
    rows: list[dict[str, object]] = []
    for role in ROLES:
        profile = db.scalar(select(Profile).where(Profile.code == role.code))
        if profile is not None:
            current = {grant.permission.code for grant in profile.permissions}
            assigned = db.scalar(select(func.count()).select_from(UserProfile).where(
                UserProfile.profile_id == profile.id,
            ))
            if (
                current != role.permissions or profile.name != role.name
                or profile.default_dashboard_code != role.landing
                or profile.profile_type != "EMPLOYEE" or not profile.is_active or assigned
            ):
                raise RuntimeError(f"Existing profile {role.code} differs or has assignments. No changes saved.")
        elif apply:
            profile = Profile(
                code=role.code, name=role.name, description=role.workflow, profile_type="EMPLOYEE",
                default_dashboard_code=role.landing, is_system=False, is_active=True,
            )
            db.add(profile)
            db.flush()
            db.add_all(
                ProfilePermission(profile_id=profile.id, permission_id=permissions[code].id)
                for code in sorted(role.permissions)
            )
            db.add(AuditLog(
                entity_type="Profile", entity_id=str(profile.id), action="profile.replacement_provisioned",
                reason="Create a workflow profile for later user assignment.",
                new_values_json=json.dumps({"code": role.code, "permissions": sorted(role.permissions)}),
            ))
        rows.append({
            "code": role.code, "name": role.name, "workflow": role.workflow,
            "grants": len(role.permissions), "assigned_users": 0,
        })
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Commit the new profile definitions.")
    args = parser.parse_args()
    load_web_config_environment(Path(r"D:\SupportHub\Release\backend"))
    from app.db.session import engine

    if (
        engine.dialect.name != "mssql" or engine.url.host not in {"localhost", "127.0.0.1", "::1"}
        or engine.url.database != "MillensysSupportHub"
    ):
        raise RuntimeError("Expected the local MillensysSupportHub SQL Server database.")
    with Session(engine) as db, db.begin():
        if db.scalar(text("SELECT version_num FROM alembic_version")) != EXPECTED_DATABASE_REVISION:
            raise RuntimeError("Local database revision does not match this workspace.")
        rows = provision(db, apply=args.apply)
    print(json.dumps({"mode": "applied" if args.apply else "preview", "profiles": rows}, indent=2))


if __name__ == "__main__":
    main()
