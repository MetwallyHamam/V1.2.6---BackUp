from datetime import date, datetime, time, timedelta
from typing import TypedDict

from sqlalchemy import and_, case, func, or_, select, union
from sqlalchemy.orm import Session, aliased

from app.core.clock import as_server_time, server_timezone, server_today
from app.core.exceptions import ConflictError
from app.modules.clients.models import ClientWorkActivity
from app.modules.clients.schemas import WorkCategory
from app.modules.internal_operations.models import InternalOperation, InternalOperationAssignee
from app.modules.service_management.models import ChangeRequestDetail
from app.modules.tickets.service import CHANGE_DEVELOPMENT_SOURCE
from app.modules.tickets.models import Ticket, TicketType, TicketWorklog
from app.modules.uat.models import DeploymentPlan, DeploymentStep, UatCycle, UatCycleTest, UatTestAttempt
from app.modules.work_assignments.models import WorkAssignment, WorkAssignmentClient, WorkAssignmentLink

MONTHLY_ALLOCATION_PREFIX = "monthly-allocation:"
ALLOCATION_TICKET_SEPARATOR = ":ticket:"
HISTORICAL_WORKLOG_PREFIXES = (
    "Historical estimate from ", "Historical comparison estimate", "Historical draft estimate adjusted.",
)
WORKING_HOUR_SOURCES = {
    "TICKET_WORKLOGS": "Approved ticket and change request worklogs",
    "OPERATIONS": "Completed client operations",
    "WORK_ASSIGNMENTS": "Work assignments",
    "DEPLOYMENTS": "Deployment time",
    "UAT": "Internal UAT time",
    "MANUAL": "Manual activities",
    "HISTORICAL": "Confirmed historical totals",
    "ESTIMATED": "Estimated monthly allocations",
}
CHANGE_CATEGORIES = {"NEW_FEATURE": "IMPLEMENTATION", "UPDATE_EXISTING_FEATURE": "CUSTOMIZATION"}
WorkingHourCategory = WorkCategory
WORKING_HOUR_CATEGORIES: tuple[WorkingHourCategory, ...] = (
    "SUPPORT", "MEETINGS", "CUSTOMIZATION", "IMPLEMENTATION", "DEVELOPMENT", "INVESTIGATION",
)
DEPARTMENT_HELP_CATEGORY = case(
    (and_(Ticket.escalation_parent_ticket_id.is_not(None), Ticket.routed_department_id.is_not(None)),
     "DEVELOPMENT"),
)

class WorkingHourEntry(TypedDict):
    category: str
    source: str
    minutes: int
    work_date: date | None
    reference: str | None
    description: str | None
    ticket_id: int | None


def working_hours_for_period(
    db: Session, client_id: int, year: int, date_from: date | None, date_to: date | None, *,
    detail_category: WorkingHourCategory | None = None, portal: bool = False, include_entries: bool = False,
) -> dict[str, object]:
    if date_from is None and date_to is None:
        return client_working_hours(
            db, client_id, year, detail_category=detail_category, portal=portal, include_entries=include_entries,
        )
    if (date_from is None or date_to is None or date_to < date_from
        or date_from.year < 1900 or date_to.year > 9998):
        raise ConflictError("INVALID_WORKING_HOURS_PERIOD", "Enter a valid start and end date.")
    totals = dict.fromkeys(WORKING_HOUR_CATEGORIES, 0)
    sources = dict.fromkeys(WORKING_HOUR_SOURCES, 0)
    historical = False
    estimated = False
    change_request_minutes = 0
    excluded = []
    entries: list[WorkingHourEntry] = []
    for selected_year in range(date_from.year, min(date_to.year, server_today().year) + 1):
        summary = client_working_hours(
            db, client_id, selected_year, start_date=date_from, end_date=date_to,
            detail_category=detail_category, portal=portal, include_entries=include_entries,
        )
        for category, minutes in summary["categories"].items():
            totals[category] += minutes
        for source, minutes in summary["sources"].items():
            sources[source] += minutes
        change_request_minutes += summary.get("change_request_minutes", 0)
        historical = historical or summary["historical"]
        estimated = estimated or summary["estimated"]
        if summary["historical_excluded_through"]:
            excluded.append(summary["historical_excluded_through"])
        entries.extend(summary.get("entries", []))
    result: dict[str, object] = {
        "date_from": date_from, "date_to": date_to, "categories": totals,
        "total_minutes": sum(totals.values()), "historical": historical, "estimated": estimated,
        "historical_excluded_through": excluded, "sources": sources,
        "change_request_minutes": change_request_minutes,
    }
    if detail_category is not None or include_entries:
        result["entries"] = sorted(entries, key=lambda entry: entry["work_date"] or date.min, reverse=True)
    return result


def pending_historical_worklogs(
    db: Session, client_id: int, date_from: date, date_to: date,
) -> dict[str, int]:
    start = datetime.combine(date_from, time.min, server_timezone())
    end = datetime.combine(date_to + timedelta(days=1), time.min, server_timezone())
    rows = db.execute(select(
        TicketWorklog.started_at, TicketWorklog.ended_at, TicketWorklog.duration_minutes,
    ).select_from(TicketWorklog).join(Ticket, Ticket.id == TicketWorklog.ticket_id).where(
        Ticket.client_id == client_id, TicketWorklog.status.in_(("DRAFT", "SUBMITTED")),
        TicketWorklog.started_at < end, TicketWorklog.ended_at > start,
        or_(*(TicketWorklog.notes.startswith(prefix) for prefix in HISTORICAL_WORKLOG_PREFIXES)),
    ))
    total = count = 0
    for started, finished, minutes in rows:
        if as_server_time(started) < start or as_server_time(finished) > end:
            minutes = min(minutes, minutes_in_period(started, finished, start, end))
        if minutes > 0:
            count += 1
            total += minutes
    return {"minutes": total, "worklogs": count}


def client_working_hours(db: Session, client_id: int, year: int, *,
                         start_date: date | None = None, end_date: date | None = None,
                         detail_category: WorkingHourCategory | None = None, portal: bool = False,
                         include_entries: bool = False) -> dict:
    totals: dict[str, int] = dict.fromkeys(WORKING_HOUR_CATEGORIES, 0)
    sources = dict.fromkeys(WORKING_HOUR_SOURCES, 0)
    change_request_minutes = 0
    entries: list[WorkingHourEntry] = []

    def record(
        category: str, source: str, minutes: int, work_date: date | None,
        reference: str | None = None, description: str | None = None, ticket_id: int | None = None,
    ) -> None:
        totals[category] += minutes
        sources[source] += minutes
        if (include_entries or category == detail_category) and minutes > 0:
            entries.append({
                "category": category,
                "source": source, "minutes": minutes, "work_date": work_date,
                "reference": reference if not portal or ticket_id else None,
                "description": description if not portal else None,
                "ticket_id": ticket_id,
            })

    activities = list(db.scalars(select(ClientWorkActivity).where(
        ClientWorkActivity.client_id == client_id, ClientWorkActivity.year == year,
    )))
    activity_ticket_ids: dict[int, int] = {}
    if detail_category is not None or include_entries:
        for item in activities:
            if (not include_entries and item.category != detail_category) or not item.source_key.startswith(MONTHLY_ALLOCATION_PREFIX):
                continue
            _, separator, value = item.source_key.rpartition(ALLOCATION_TICKET_SEPARATOR)
            if separator and value.isascii() and value.isdecimal() and len(value) <= 18:
                activity_ticket_ids[item.id] = int(value)
    activity_tickets = {}
    if activity_ticket_ids:
        tickets = select(Ticket.id, Ticket.ticket_number).where(
            Ticket.client_id == client_id, Ticket.id.in_(set(activity_ticket_ids.values())),
        )
        if portal:
            tickets = tickets.where(Ticket.source_channel != CHANGE_DEVELOPMENT_SOURCE)
        activity_tickets = {ticket_id: number for ticket_id, number in db.execute(tickets)}
    year_start = date(year, 1, 1)
    year_end = date(year, 12, 31)
    first = max(year_start, start_date or year_start)
    last = min(year_end, end_date or year_end)
    imported_through = max((min(year_end, as_server_time(item.created_at).date())
                            for item in activities if item.work_date is None), default=None)
    allocated = any(item.source_key.startswith(MONTHLY_ALLOCATION_PREFIX) for item in activities)
    historical = not allocated and imported_through is not None and first == year_start and last >= imported_through
    estimated = False
    for item in activities:
        in_period = historical if item.work_date is None else first <= item.work_date <= last
        if in_period:
            is_estimate = item.source_key.startswith(MONTHLY_ALLOCATION_PREFIX)
            source = "ESTIMATED" if is_estimate else "HISTORICAL" if item.work_date is None else "MANUAL"
            ticket_id = activity_ticket_ids.get(item.id)
            reference = activity_tickets.get(ticket_id) if ticket_id is not None else None
            record(item.category, source, item.minutes, item.work_date, reference,
                   item.description, ticket_id if reference else None)
            estimated = estimated or is_estimate
    actual_from = max(first, imported_through + timedelta(days=1)) if imported_through else first
    if actual_from <= last:
        start = datetime.combine(actual_from, time.min, server_timezone())
        end = datetime.combine(last + timedelta(days=1), time.min, server_timezone())
        parent = aliased(Ticket)
        parent_type = aliased(TicketType)
        for (category, kind, help_category, change_request, minutes, started, finished,
             ticket_id, number, subject, channel, parent_id, parent_number, parent_channel) in db.execute(
            select(TicketWorklog.work_category, ChangeRequestDetail.request_kind,
                   DEPARTMENT_HELP_CATEGORY,
                   case((or_(TicketType.code == "CHANGE_REQUEST", parent_type.code == "CHANGE_REQUEST"), 1), else_=0),
                   TicketWorklog.duration_minutes,
                   TicketWorklog.started_at, TicketWorklog.ended_at, Ticket.id, Ticket.ticket_number,
                   Ticket.subject, Ticket.source_channel, parent.id, parent.ticket_number, parent.source_channel)
            .select_from(TicketWorklog).join(Ticket, Ticket.id == TicketWorklog.ticket_id)
            .join(TicketType, TicketType.id == Ticket.ticket_type_id)
            .outerjoin(parent, and_(parent.id == Ticket.escalation_parent_ticket_id, parent.client_id == client_id))
            .outerjoin(parent_type, parent_type.id == parent.ticket_type_id)
            .outerjoin(ChangeRequestDetail, ChangeRequestDetail.ticket_id == Ticket.id)
            .where(Ticket.client_id == client_id, TicketWorklog.status == "APPROVED",
                   TicketWorklog.started_at < end, TicketWorklog.ended_at > start)
        ):
            category = category or help_category or CHANGE_CATEGORIES.get(kind, "SUPPORT")
            if as_server_time(started) < start or as_server_time(finished) > end:
                minutes = min(minutes, minutes_in_period(started, finished, start, end))
            if portal and (channel == CHANGE_DEVELOPMENT_SOURCE or help_category):
                ticket_id, number = (parent_id, parent_number) if parent_channel != CHANGE_DEVELOPMENT_SOURCE else (None, None)
            record(category, "TICKET_WORKLOGS", minutes, max(start, as_server_time(started)).date(),
                   number, subject, ticket_id)
            if change_request:
                change_request_minutes += minutes

        task_date = func.coalesce(WorkAssignment.completed_at, WorkAssignment.started_at)
        operation_assignees = select(func.count()).select_from(InternalOperationAssignee).where(
            InternalOperationAssignee.operation_id == InternalOperation.id,
        ).scalar_subquery()
        for started, finished, assignees, operation_id, title, operation_type in db.execute(select(
            InternalOperation.starts_at, InternalOperation.ends_at, operation_assignees,
            InternalOperation.id, InternalOperation.title, InternalOperation.operation_type,
        ).where(
            InternalOperation.client_id == client_id, InternalOperation.status == "COMPLETED",
            InternalOperation.starts_at < end, InternalOperation.ends_at > start,
        )):
            minutes = minutes_in_period(started, finished, start, end) * max(1, assignees)
            category = "MEETINGS" if operation_type == "MEETING" else "SUPPORT"
            record(category, "OPERATIONS", minutes, max(start, as_server_time(started)).date(),
                   f"Operation #{operation_id}", title)

        explicit_clients = select(WorkAssignmentClient.assignment_id, WorkAssignmentClient.client_id)
        linked_clients = select(WorkAssignmentLink.assignment_id, Ticket.client_id).join(
            Ticket, Ticket.id == WorkAssignmentLink.target_id,
        ).where(
            WorkAssignmentLink.target_type == "TICKET",
            ~select(WorkAssignmentClient.id).where(
                WorkAssignmentClient.assignment_id == WorkAssignmentLink.assignment_id,
            ).exists(),
        )
        assignment_clients = union(explicit_clients, linked_clients).subquery()
        allocations = select(
            assignment_clients.c.assignment_id,
            assignment_clients.c.client_id,
            func.count().over(partition_by=assignment_clients.c.assignment_id).label("client_count"),
            func.row_number().over(
                partition_by=assignment_clients.c.assignment_id, order_by=assignment_clients.c.client_id,
            ).label("client_rank"),
        ).subquery()
        converted_worklog = select(TicketWorklog.id).where(
            TicketWorklog.ticket_id == WorkAssignment.kpi_source_id, TicketWorklog.status == "APPROVED",
            TicketWorklog.started_at < end, TicketWorklog.ended_at > start,
        ).exists()
        for minutes, client_count, client_rank, help_category, performed_at, assignment_id, title in db.execute(
            select(WorkAssignment.actual_minutes, allocations.c.client_count, allocations.c.client_rank,
                   DEPARTMENT_HELP_CATEGORY, task_date, WorkAssignment.id, WorkAssignment.title)
            .join(allocations, allocations.c.assignment_id == WorkAssignment.id)
            .outerjoin(Ticket, (WorkAssignment.kpi_source_type == "TICKET")
                       & (Ticket.id == WorkAssignment.kpi_source_id))
            .where(allocations.c.client_id == client_id, WorkAssignment.actual_minutes > 0,
                   WorkAssignment.activity_classification == "EXTERNAL", WorkAssignment.cancelled_at.is_(None),
                   or_(WorkAssignment.kpi_source_type != "TICKET", ~converted_worklog),
                   task_date >= start, task_date < end)
        ):
            share, remainder = divmod(minutes, client_count)
            record(help_category or "SUPPORT", "WORK_ASSIGNMENTS", share + (client_rank <= remainder),
                   as_server_time(performed_at).date(), f"Assignment #{assignment_id}", title)

        timed_step = select(DeploymentStep.id).where(
            DeploymentStep.plan_id == DeploymentPlan.id,
            DeploymentStep.actual_finished_at > DeploymentStep.actual_started_at,
        ).exists()
        # Count completed step intervals, with the actual plan interval as fallback.
        for started, finished, code, name in db.execute(
            select(DeploymentStep.actual_started_at, DeploymentStep.actual_finished_at,
                   DeploymentPlan.code, DeploymentStep.title)
            .join(DeploymentPlan, DeploymentPlan.id == DeploymentStep.plan_id)
            .where(DeploymentPlan.client_id == client_id, DeploymentStep.actual_started_at < end,
                   DeploymentStep.actual_finished_at > start).union_all(
                select(DeploymentPlan.actual_started_at, DeploymentPlan.actual_finished_at,
                       DeploymentPlan.code, DeploymentPlan.name).where(
                    DeploymentPlan.client_id == client_id, DeploymentPlan.actual_started_at < end,
                    DeploymentPlan.actual_finished_at > start, ~timed_step,
                )
            )
        ):
            minutes = minutes_in_period(started, finished, start, end)
            record("SUPPORT", "DEPLOYMENTS", minutes, max(start, as_server_time(started)).date(), code, name)

        for code, title, tested_at, minutes in db.execute(
            select(UatCycle.code, UatCycle.title, UatTestAttempt.tested_at,
                   UatTestAttempt.work_minutes).select_from(UatTestAttempt)
            .join(UatCycleTest, UatCycleTest.id == UatTestAttempt.cycle_test_id)
            .join(UatCycle, UatCycle.id == UatCycleTest.cycle_id)
            .where(UatCycle.client_id == client_id, UatTestAttempt.execution_source == "INTERNAL",
                   UatTestAttempt.tested_at >= start, UatTestAttempt.tested_at < end)
        ):
            record("IMPLEMENTATION", "UAT", minutes or 0, as_server_time(tested_at).date(), code, title)

    result = {
        "year": year, "total_minutes": sum(totals.values()), "categories": totals,
        "historical": historical,
    }
    if start_date is not None:
        result["sources"] = sources
        result["estimated"] = estimated
        result["historical_excluded_through"] = (
            imported_through if imported_through and not allocated and not historical and first <= imported_through else None
        )
    result["change_request_minutes"] = change_request_minutes
    if detail_category is not None or include_entries:
        result["entries"] = sorted(entries, key=lambda entry: entry["work_date"] or date.min, reverse=True)
    return result


def minutes_in_period(started: datetime, finished: datetime, start: datetime, end: datetime) -> int:
    seconds = (min(as_server_time(finished), end) - max(as_server_time(started), start)).total_seconds()
    return max(0, round(seconds / 60))
