"""Backfill first-response SLA clocks from the first recorded assignment."""

import argparse
import os
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree

from sqlalchemy import func, select, update
from sqlalchemy.orm import aliased

from app.core.clock import as_server_time
from app.modules.contracts.models import BusinessCalendar, Contract, SlaPolicy, TicketSlaClock
from app.modules.contracts.service import (
    calculate_due_at,
    calculate_working_minutes,
    resolve_product_scoped_sla_target,
)
from app.modules.tickets.inquiry import inquiry_sla_exempt
from app.modules.tickets.models import Ticket, TicketAssignmentHistory, TicketStatus, TicketType

BACKFILL_REASON = "ASSIGNMENT_RESPONSE_BACKFILL"


def backfill(db, *, apply):
    assignment = (
        select(func.min(TicketAssignmentHistory.created_at))
        .where(
            TicketAssignmentHistory.ticket_id == Ticket.id,
            TicketAssignmentHistory.assigned_user_id.is_not(None),
        )
        .correlate(Ticket)
        .scalar_subquery()
    )
    resolution = aliased(TicketSlaClock)
    candidates = db.execute(
        select(Ticket, TicketSlaClock, resolution, assignment.label("assigned_at"))
        .join(TicketStatus, TicketStatus.id == Ticket.status_id)
        .join(TicketType, TicketType.id == Ticket.ticket_type_id)
        .outerjoin(
            TicketSlaClock,
            (TicketSlaClock.ticket_id == Ticket.id) & (TicketSlaClock.clock_type == "FIRST_RESPONSE"),
        )
        .outerjoin(
            resolution, (resolution.ticket_id == Ticket.id) & (resolution.clock_type == "RESOLUTION")
        )
        .where(
            TicketStatus.code.in_(("RESOLVED", "CLOSED")),
            Ticket.archived_at.is_(None),
            TicketType.code != "CHANGE_REQUEST",
            ~inquiry_sla_exempt(Ticket.id),
            TicketSlaClock.completed_at.is_(None),
        )
        .order_by(Ticket.id)
    ).all()
    counts = Counter()
    for ticket, clock, resolution_clock, assigned_at in candidates:
        if assigned_at is None and ticket.source_channel == "ITOP_IMPORT":
            # The iTop importer stores the source assignment date here even without an engineer.
            assigned_at = ticket.progress_started_at
        if assigned_at is None:
            counts["Missing assignment date"] += 1
            continue
        start = as_server_time(ticket.created_at)
        end = as_server_time(assigned_at)
        if end < start or any(
            end > as_server_time(value) for value in (ticket.resolved_at, ticket.closed_at)
            if value is not None
        ):
            counts["Assignment outside ticket lifetime"] += 1
            continue

        snapshot = clock if clock is not None else resolution_clock
        contract = db.get(Contract, ticket.contract_id) if ticket.contract_id else None
        if snapshot is not None:
            policy = db.get(SlaPolicy, snapshot.policy_id)
        elif contract is not None and not contract.has_sla:
            counts["Contract has no SLA"] += 1
            continue
        elif contract is not None and contract.sla_policy_id is not None:
            policy = db.get(SlaPolicy, contract.sla_policy_id)
        else:
            policy = db.scalar(select(SlaPolicy).where(
                SlaPolicy.code == "DEFAULT_SUPPORT", SlaPolicy.is_active.in_([True]),
            ))
        if policy is None:
            counts["Missing SLA policy"] += 1
            continue
        calendar_id = (snapshot.calendar_id if snapshot is not None else None) or policy.calendar_id
        if not calendar_id or db.get(BusinessCalendar, calendar_id) is None:
            counts["Missing business calendar"] += 1
            continue

        if clock is None:
            target, _ = resolve_product_scoped_sla_target(
                db, policy_id=policy.id, priority=ticket.priority, product_id=ticket.product_id,
                product_module_id=ticket.product_module_id, service_id=ticket.service_id, at=start,
            )
            if target is None:
                counts["No matching first-response SLA target"] += 1
                continue
            clock = TicketSlaClock(
                ticket_id=ticket.id, clock_type="FIRST_RESPONSE", contract_id=(
                    snapshot.contract_id if snapshot is not None else ticket.contract_id
                ),
                policy_id=policy.id, target_id=target.id, policy_version=policy.version,
                policy_code_snapshot=policy.code, policy_name_snapshot=policy.name,
                target_context_snapshot=target.context_key, target_minutes=target.first_response_minutes,
                warning_percent=target.warning_percent, calculation_version="3.0",
            )
        if clock.target_minutes <= 0:
            counts["Invalid first-response SLA target"] += 1
            continue

        due = calculate_due_at(db, calendar_id, start, clock.target_minutes)
        actual = calculate_working_minutes(db, calendar_id, start, end)
        is_new = clock.id is None
        counts["Create first-response clock" if is_new else "Complete existing first-response clock"] += 1
        if not apply:
            continue
        values = dict(
            calendar_id=calendar_id, started_at=start, start_anchor_at=start,
            start_mode_snapshot="TICKET_CREATED", completed_at=end, due_at=due,
            actual_response_minutes=actual, state="BREACHED" if end >= due else "COMPLETED",
            breached_at=due if end >= due else None, match_reason=BACKFILL_REASON,
        )
        if is_new:
            for key, value in values.items():
                setattr(clock, key, value)
            db.add(clock)
        else:
            # Guard the write against a first response completed after candidate selection.
            updated = db.execute(
                update(TicketSlaClock)
                .where(TicketSlaClock.id == clock.id, TicketSlaClock.completed_at.is_(None))
                .values(**values)
                .execution_options(synchronize_session=False)
            )
            if updated.rowcount != 1:
                raise RuntimeError("A first-response clock changed during the backfill. Retry.")
    return len(candidates), counts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, help="IIS web.config containing the database URL")
    parser.add_argument("--apply", action="store_true", help="Commit the backfill")
    args = parser.parse_args()
    if args.config:
        node = ElementTree.parse(args.config).find(".//environmentVariable[@name='DATABASE_URL']")
        if node is None or not node.get("value"):
            parser.error("The IIS configuration has no DATABASE_URL value.")
        os.environ["DATABASE_URL"] = node.attrib["value"]
    if args.apply and not os.environ.get("DATABASE_URL"):
        parser.error("--apply requires --config or an explicit DATABASE_URL.")
    os.environ["DATABASE_READ_UNCOMMITTED"] = "false"

    from app.db.session import SessionLocal, refresh_server_clock

    with SessionLocal() as db:
        refresh_server_clock(db)
        total, counts = backfill(db, apply=args.apply)
        print(f"Candidates: {total}")
        for reason, count in sorted(counts.items()):
            print(f"{reason}: {count}")
        if args.apply:
            db.commit()
            print("Backfill committed.")
        else:
            print("Preview only. No changes committed.")


if __name__ == "__main__":
    main()
