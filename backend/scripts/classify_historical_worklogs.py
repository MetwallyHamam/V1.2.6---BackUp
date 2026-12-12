"""Classify existing approved historical worklogs from local ticket evidence."""

import argparse
import json
import re
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

from sqlalchemy import MetaData, Table, or_, select
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.modules.clients.models import ServiceCatalogItem, TicketCategory
from app.modules.clients.working_hours import HISTORICAL_WORKLOG_PREFIXES, working_hours_for_period
from app.modules.iam.models import AuditLog
from app.modules.projects.numbering import lock_number_allocation
from app.modules.service_management.models import ChangeRequestDetail
from app.modules.tickets.models import Ticket, TicketResolutionService, TicketType

CATEGORIES = {
    "MEETINGS": r"\b(?:meetings?|workshops?|conference call|kick[ -]?off meeting|zoom call|teams meeting)\b|اجتماع|ورشة عمل",
    "CUSTOMIZATION": r"\b(?:customi[sz]\w*|report (?:design|modification|data source)|(?:modif\w+|redesign\w*) (?:the )?(?:report|template|layout)|integration customization|(?:added|changed) (?:a |the )?(?:custom field|report column|report filter))\b|تخصيص|تصميم تقرير|تعديل التقرير|تعديل تقرير",
    "IMPLEMENTATION": r"\b(?:implement(?:ation|ed|ing)|install(?:ation|ed|ing)|deploy(?:ment|ed|ing)|go[ -]?live|data migration|onboard(?:ing|ed)|rollout|new branch setup|new site setup)\b|تنفيذ|تركيب|تثبيت|تنصيب|ترحيل البيانات|تشغيل فرع",
    "DEVELOPMENT": r"\b(?:software development|develop(?:ed|ing) (?:a |the )?(?:new )?(?:feature|module|api|integration)|(?:new|develop(?:ment of)?) api|code change|source code|bug fix(?:ed)? in (?:the )?code)\b|تطوير البرمجيات|تطوير ميزة|تعديل الكود|برمجة",
    "INVESTIGATION": r"\b(?:investigat\w+|diagnos(?:is|tic\w*|ed|ing)|root cause analysis|log analys[ie]s|performance analys[ie]s|problem analysis|reproduced the issue|(?:reviewed|checked|analy[sz]ed|examined) (?:the )?(?:application |server |error |system )?logs|traced (?:the )?(?:issue|error|request))\b|تحليل السجلات|تحليل السبب الجذري|التحقيق|تشخيص",
}
PATTERNS = {category: re.compile(pattern, re.IGNORECASE) for category, pattern in CATEGORIES.items()}
CHANGE_CATEGORIES = {"NEW_FEATURE": "IMPLEMENTATION", "UPDATE_EXISTING_FEATURE": "CUSTOMIZATION"}


def tags(value):
    normalized = re.sub(r"[\u064b-\u065f\u0670]", "", value or "").casefold()
    normalized = normalized.translate(str.maketrans("أإآى", "اااي"))
    return {category for category, pattern in PATTERNS.items() if pattern.search(normalized)}


def classify(row, completed_services):
    if row.escalation_parent_ticket_id and row.routed_department_id:
        return "DEVELOPMENT", "departmental escalation work"
    if row.request_kind in CHANGE_CATEGORIES:
        return CHANGE_CATEGORIES[row.request_kind], "governed change request scope"
    completed = set().union(*(tags(label) for label in completed_services))
    if len(completed) == 1:
        return completed.pop(), "recorded resolution service"
    if len(completed) > 1:
        return "SUPPORT", "resolution services imply multiple categories"
    scores = Counter()
    evidence = defaultdict(list)
    fields = (
        (row.service_name, 6, "assigned service"),
        (row.category_name or row.category, 5, "ticket category"),
        (row.type_name, 5, "ticket type"),
        (row.resolution_summary, 5, "resolution summary"),
        (row.subject, 4, "ticket subject"),
        (row.description, 1, "ticket description"),
    )
    for value, weight, source in fields:
        for category in tags(value):
            scores[category] += weight
            if weight > 1:
                evidence[category].append(source)
    if not scores:
        return "SUPPORT", "no category-specific evidence"
    ranking = scores.most_common(2)
    category, score = ranking[0]
    if score < 4 or (len(ranking) > 1 and score - ranking[1][1] < 3):
        return "SUPPORT", "insufficient or competing category evidence"
    return category, ", ".join(evidence[category])


def run(db, apply):
    logs = Table("ticket_worklogs", MetaData(), autoload_with=db.connection(), resolve_fks=False)
    imported = or_(*(logs.c.notes.startswith(prefix) for prefix in HISTORICAL_WORKLOG_PREFIXES))
    candidate = (logs.c.status == "APPROVED") & logs.c.work_category.is_(None) & imported
    relevant_tickets = select(logs.c.ticket_id).where(candidate)
    completed_services = defaultdict(list)
    for ticket_id, name in db.execute(select(
        TicketResolutionService.ticket_id, ServiceCatalogItem.name,
    ).join(ServiceCatalogItem, ServiceCatalogItem.id == TicketResolutionService.service_id)
      .where(TicketResolutionService.ticket_id.in_(relevant_tickets))):
        completed_services[ticket_id].append(name)
    selected = db.execute(select(
        logs.c.id, logs.c.duration_minutes, Ticket.id.label("ticket_id"), Ticket.client_id,
        Ticket.escalation_parent_ticket_id, Ticket.routed_department_id, Ticket.category,
        Ticket.resolution_summary, Ticket.subject, Ticket.description,
        TicketCategory.name.label("category_name"), TicketType.name.label("type_name"),
        ServiceCatalogItem.name.label("service_name"), ChangeRequestDetail.request_kind,
    ).select_from(logs).join(Ticket, Ticket.id == logs.c.ticket_id)
      .join(TicketType, TicketType.id == Ticket.ticket_type_id)
      .outerjoin(TicketCategory, TicketCategory.id == Ticket.category_id)
      .outerjoin(ServiceCatalogItem, ServiceCatalogItem.id == Ticket.service_id)
      .outerjoin(ChangeRequestDetail, ChangeRequestDetail.ticket_id == Ticket.id)
      .where(candidate))
    all_minutes, cairo_minutes, counts = Counter(), Counter(), Counter()
    decisions = {}
    updates = defaultdict(list)
    audit = []
    now = server_now()
    for row in selected:
        if row.ticket_id not in decisions:
            decisions[row.ticket_id] = classify(row, completed_services[row.ticket_id])
        category, evidence = decisions[row.ticket_id]
        all_minutes[category] += row.duration_minutes
        counts[category] += 1
        if row.client_id == 193:
            cairo_minutes[category] += row.duration_minutes
        if category != "SUPPORT":
            updates[category].append(row.id)
            audit.append(dict(
                entity_type="TicketWorklog", entity_id=str(row.id),
                action="ticket.worklog.historical_category_classified",
                reason=f"Historical worklog classification from {evidence}.",
                old_values_json=json.dumps({"work_category": None}),
                new_values_json=json.dumps({"work_category": category, "ticket_id": row.ticket_id}),
                created_at=now,
            ))
    if apply:
        for category, ids in updates.items():
            for offset in range(0, len(ids), 400):
                batch = ids[offset:offset + 400]
                count = db.execute(logs.update().where(candidate, logs.c.id.in_(batch)).values(
                    work_category=category, version=logs.c.version + 1, updated_at=now,
                )).rowcount
                if count != len(batch):
                    raise RuntimeError("Worklogs changed during classification. The transaction was rolled back.")
        for offset in range(0, len(audit), 500):
            db.execute(AuditLog.__table__.insert(), audit[offset:offset + 500])
    return dict(worklogs=counts, minutes=all_minutes, cairo_scan_minutes=cairo_minutes, categorized=len(audit))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--iis-backend", type=Path, required=True)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    from supporthub_runtime import load_web_config_environment

    load_web_config_environment(args.iis_backend)
    from app.db.session import engine, refresh_server_clock

    if engine.url.host not in {"localhost", "127.0.0.1", "::1"} or engine.url.database != "MillensysSupportHub":
        raise RuntimeError("Expected the local Support Hub SQL Server database.")
    database = engine.execution_options(isolation_level="SERIALIZABLE") if args.apply else engine
    with Session(database) as db, db.begin():
        refresh_server_clock(db)
        if args.apply:
            lock_number_allocation(db, "SupportHub.HistoricalTicketWorklogs")
        before = working_hours_for_period(db, 193, 2026, date(2026, 1, 1), date(2026, 12, 12))
        report = run(db, args.apply)
        after = working_hours_for_period(db, 193, 2026, date(2026, 1, 1), date(2026, 12, 12))
        if before["total_minutes"] != after["total_minutes"]:
            raise RuntimeError("Classification unexpectedly changed Cairo Scan's overall total.")
    print(json.dumps({
        "mode": "applied" if args.apply else "preview", **report,
        "cairo_scan_2026_through_december_12": {"categories": after["categories"], "total_minutes": after["total_minutes"]},
    }, indent=2))


if __name__ == "__main__":
    main()
