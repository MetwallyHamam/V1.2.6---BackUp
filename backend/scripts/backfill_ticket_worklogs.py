"""Backfill reviewable worklog estimates from completed ticket progress intervals."""

import argparse
import json
from bisect import bisect_left
from collections import Counter, defaultdict
from datetime import UTC, datetime, timedelta
from math import ceil
from pathlib import Path
from statistics import median

from sqlalchemy import MetaData, Table, func, inspect, select, true
from sqlalchemy.orm import Session

from app.core.clock import as_server_time, server_now
from app.modules.configuration.models import SiteSetting
from app.modules.iam.models import AuditLog, User
from app.modules.projects.numbering import lock_number_allocation
from app.modules.tickets.models import (
    Ticket,
    TicketAssignmentHistory,
    TicketStatus,
    TicketStatusHistory,
    TicketWorklog,
    TicketWorkSession,
)

CAP = timedelta(hours=2)


def instant(value: datetime) -> datetime:
    return as_server_time(value).astimezone(UTC)


def collect(
    db: Session, *, tracked: bool, recover_partial: bool = False, nearest_estimates: bool = False,
    resolved_only: bool = False, transfers: list | None = None,
) -> tuple[list[dict], Counter]:
    stats = Counter()
    stats["tickets_scanned"] = db.scalar(select(func.count(Ticket.id))) or 0
    has_worklog = select(TicketWorklog.id).where(TicketWorklog.ticket_id == Ticket.id).exists()
    stats["tickets_with_worklogs"] = db.scalar(select(func.count(Ticket.id)).where(has_worklog)) or 0
    eligible = select(
        Ticket.id, Ticket.assigned_user_id, Ticket.closed_at, Ticket.resolved_at,
        Ticket.progress_started_at, Ticket.created_at, Ticket.ticket_type_id,
    ).join(
        TicketStatus, TicketStatus.id == Ticket.status_id,
    ).where(TicketStatus.code.in_(("RESOLVED",) if resolved_only else ("RESOLVED", "CLOSED")), ~has_worklog)
    if tracked:
        eligible = eligible.where(~select(TicketWorkSession.id).where(
            TicketWorkSession.ticket_id == Ticket.id,
        ).exists())
    tickets = {item.id: item for item in db.execute(eligible)}
    stats["eligible_final_tickets_without_worklogs"] = len(tickets)
    ticket_ids = eligible.with_only_columns(Ticket.id).subquery()
    assignments = defaultdict(list)
    for ticket_id, owner, at in db.execute(select(
        TicketAssignmentHistory.ticket_id, TicketAssignmentHistory.assigned_user_id,
        TicketAssignmentHistory.created_at,
    ).where(TicketAssignmentHistory.ticket_id.in_(select(ticket_ids.c.id)))
      .order_by(TicketAssignmentHistory.ticket_id, TicketAssignmentHistory.created_at, TicketAssignmentHistory.id)):
        assignments[ticket_id].append((instant(at), owner))
    employees = set(db.scalars(select(User.id).where(
        User.user_type == "EMPLOYEE", User.is_active == true(), User.username_normalized != "support",
    )))
    shared_owner = db.get(SiteSetting, "default_assignee_user_id")
    if shared_owner and shared_owner.value.isdecimal():
        employees.discard(int(shared_owner.value))
    history_rows = db.execute(select(
        TicketStatusHistory.ticket_id, TicketStatusHistory.id, TicketStatusHistory.changed_by_user_id,
        TicketStatusHistory.created_at, TicketStatus.code,
    ).join(TicketStatus, TicketStatus.id == TicketStatusHistory.to_status_id)
      .where(TicketStatusHistory.ticket_id.in_(select(ticket_ids.c.id)))
      .order_by(TicketStatusHistory.ticket_id, TicketStatusHistory.created_at, TicketStatusHistory.id))
    candidates = []
    logged_progress = set()
    fallback_events = defaultdict(list)
    final_actors = {}
    previous = None
    now = instant(server_now())

    def add_interval(progress, end, end_source):
        ticket_id, history_id, actor_id, entered, _ = progress
        ticket = tickets[ticket_id]
        started = instant(entered)
        if end is None or started >= end or end > now:
            return
        changes = assignments[ticket_id]
        preceding = [owner for at, owner in changes if at <= started]
        owner = preceding[-1] if preceding else ticket.assigned_user_id if not changes else None
        if owner not in employees or (actor_id is not None and owner != actor_id):
            return
        changed = next((at for at, assignee in changes if started < at < end and assignee != owner), end)
        end = min(end, changed, started + CAP)
        if end - started >= timedelta(minutes=1):
            candidates.append((owner, started, end, ticket_id, history_id, end_source))

    def finish_latest(progress):
        ticket = tickets[progress.ticket_id]
        finished = ticket.closed_at or ticket.resolved_at
        if finished is not None:
            add_interval(progress, instant(finished), "completion date" if ticket.closed_at else "resolution date")

    for row in history_rows:
        if row.code in {"RESOLVED", "CLOSED"} and row.changed_by_user_id in employees:
            final_actors[row.ticket_id] = row.changed_by_user_id
        if row.code == "IN_PROGRESS":
            logged_progress.add(row.ticket_id)
        ticket = tickets[row.ticket_id]
        if ticket.progress_started_at is not None and instant(row.created_at) > instant(ticket.progress_started_at):
            fallback_events[row.ticket_id].append(instant(row.created_at))
        if previous is not None and previous.code == "IN_PROGRESS":
            if previous.ticket_id != row.ticket_id:
                finish_latest(previous)
            else:
                add_interval(previous, instant(row.created_at), "status transition")
        previous = row
    if previous is not None and previous.code == "IN_PROGRESS":
        finish_latest(previous)
    for ticket_id, ticket in tickets.items():
        if ticket_id in logged_progress or ticket.progress_started_at is None:
            continue
        finished = ticket.closed_at or ticket.resolved_at
        if finished is None:
            continue
        end = instant(finished)
        earlier_event = min(fallback_events[ticket_id], default=end)
        add_interval(
            (ticket_id, None, None, ticket.progress_started_at, "IN_PROGRESS"),
            min(end, earlier_event),
            "status transition" if earlier_event < end else "completion date" if ticket.closed_at else "resolution date",
        )

    occupied = defaultdict(list)
    for owner, start, end in db.execute(select(
        TicketWorklog.user_id, TicketWorklog.started_at, TicketWorklog.ended_at,
    ).where(TicketWorklog.status != "REJECTED")):
        occupied[owner].append((instant(start), instant(end)))
    for intervals in occupied.values():
        intervals.sort()
        merged = []
        for start, end in intervals:
            if merged and start <= merged[-1][1]:
                merged[-1] = (merged[-1][0], max(end, merged[-1][1]))
            else:
                merged.append((start, end))
        intervals[:] = merged
    rows = []
    for owner, start, end, ticket_id, history_id, end_source in sorted(candidates):
        intervals = occupied[owner]
        index = bisect_left(intervals, (start, end))
        overlap = (index and intervals[index - 1][1] > start) or (
            index < len(intervals) and intervals[index][0] < end
        )
        if overlap and recover_partial:
            cursor = max(start, intervals[index - 1][1]) if index else start
            available = []
            for occupied_start, occupied_end in intervals[index:]:
                if occupied_start >= end:
                    break
                if cursor < occupied_start:
                    available.append((cursor, occupied_start))
                cursor = max(cursor, occupied_end)
            if cursor < end:
                available.append((cursor, end))
            if available:
                start, end = max(available, key=lambda interval: interval[1] - interval[0])
                if end - start >= timedelta(minutes=1):
                    index = bisect_left(intervals, (start, end))
                    overlap = False
                    stats["intervals_recovered_after_excluding_overlap"] += 1
        if overlap:
            stats["intervals_skipped_for_overlap"] += 1
            continue
        intervals.insert(index, (start, end))
        minutes = int((end - start).total_seconds() // 60)
        rows.append(dict(
            ticket_id=ticket_id, user_id=owner, started_at=as_server_time(start),
            ended_at=as_server_time(end), duration_minutes=minutes, status="DRAFT", version=1,
            work_category=None, created_at=server_now(), updated_at=server_now(),
            notes=f"Historical estimate from {'ticket progress history #' + str(history_id) if history_id else 'recorded progress start'} "
                  f"(end: {end_source}). "
                  "Review and correct before submitting. Limited to two hours per interval.",
        ))
        stats[f"intervals_from_{end_source.replace(' ', '_')}"] += 1
        stats["estimated_minutes"] += minutes
    if nearest_estimates:
        add_nearest_estimates(
            db, tickets, employees, assignments, final_actors, occupied, rows, stats, now,
            full_lifetime=resolved_only, transfers=transfers,
        )
    stats["draft_worklogs"] = len(rows)
    stats["tickets_with_new_drafts"] = len({row["ticket_id"] for row in rows})
    stats["eligible_tickets_without_generated_drafts"] = len(tickets) - stats["tickets_with_new_drafts"]
    return rows, stats


def add_nearest_estimates(
    db, tickets, employees, assignments, final_actors, occupied, rows, stats, now, *,
    full_lifetime=False, transfers=None,
):
    """Fit conservative peer-duration estimates into unoccupied time before resolution."""
    peer_durations = defaultdict(list)
    type_durations = defaultdict(list)
    owner_durations = defaultdict(list)
    for owner, kind, minutes in db.execute(
        select(TicketWorklog.user_id, Ticket.ticket_type_id, TicketWorklog.duration_minutes)
        .join(Ticket, Ticket.id == TicketWorklog.ticket_id)
        .where(TicketWorklog.status != "REJECTED", ~TicketWorklog.notes.like("Historical comparison estimate%"))
    ):
        peer_durations[owner, kind].append(minutes)
        type_durations[kind].append(minutes)
        owner_durations[owner].append(minutes)
    donors = defaultdict(list)
    reserved = defaultdict(list)
    if transfers is not None:
        for row in db.execute(select(
            TicketWorklog.id, TicketWorklog.ticket_id, TicketWorklog.user_id, TicketWorklog.started_at,
            TicketWorklog.ended_at, TicketWorklog.duration_minutes, TicketWorklog.notes,
            TicketWorklog.work_category,
        ).where(
            TicketWorklog.status == "DRAFT", TicketWorklog.version == 1,
            TicketWorklog.duration_minutes >= 2,
            TicketWorklog.notes.like("Historical estimate from %")
            | TicketWorklog.notes.like("Historical comparison estimate.%")
            | TicketWorklog.notes.like("Historical comparison estimate split from draft worklog %"),
        )):
            donors[row.user_id].append(row)
    included = {row["ticket_id"] for row in rows}
    ordered = sorted(
        (ticket for ticket in tickets.values() if ticket.id not in included),
        key=lambda ticket: (instant(ticket.closed_at or ticket.resolved_at or ticket.created_at), ticket.id),
    )
    for ticket in ordered:
        finished = ticket.closed_at or ticket.resolved_at
        if not finished:
            stats["nearest_missing_finish"] += 1
            continue
        finish = instant(finished)
        owner = next((assignee for at, assignee in reversed(assignments[ticket.id]) if at <= finish),
                     ticket.assigned_user_id if not assignments[ticket.id] else None)
        if owner not in employees:
            owner = final_actors.get(ticket.id)
        if owner is None:
            stats["nearest_missing_employee"] += 1
            continue
        minimum = instant(ticket.created_at)
        if not full_lifetime:
            minimum = max(minimum, finish - timedelta(days=7))
        durations = peer_durations[owner, ticket.ticket_type_id]
        if len(durations) < 3:
            durations = type_durations[ticket.ticket_type_id]
        if not durations and full_lifetime:
            durations = owner_durations[owner]
        if not durations:
            stats["nearest_missing_comparable_duration"] += 1
            continue
        target = max(1, min(15, int(median(durations))))
        intervals = occupied[owner]
        end = min(finish, now)
        index = bisect_left(intervals, (end, end))
        while end > minimum:
            previous_start, previous_end = intervals[index - 1] if index else (minimum, minimum)
            start = max(minimum, previous_end, end - timedelta(minutes=target))
            if end - start >= timedelta(minutes=1):
                break
            if not index:
                end = minimum
                break
            end = min(end, previous_start)
            index -= 1
        if end <= minimum:
            transfer = find_draft_transfer(donors[owner], reserved, minimum, min(finish, now), target)
            if transfer is None or transfers is None:
                stats["nearest_no_free_minute"] += 1
                if finish - minimum < timedelta(minutes=1):
                    stats["nearest_lifetime_under_one_minute"] += 1
                continue
            donor, start, end = transfer
            reserved[donor.id].append((start, end))
            transfers.append((donor, ticket.id, start, end))
            stats["draft_intervals_split"] += 1
            stats["reallocated_minutes"] += int((end - start).total_seconds() // 60)
            notes = (
                f"Historical comparison estimate split from draft worklog #{donor.id}. "
                "This reallocates the same engineer's estimated minutes. Verify before submitting."
            )
        else:
            intervals.insert(index, (start, end))
            notes = (
                "Historical comparison estimate. Duration based on comparable worklogs, capped at 15 minutes. "
                "Time placed in a free interval before resolution. Verify both time and duration before submitting."
            )
        minutes = int((end - start).total_seconds() // 60)
        recorded = server_now()
        rows.append(dict(
            ticket_id=ticket.id, user_id=owner, started_at=as_server_time(start),
            ended_at=as_server_time(end), duration_minutes=minutes, status="DRAFT", version=1,
            work_category=None, created_at=recorded, updated_at=recorded,
            notes=notes,
        ))
        stats["nearest_draft_worklogs"] += 1
        stats["estimated_minutes"] += minutes


def find_draft_transfer(donors, reserved, earliest, latest, target):
    choices = []
    for donor in donors:
        start, end = instant(donor.started_at), instant(donor.ended_at)
        if donor.duration_minutes != int((end - start).total_seconds() // 60):
            continue
        earliest_offset = max(0, ceil((earliest - start).total_seconds() / 60))
        latest_offset = min(donor.duration_minutes, int((min(latest, end) - start).total_seconds() // 60))
        prior = sorted(reserved.get(donor.id, ()))
        remaining = donor.duration_minutes - sum(
            int((finished - began).total_seconds() // 60) for began, finished in prior
        )
        available_before = start
        for occupied_start, occupied_end in [*prior, (end, end)]:
            low = max(earliest_offset, int((available_before - start).total_seconds() // 60))
            high = min(latest_offset, int((occupied_start - start).total_seconds() // 60))
            minutes = min(target, max(1, remaining // 2), remaining - 1, high - low)
            if minutes >= 1:
                finish = start + timedelta(minutes=high)
                choices.append((finish, minutes, donor.id, donor))
            available_before = occupied_end
        if not prior:
            minute = timedelta(minutes=1)
            remainder = (end - start) % minute
            # A cut on the donor's minute grid, or within its fractional remainder,
            # preserves the sum of the rounded fragment durations.
            candidate_start = max(earliest, start)
            phase = (candidate_start - start) % minute
            candidate_start += minute - phase if phase > remainder else timedelta()
            if candidate_start + minute <= min(latest, end):
                before = int((candidate_start - start).total_seconds() // 60)
                after = int((end - candidate_start - minute).total_seconds() // 60)
                if before + after + 1 == donor.duration_minutes:
                    choices.append((candidate_start + minute, 1, donor.id, donor))
    if not choices:
        return None
    finish, minutes, _, donor = max(choices)
    return donor, finish - timedelta(minutes=minutes), finish


def apply_draft_transfers(db, target, transfers, has_automatic):
    grouped = defaultdict(list)
    for donor, ticket_id, start, end in transfers:
        grouped[donor.id].append((start, end, donor, ticket_id))
    for items in grouped.values():
        donor = items[0][2]
        fragments = []
        transferred = 0
        cursor = instant(donor.started_at)
        for start, end, _, _ in sorted(items):
            if start > cursor:
                fragments.append((cursor, start, int((start - cursor).total_seconds() // 60)))
            transferred += int((end - start).total_seconds() // 60)
            cursor = end
        end = instant(donor.ended_at)
        if end - cursor >= timedelta(minutes=1):
            fragments.append((cursor, end, int((end - cursor).total_seconds() // 60)))
        if sum(minutes for _, _, minutes in fragments) + transferred != donor.duration_minutes:
            raise RuntimeError("Worklog split would alter the engineer’s total estimated minutes.")
        note = f"Historical draft estimate adjusted. {transferred} minutes were reallocated to other tickets."
        began, finished, minutes = fragments[0]
        updated = db.execute(target.update().where(
            target.c.id == donor.id, target.c.status == "DRAFT", target.c.version == 1,
        ).values(
            started_at=as_server_time(began), ended_at=as_server_time(finished), duration_minutes=minutes,
            notes=note, updated_at=server_now(), version=2,
        ))
        if updated.rowcount != 1:
            raise RuntimeError(f"Draft worklog {donor.id} changed during the backfill.")
        for began, finished, minutes in fragments[1:]:
            remainder = dict(
                ticket_id=donor.ticket_id, user_id=donor.user_id, started_at=as_server_time(began),
                ended_at=as_server_time(finished), duration_minutes=minutes, status="DRAFT",
                work_category=donor.work_category, notes=note, version=1,
                created_at=server_now(), updated_at=server_now(),
            )
            if has_automatic:
                remainder["is_automatic"] = False
            db.execute(target.insert(), remainder)
        db.add(AuditLog(
            entity_type="TicketWorklog", entity_id=str(donor.id),
            action="ticket.worklog.historical_estimate_reallocated",
            old_values_json=json.dumps({
                "started_at": donor.started_at, "ended_at": donor.ended_at,
                "duration_minutes": donor.duration_minutes, "notes": donor.notes,
            }, default=str),
            new_values_json=json.dumps({
                "ticket_ids": [item[3] for item in items], "reallocated_minutes": transferred,
            }),
        ))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--iis-backend", type=Path, required=True)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--recover-partial", action="store_true")
    parser.add_argument("--nearest-estimates", action="store_true")
    parser.add_argument("--resolved-only", action="store_true")
    parser.add_argument("--split-untouched-drafts", action="store_true")
    args = parser.parse_args()
    from supporthub_runtime import load_web_config_environment

    load_web_config_environment(args.iis_backend)
    from app.db.session import engine, refresh_server_clock

    if engine.url.host not in {"localhost", "127.0.0.1", "::1"} or engine.url.database != "MillensysSupportHub":
        raise RuntimeError("Expected the local Support Hub SQL Server database.")
    database = engine.execution_options(isolation_level="SERIALIZABLE") if args.apply else engine
    with Session(database) as db, db.begin():
        refresh_server_clock(db)
        schema = inspect(db.connection())
        has_automatic = any(col["name"] == "is_automatic" for col in schema.get_columns("ticket_worklogs"))
        if args.apply:
            lock_number_allocation(db, "SupportHub.HistoricalTicketWorklogs")
        transfers = [] if args.split_untouched_drafts else None
        rows, stats = collect(
            db, tracked=schema.has_table("ticket_work_sessions"), recover_partial=args.recover_partial,
            nearest_estimates=args.nearest_estimates,
            resolved_only=args.resolved_only,
            transfers=transfers,
        )
        if args.apply and rows:
            target = Table("ticket_worklogs", MetaData(), autoload_with=db.connection(), resolve_fks=False)
            apply_draft_transfers(db, target, transfers or [], has_automatic)
            if has_automatic:
                for row in rows:
                    row["is_automatic"] = False
            for offset in range(0, len(rows), 500):
                db.execute(target.insert(), rows[offset:offset + 500])
            db.add(AuditLog(
                entity_type="TicketWorklogBackfill", entity_id="historical-progress-v1",
                action="ticket.worklog.historical_backfill",
                new_values_json=json.dumps(stats),
            ))
    print(json.dumps({"mode": "applied" if args.apply else "preview", **stats}, indent=2))


if __name__ == "__main__":
    main()
