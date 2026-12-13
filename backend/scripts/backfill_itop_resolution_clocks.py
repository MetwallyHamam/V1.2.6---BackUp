"""Reconstruct completed resolution clocks for iTop imports with corroborating evidence."""
import argparse
import json
import os
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from xml.etree import ElementTree

from openpyxl import load_workbook
from sqlalchemy import exists, or_, select


def export_evidence(paths):
    evidence = defaultdict(set)
    for path in paths:
        book = load_workbook(path, read_only=True, data_only=True)
        try:
            rows = book.worksheets[0].values
            headers = next(rows)
            for values in rows:
                row = dict(zip(headers, values))
                ref = str(row.get("Ref") or "").strip()
                if ref:
                    evidence[ref.casefold()].add(tuple(
                        row.get(name) for name in (
                            "Assignment date", "Resolution date", "Close date", "cumulatedpending"
                        )
                    ))
        finally:
            book.close()
    return evidence


def source_date(value):
    if isinstance(value, datetime):
        return value.replace(tzinfo=None)
    if not value:
        return None
    return datetime.fromisoformat(str(value).strip()).replace(tzinfo=None)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", required=True, type=Path)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--standard-link-audit-id", type=int)
    parser.add_argument("exports", nargs="+", type=Path)
    args = parser.parse_args()
    config = ElementTree.parse(args.config)
    database_url = config.find(".//environmentVariable[@name='DATABASE_URL']")
    if database_url is None or not database_url.attrib["value"].startswith("mssql+"):
        raise ValueError("Expected an IIS SQL Server database configuration.")
    os.environ["DATABASE_URL"] = database_url.attrib["value"]
    os.environ["DATABASE_READ_UNCOMMITTED"] = "false"

    from app.core.clock import as_server_time, server_now
    from app.db.session import SessionLocal
    from app.modules.contracts.models import (
        Contract, ContractClientLink, SlaPolicy, SlaPolicyVersion, SlaTargetVersion,
        TicketSlaClock, TicketSlaInterval,
    )
    from app.modules.contracts.service import (
        CONTEXT_FIELDS, _coverage_decision_for_contract, calculate_due_at, calculate_working_minutes,
    )
    from app.modules.iam.models import AuditLog, User
    from app.modules.tickets.inquiry import inquiry_sla_exempt
    from app.modules.tickets.models import Ticket, TicketAssignmentHistory, TicketStatus, TicketType

    sources = export_evidence(args.exports)
    counts = Counter()
    ready = []
    with SessionLocal() as db:
        standard_contract = None
        client_ids = None
        if args.standard_link_audit_id is not None:
            audit = db.get(AuditLog, args.standard_link_audit_id)
            if audit is None or audit.action != "contract.clients.bulk_linked" or audit.entity_type != "Contract":
                raise ValueError("Expected the Standard client-link audit record.")
            standard_contract = db.get(Contract, int(audit.entity_id))
            client_ids = set(json.loads(audit.new_values_json)["added_client_ids"])
            if (standard_contract is None or standard_contract.contract_number != "001"
                    or not client_ids or not client_ids <= standard_contract.customer_ids):
                raise ValueError("The audited clients must still be linked to Standard 001.")
        tickets = db.scalars(
            select(Ticket)
            .join(TicketStatus, TicketStatus.id == Ticket.status_id)
            .join(TicketType, TicketType.id == Ticket.ticket_type_id)
            .where(
                Ticket.source_channel == "ITOP_IMPORT",
                Ticket.archived_at.is_(None),
                TicketStatus.code.in_(("RESOLVED", "CLOSED")),
                TicketType.code != "CHANGE_REQUEST",
                ~inquiry_sla_exempt(Ticket.id),
                ~exists().where(TicketSlaClock.ticket_id == Ticket.id, TicketSlaClock.clock_type == "RESOLUTION"),
                *((Ticket.client_id.in_(client_ids),) if client_ids is not None else ()),
            ).order_by(Ticket.id)
        ).all()
        for ticket in tickets:
            start = ticket.progress_started_at
            end = ticket.resolved_at or ticket.closed_at
            if not start or not end or end < start:
                counts["Invalid assignment or resolution date"] += 1
                continue
            matching = []
            for assignment, resolution, closed, pending in sources.get(ticket.ticket_number.casefold(), ()):
                try:
                    if (source_date(assignment), source_date(resolution) or source_date(closed)) == (
                        as_server_time(start).replace(tzinfo=None), as_server_time(end).replace(tzinfo=None)
                    ):
                        matching.append(str(pending).strip())
                except ValueError:
                    continue
            if not matching or any(value not in {"0", "0.0"} for value in matching):
                counts["Export missing matching dates or records pending time"] += 1
                continue
            if db.scalar(select(TicketSlaInterval.id).where(TicketSlaInterval.ticket_id == ticket.id).limit(1)):
                counts["Recorded SLA intervals require review"] += 1
                continue
            assigned = db.scalar(
                select(TicketAssignmentHistory.id).join(User, User.id == TicketAssignmentHistory.assigned_user_id)
                .where(TicketAssignmentHistory.ticket_id == ticket.id,
                       TicketAssignmentHistory.created_at == start,
                       TicketAssignmentHistory.reason == "Imported ITOP assignment",
                       User.user_type == "EMPLOYEE", User.username_normalized != "support")
                .limit(1)
            )
            if assigned is None:
                counts["No corroborating dedicated assignment"] += 1
                continue
            when = as_server_time(ticket.created_at)
            contracts = db.scalars(select(Contract).where(
                Contract.start_date <= when.date(), Contract.end_date >= when.date(),
                Contract.status.not_in(("DRAFT", "CANCELLED")),
                or_(Contract.client_id == ticket.client_id,
                    exists().where(ContractClientLink.contract_id == Contract.id,
                                   ContractClientLink.client_id == ticket.client_id)),
            )).all()
            if len(contracts) != 1 or not contracts[0].has_sla or not contracts[0].sla_policy_id:
                counts["No unique historical SLA contract"] += 1
                continue
            contract = contracts[0]
            if standard_contract is not None and contract.id != standard_contract.id:
                counts["Standard is not the unique matching contract"] += 1
                continue
            scope = {key: getattr(ticket, key) for key in CONTEXT_FIELDS}
            coverage = _coverage_decision_for_contract(
                db, contract, scope, ticket.client_id, when.date(), exact_delivery_scope=True
            )
            if coverage is None or not coverage.is_covered:
                counts["Historical coverage cannot be verified"] += 1
                continue
            versions = db.scalars(select(SlaPolicyVersion).where(
                SlaPolicyVersion.policy_id == contract.sla_policy_id,
                SlaPolicyVersion.status.in_(("PUBLISHED", "RETIRED")),
                SlaPolicyVersion.effective_from <= when,
                or_(SlaPolicyVersion.effective_until.is_(None), SlaPolicyVersion.effective_until > when),
            )).all()
            if len(versions) != 1:
                counts["No unique historical policy version"] += 1
                continue
            version = versions[0]
            targets = db.scalars(select(SlaTargetVersion).where(
                SlaTargetVersion.policy_version_id == version.id,
                SlaTargetVersion.priority == ticket.priority,
                or_(SlaTargetVersion.effective_from.is_(None), SlaTargetVersion.effective_from <= when),
                or_(SlaTargetVersion.effective_until.is_(None), SlaTargetVersion.effective_until > when),
            )).all()
            if len(targets) != 1 or not targets[0].is_fallback or any(
                (targets[0].product_id, targets[0].product_module_id, targets[0].service_id)
            ) or targets[0].resolution_minutes <= 0:
                counts["No unambiguous all-services resolution target"] += 1
                continue
            target = targets[0]
            start, end = as_server_time(start), as_server_time(end)
            due = calculate_due_at(db, version.calendar_id, start, target.resolution_minutes)
            used = calculate_working_minutes(db, version.calendar_id, start, end)
            saved = target.resolution_minutes - used
            policy = db.get(SlaPolicy, version.policy_id)
            ready.append(TicketSlaClock(
                ticket_id=ticket.id, contract_id=contract.id, policy_id=version.policy_id,
                target_id=None, calendar_id=version.calendar_id, policy_version=version.version,
                policy_version_id=version.id, policy_code_snapshot=policy.code,
                policy_name_snapshot=version.name_snapshot, target_context_snapshot=target.context_key,
                match_reason=("ITOP_STANDARD_RETROSPECTIVE" if standard_contract is not None else "ITOP_HISTORICAL_BACKFILL"),
                start_mode_snapshot="FIRST_DEDICATED_ASSIGNMENT",
                start_anchor_at=start, clock_type="RESOLUTION", target_minutes=target.resolution_minutes,
                warning_percent=target.warning_percent, started_at=start, due_at=due,
                state="BREACHED" if saved < 0 else "COMPLETED",
                breached_at=due if saved < 0 else None, completed_at=end, accountable_minutes=used,
                customer_pending_minutes=0, millensys_pending_minutes=0, escalation_minutes=0,
                saved_minutes=saved, overrun_minutes=max(0, -saved),
                outcome_calculated_at=server_now(), calculation_version=version.calculation_version,
            ))
        print(f"Eligible for reconstruction: {len(ready)}")
        for reason, count in sorted(counts.items()):
            print(f"{reason}: {count}")
        if args.apply and ready:
            db.add_all(ready)
            db.flush()
            db.commit()
            print(f"Committed {len(ready)} resolution clocks.")
        else:
            print("No changes committed.")


if __name__ == "__main__":
    main()

