"""Read-only inventory of existing Warranty contracts and historical handovers."""

import argparse
import json
import sqlite3
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

from sqlalchemy import create_engine, select, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.core.clock import server_today
from app.modules.contracts.access import can_receive_renewal
from app.modules.contracts.lifecycle import warranty_transition_coverage
from app.modules.contracts.models import (
    Contract, ContractRenewalOpportunity, ContractType, SlaPolicy, SlaTarget,
)
from app.modules.iam.models import User
from app.modules.project_handovers.models import ProjectHandover


def build_inventory(db: Session, as_of: date) -> dict:
    contracts = db.execute(
        select(Contract, ContractType.code)
        .outerjoin(ContractType, ContractType.id == Contract.contract_type_id)
        .order_by(Contract.id)
    ).all()
    warranties = [row for row, code in contracts if code == "WARRANTY"]
    by_id = {row.id: row for row, _ in contracts}
    services = [row for row, code in contracts if code == "SERVICE" and not row.is_shared_default]
    contract_terms = [
        row for row, _ in contracts
        if row.status in {"ACTIVE", "EXPIRED"} and not row.is_shared_default
        and row.start_date is not None and row.end_date is not None
        and row.start_date <= row.end_date
    ]
    renewals = defaultdict(list)
    for renewal in db.scalars(
        select(ContractRenewalOpportunity).join(
            Contract, Contract.id == ContractRenewalOpportunity.source_contract_id,
        ).join(ContractType, ContractType.id == Contract.contract_type_id)
        .where(ContractType.code == "WARRANTY")
        .order_by(ContractRenewalOpportunity.id.desc())
    ):
        renewals[renewal.source_contract_id].append(renewal)
    targeted_policies = set(db.scalars(select(SlaTarget.policy_id).distinct()))
    handovers = db.execute(select(
        ProjectHandover.id, ProjectHandover.project_number, ProjectHandover.client_id,
        ProjectHandover.current_status, ProjectHandover.warranty_start_date,
        ProjectHandover.acceptance_date, ProjectHandover.warranty_months,
    ).where(
        (ProjectHandover.warranty_months > 0) | ProjectHandover.warranty_start_date.is_not(None)
    ).order_by(ProjectHandover.id)).all()
    handovers_by_client = defaultdict(list)
    for handover in handovers:
        handovers_by_client[handover.client_id].append(handover)

    rows = []
    matched_handovers = set()
    for warranty in warranties:
        issues = []
        valid_dates = (
            warranty.start_date is not None and warranty.end_date is not None
            and warranty.start_date < warranty.end_date < date.max
        )
        if not valid_dates:
            issues.append("invalid_or_incomplete_term")
        history = renewals[warranty.id]
        latest = next((item for item in history if item.stage != "CLOSED"), history[0] if history else None)
        owner = db.get(User, latest.owner_user_id) if latest is not None else None
        if owner is None or not can_receive_renewal(db, owner, warranty):
            issues.append("missing_or_ineligible_owner")
        policy = db.get(SlaPolicy, warranty.sla_policy_id) if warranty.sla_policy_id else None
        if warranty.has_sla and (
            policy is None or policy.contract_id not in {None, warranty.id}
            or policy.id not in targeted_policies or (warranty.status == "ACTIVE" and not policy.is_active)
        ):
            issues.append("sla_needs_review")
        successors = sorted({item.successor_contract_id for item in history if item.successor_contract_id is not None})
        overlaps = []
        candidates = []
        gap_free, outstanding = False, None
        if valid_dates:
            first_day = warranty.end_date + timedelta(days=1)
            gap_free, outstanding = warranty_transition_coverage(db, warranty, as_of, include_historical=True)
            if not successors:
                issues.append("no_linked_successor")
            if not gap_free:
                issues.append("no_full_gap_free_service_successor")
            if any(by_id[sid].start_date and by_id[sid].start_date > first_day for sid in successors if sid in by_id):
                issues.append("linked_successor_starts_after_expiry")
            for other in contract_terms:
                if other.id != warranty.id and (
                    warranty.applies_to_all_clients or other.applies_to_all_clients
                    or warranty.customer_ids & other.customer_ids
                ) and other.start_date <= warranty.end_date and warranty.start_date <= other.end_date:
                    overlaps.append(other.id)
            if overlaps:
                issues.append("potential_term_overlap")
            # Exact customer/date evidence is a shortlist for review. Branch and
            # product evidence must be verified before a successor can be linked.
            candidates = [
                row.id for row in services if row.id not in successors
                and row.status in {"ACTIVE", "EXPIRED"}
                and row.start_date == first_day and row.end_date and row.end_date >= first_day
                and (row.applies_to_all_clients or (
                    not warranty.applies_to_all_clients and warranty.customer_ids <= row.customer_ids
                ))
            ]
        handover_ids = sorted(
            handover.id for client_id in warranty.customer_ids
            for handover in handovers_by_client[client_id]
            if warranty.start_date is not None
            and warranty.start_date == (handover.warranty_start_date or handover.acceptance_date)
        )
        matched_handovers.update(handover_ids)
        rows.append({
            "contract_id": warranty.id, "contract_number": warranty.contract_number,
            "customer_ids": sorted(warranty.customer_ids), "all_customers": warranty.applies_to_all_clients,
            "status": warranty.status, "start_date": warranty.start_date, "end_date": warranty.end_date,
            "sla_policy_id": warranty.sla_policy_id,
            "renewal_id": latest.id if latest else None, "owner_id": owner.id if owner else None,
            "linked_successor_ids": successors, "candidate_service_contract_ids": candidates,
            "potential_overlapping_contract_ids": overlaps, "candidate_handover_ids": handover_ids,
            "gap_free_service_transition": gap_free,
            "outstanding_coverage_rule_ids": sorted(outstanding) if outstanding is not None else None,
            "issues": issues,
        })

    return {
        "as_of": as_of,
        "contracts_by_type": dict(sorted(Counter(code or "UNCLASSIFIED" for _, code in contracts).items())),
        "warranties_scanned": len(warranties),
        "handovers_with_warranty_data_scanned": len(handovers),
        "issue_counts": dict(sorted(Counter(issue for row in rows for issue in row["issues"]).items())),
        "warranties": rows,
        "unmatched_handovers": [{
            "handover_id": row.id, "project_number": row.project_number, "client_id": row.client_id,
            "status": row.current_status, "warranty_start_date": row.warranty_start_date,
            "acceptance_date": row.acceptance_date, "warranty_months": row.warranty_months,
            "incomplete_warranty_dates": (
                not (row.warranty_start_date or row.acceptance_date) or not row.warranty_months
            ),
        } for row in handovers if row.id not in matched_handovers],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--sqlite", type=Path, help="Existing SQLite database opened in read-only mode.")
    source.add_argument("--configured-sql-server", action="store_true", help="Use the configured SQL Server URL.")
    parser.add_argument("--iis-backend", type=Path, help="Load connection settings from this IIS backend directory.")
    parser.add_argument("--as-of", type=date.fromisoformat, default=server_today())
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.iis_backend and not args.configured_sql_server:
        parser.error("--iis-backend requires --configured-sql-server.")
    if args.sqlite:
        uri = args.sqlite.resolve(strict=True).as_uri() + "?mode=ro"
        engine = create_engine("sqlite://", creator=lambda: sqlite3.connect(uri, uri=True))
    else:
        if args.iis_backend:
            from supporthub_runtime import load_web_config_environment

            load_web_config_environment(args.iis_backend)
        from app.db.session import engine

        if engine.dialect.name != "mssql":
            parser.error("The configured database must use SQL Server.")
    try:
        with Session(engine, autoflush=False) as db:
            revision = db.scalars(text("SELECT version_num FROM alembic_version")).all()
            report = build_inventory(db, args.as_of)
            if db.new or db.dirty or db.deleted:
                raise RuntimeError("The inventory modified ORM state.")
    except OperationalError as exc:
        parser.exit(1, f"Database inventory failed: {exc.orig}\n")
    finally:
        engine.dispose()
    report["database_source"] = {
        "dialect": engine.dialect.name,
        "database": args.sqlite.name if args.sqlite else engine.url.database,
    }
    report["database_revisions"] = sorted(revision)
    with args.output.open("x", encoding="utf-8") as output:
        json.dump(report, output, default=str, indent=2)
        output.write("\n")
    print(f"{report['warranties_scanned']} warranties, {len(report['unmatched_handovers'])} unmatched handovers")


if __name__ == "__main__":
    main()
