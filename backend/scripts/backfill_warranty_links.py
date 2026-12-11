"""Preview or apply a reviewed batch of historical Warranty links."""

import argparse
import json
from hashlib import sha256
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field, PositiveInt
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.clock import server_now, server_today
from app.db.compatibility import EXPECTED_DATABASE_REVISION
from app.modules.contracts.access import can_receive_renewal
from app.modules.contracts.lifecycle import service_successor_matches_rule, service_successor_ready
from app.modules.contracts.models import Contract, ContractCoverage, ContractRenewalLine, ContractRenewalOpportunity, ContractType
from app.modules.contracts.service import effective_coverage_terms
from app.modules.iam.models import AuditLog, User
from app.modules.iam.service import effective_permissions
from app.modules.project_handovers.models import ProjectHandover
from app.modules.projects.access import require_project_access
from app.modules.projects.models import ProjectDeliveryScope


class HandoverLink(BaseModel):
    model_config = ConfigDict(extra="forbid")
    handover_id: PositiveInt
    project_id: PositiveInt
    warranty_id: PositiveInt
    review_reference: str = Field(min_length=3, max_length=500)


class SuccessorLink(BaseModel):
    model_config = ConfigDict(extra="forbid")
    warranty_id: PositiveInt
    service_id: PositiveInt
    owner_id: PositiveInt
    coverage_map: dict[PositiveInt, PositiveInt] = Field(default_factory=dict, max_length=100)
    review_reference: str = Field(min_length=3, max_length=500)


class ReviewedBatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    handovers: list[HandoverLink] = Field(default_factory=list, max_length=100)
    successors: list[SuccessorLink] = Field(default_factory=list, max_length=100)


def approved_term(db: Session, contract_id: int, code: str) -> Contract:
    contract = db.scalar(select(Contract).join(ContractType, ContractType.id == Contract.contract_type_id).where(
        Contract.id == contract_id, ContractType.code == code, Contract.status.in_(("ACTIVE", "EXPIRED")),
    ))
    if contract is None or contract.end_date <= contract.start_date:
        raise ValueError(f"Contract {contract_id} must be an approved {code} term with valid dates.")
    return contract


def backfill_batch(db: Session, batch: ReviewedBatch, actor: User, *, apply: bool = False) -> list[dict]:
    access = effective_permissions(db, actor)
    if not actor.is_active or actor.user_type != "EMPLOYEE" or not {
        "contract.manage", "contract.view", "client.view", "project.manage", "project_handover.manage",
    }.issubset(access.permissions):
        raise ValueError("The reviewer must be an active employee with Contracts and Project Handover management access.")
    if access.client_scope_ids or access.branch_scope_ids:
        raise ValueError("Use an authorized reviewer with access to the full contract and delivery scope.")
    results = []
    handover_ids: set[int] = set()
    claimed_scopes: set[tuple[int, int | None]] = set()

    for link in batch.handovers:
        if link.handover_id in handover_ids:
            raise ValueError(f"Handover {link.handover_id} appears more than once.")
        handover_ids.add(link.handover_id)
        query = select(ProjectHandover).where(ProjectHandover.id == link.handover_id)
        if apply:
            query = query.with_hint(ProjectHandover, "WITH (UPDLOCK, HOLDLOCK)", dialect_name="mssql")
        handover = db.scalar(query)
        warranty = approved_term(db, link.warranty_id, "WARRANTY")
        project = require_project_access(db, actor, link.project_id)
        if handover is None or not db.scalar(select(ProjectDeliveryScope.id).where(
            ProjectDeliveryScope.project_id == project.id, ProjectDeliveryScope.contract_id == warranty.id,
            ProjectDeliveryScope.kind == "CUSTOMER", ProjectDeliveryScope.client_id == handover.client_id,
        ).limit(1)):
            raise ValueError(f"Handover {link.handover_id} has no matching project, client, and assigned Warranty scope.")
        if handover.company_project_id not in (None, project.id):
            raise ValueError(f"Handover {handover.id} is already linked to another project.")
        status = "already_linked"
        if handover.company_project_id is None:
            status = "linked" if apply else "ready"
            if apply:
                handover.company_project_id = project.id
                db.add(AuditLog(actor_user_id=actor.id, entity_type="ProjectHandover", entity_id=str(handover.id),
                    action="project_handover.warranty_link_backfilled", reason=link.review_reference,
                    new_values_json=link.model_dump_json()))
        results.append({"handover_id": handover.id, "status": status})

    for link in batch.successors:
        warranty = approved_term(db, link.warranty_id, "WARRANTY")
        service = approved_term(db, link.service_id, "SERVICE")
        owner = db.get(User, link.owner_id)
        if owner is None or not can_receive_renewal(db, owner, warranty):
            raise ValueError(f"Renewal owner {link.owner_id} is ineligible.")
        if service.start_date <= warranty.end_date or not service_successor_ready(
            db, warranty, service, service.start_date, server_today(), include_expired=True,
        ):
            raise ValueError(f"Service {service.id} must be approved and ready and start after Warranty {warranty.id}.")
        source_rows = list(db.scalars(select(ContractCoverage).where(ContractCoverage.contract_id == warranty.id)))
        target_rows = list(db.scalars(select(ContractCoverage).where(ContractCoverage.contract_id == service.id)))
        contract_wide = warranty.coverage_validation_level == "CONTRACT" or not source_rows
        if contract_wide and (link.coverage_map or (target_rows and service.coverage_validation_level != "CONTRACT")):
            raise ValueError(f"Warranty {warranty.id} requires a contract-wide Service successor and no rule mappings.")
        if not contract_wide and not link.coverage_map:
            raise ValueError(f"Warranty {warranty.id} requires explicit coverage rule mappings.")
        active_rules = {row.id: (row, terms[1]) for row in source_rows
                        if (terms := effective_coverage_terms(db, row, warranty.end_date)) and terms[0]}
        for source_id, target_id in link.coverage_map.items():
            if source_id not in active_rules or not service_successor_matches_rule(
                db, warranty, *active_rules[source_id], service, ContractRenewalLine(successor_coverage_id=target_id),
                service.start_date,
            ):
                raise ValueError(f"Coverage mapping {source_id} → {target_id} does not preserve approved scope.")
        scopes = {(warranty.id, rule_id) for rule_id in (link.coverage_map or {None: None})}
        if claimed_scopes & scopes:
            raise ValueError(f"Warranty {warranty.id} has duplicate scope mappings in the batch.")
        claimed_scopes.update(scopes)
        scope_key = sha256(",".join(map(str, sorted(link.coverage_map))).encode()).hexdigest()
        key = f"verified-warranty-successor:{service.id}:{scope_key}"
        query = select(ContractRenewalOpportunity).where(ContractRenewalOpportunity.source_contract_id == warranty.id)
        if apply:
            query = query.with_hint(ContractRenewalOpportunity, "WITH (UPDLOCK, HOLDLOCK)", dialect_name="mssql")
        existing = list(db.scalars(query))
        current = next((item for item in existing if item.idempotency_key == key), None)
        linked_ids = [item.id for item in existing if item is not current and item.successor_contract_id is not None]
        mapped_lines = select(ContractRenewalLine.id).where(
            ContractRenewalLine.opportunity_id.in_(linked_ids),
            ContractRenewalLine.coverage_id.in_(link.coverage_map),
            ContractRenewalLine.successor_coverage_id.is_not(None),
        ).limit(1)
        if linked_ids and (contract_wide or db.scalar(mapped_lines) is not None):
            raise ValueError(f"Warranty {warranty.id} already has a successor for the proposed scope.")
        if current is not None:
            saved_map = dict(db.execute(select(
                ContractRenewalLine.coverage_id, ContractRenewalLine.successor_coverage_id,
            ).where(ContractRenewalLine.opportunity_id == current.id)).all())
            if current.successor_contract_id != service.id or current.owner_user_id != owner.id or saved_map != link.coverage_map:
                raise ValueError(f"Warranty {warranty.id} already has a different reviewed link to Service {service.id}.")
            status = "already_linked"
        else:
            status = "linked" if apply else "ready"
            if apply:
                item = ContractRenewalOpportunity(
                    source_contract_id=warranty.id, successor_contract_id=service.id, idempotency_key=key,
                    stage="CLOSED", outcome="RENEWED" if set(link.coverage_map) == set(active_rules) or contract_wide else "PARTIAL",
                    owner_user_id=owner.id, target_close_date=warranty.end_date, reason=link.review_reference,
                    closed_at=server_now(), created_by_user_id=actor.id,
                )
                db.add(item)
                db.flush()
                db.add_all(ContractRenewalLine(
                    opportunity_id=item.id, coverage_id=source_id, successor_coverage_id=target_id, outcome="RENEWED",
                ) for source_id, target_id in link.coverage_map.items())
                db.add(AuditLog(actor_user_id=actor.id, entity_type="ContractRenewalOpportunity",
                    entity_id=str(item.id), action="contract.warranty_successor_backfilled",
                    reason=link.review_reference, new_values_json=link.model_dump_json()))
        results.append({"warranty_id": warranty.id, "service_id": service.id, "status": status})
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("batch", type=Path, help="JSON with Contracts-reviewed handovers and successors.")
    parser.add_argument("--reviewer-id", required=True, type=int)
    parser.add_argument("--apply", action="store_true", help="Save the reviewed batch atomically. Default is preview.")
    args = parser.parse_args()
    batch = ReviewedBatch.model_validate_json(args.batch.read_bytes())
    from app.db.session import engine

    with Session(engine) as db, db.begin():
        revision = db.scalar(text("SELECT version_num FROM alembic_version"))
        if revision != EXPECTED_DATABASE_REVISION:
            raise SystemExit(f"Expected database revision {EXPECTED_DATABASE_REVISION}.")
        actor = db.get(User, args.reviewer_id)
        if actor is None:
            raise SystemExit("Reviewer does not exist.")
        results = backfill_batch(db, batch, actor, apply=args.apply)
    print(json.dumps({"applied": args.apply, "results": results}, indent=2))


if __name__ == "__main__":
    main()
