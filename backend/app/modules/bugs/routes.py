from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, StringConstraints
from sqlalchemy import and_, func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import current_employee, current_user
from app.core.exceptions import AuthorizationError, ConflictError, NotFoundError
from app.db.base import utc_now
from app.db.session import get_db
from app.modules.bugs.models import Bug, BugEvent, BugTicket, PortalBugReport
from app.modules.bugs.service import matching_ticket_scope as matching_scope
from app.modules.clients.models import Branch, Client, Product, ProductModule
from app.modules.iam.models import AuditLog, User
from app.modules.iam.service import effective_permissions
from app.modules.projects.numbering import lock_number_allocation
from app.modules.tickets.models import Ticket, TicketType
from app.modules.tickets.service import visible_ticket_query
from app.modules.tickets.work_sessions import lock_ticket_work

router = APIRouter(tags=["bugs"])
Status = Literal["REPORTED", "IN_PROGRESS", "READY_TO_VERIFY", "CLOSED"]
Priority = Literal["P1", "P2", "P3", "P4"]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=250)]
Note = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=12000)]
Summary = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
TRANSITIONS = {
    "REPORTED": {"IN_PROGRESS"},
    "IN_PROGRESS": {"READY_TO_VERIFY"},
    "READY_TO_VERIFY": {"IN_PROGRESS", "CLOSED"},
    "CLOSED": set(),
}


class BugScope(BaseModel):
    client_id: int | None = None
    branch_id: int | None = None
    product_id: int | None = None
    product_module_id: int | None = None


class BugCreate(BugScope):
    title: Title
    observed: Note
    expected: Note
    ticket_id: int | None = None
    change_request_id: int | None = None
    priority: Priority = "P3"


class BugUpdate(BaseModel):
    version: int
    assignee_id: int | None
    priority: Priority
    blocks_release: bool
    public_summary: Summary | None
    change_request_id: int | None


class BugTransition(BaseModel):
    version: int
    status: Status
    note: Note | None = None


class LinkTicket(BaseModel):
    ticket: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]


def employee_scope(db: Session, user: User):
    access = effective_permissions(db, user)
    if user.user_type != "EMPLOYEE":
        raise AuthorizationError()
    base = select(Bug).where(Bug.status != "NOT_A_BUG")
    if "ticket.view.all" in access.permissions:
        return base
    visible_tickets = visible_ticket_query(db, user).with_only_columns(Ticket.id).correlate(None)
    linked = (
        select(BugTicket.bug_id)
        .join(Ticket, Ticket.id == BugTicket.ticket_id)
        .where(BugTicket.ticket_id.in_(visible_tickets), matching_scope())
        .correlate(Bug)
    )
    return base.where(
        or_(
            Bug.reporter_id == user.id,
            Bug.assignee_id == user.id,
            linked.where(BugTicket.bug_id == Bug.id).exists(),
        )
    )


def employee_bug(db: Session, user: User, bug_id: int) -> Bug:
    bug = db.scalar(employee_scope(db, user).where(Bug.id == bug_id))
    if not bug:
        raise NotFoundError("Bug not found.")
    return bug


def visible_ticket(db: Session, user: User, ticket_id: int) -> Ticket:
    ticket = db.scalar(visible_ticket_query(db, user).where(Ticket.id == ticket_id))
    if not ticket:
        raise NotFoundError("Ticket not found.")
    return ticket


def validates_change_request(db: Session, user: User, ticket_id: int | None, client_id: int | None):
    if ticket_id is None:
        return
    lock_ticket_work(db, ticket_id)
    ticket = visible_ticket(db, user, ticket_id)
    if (
        ticket.client_id != client_id
        or db.scalar(select(TicketType.code).where(TicketType.id == ticket.ticket_type_id))
        != "CHANGE_REQUEST"
    ):
        raise ConflictError("INVALID_BUG_CHANGE", "Select a Change Request for the same client.")


def is_manager(db: Session, user: User) -> bool:
    return {"ticket.view.all", "ticket.assign.team"} <= set(
        effective_permissions(db, user).permissions
    )


def require_manager(db: Session, user: User):
    if not is_manager(db, user):
        raise AuthorizationError()


def query_filters(
    query, scope: BugScope, status: Status | None, search: str | None, change_request_id: int | None
):
    for name, value in scope.model_dump(exclude_none=True).items():
        query = query.where(getattr(Bug, name) == value)
    if status:
        query = query.where(Bug.status == status)
    if change_request_id is not None:
        query = query.where(Bug.change_request_id == change_request_id)
    if search:
        query = query.where(Bug.title.icontains(search, autoescape=True))
    return query


def list_result(db: Session, query, limit: int, offset: int, *, portal: bool = False):
    counts = dict(
        db.execute(query.with_only_columns(Bug.status, func.count()).group_by(Bug.status)).all()
    )
    rows = db.scalars(
        query.order_by(Bug.updated_at.desc(), Bug.id.desc()).offset(offset).limit(limit)
    ).all()
    return {"counts": counts, "items": [describe(db, bug, portal=portal) for bug in rows]}


def describe(db: Session, bug: Bug, *, portal: bool = False):
    scope = {}
    for field, model in (
        ("client", Client),
        ("branch", Branch),
        ("product", Product),
        ("product_module", ProductModule),
    ):
        value = getattr(bug, f"{field}_id")
        item = db.get(model, value) if value else None
        scope[f"{field}_id"] = value
        scope[f"{field}_name"] = item.name if item else None
    public = {
        "id": bug.id,
        "number": f"BUG-{bug.id:06d}",
        "status": bug.status,
        "updated_at": bug.updated_at,
        **scope,
    }
    if portal:
        return {**public, "title": bug.public_summary}
    assignee = db.get(User, bug.assignee_id) if bug.assignee_id else None
    return {
        **public,
        "title": bug.title,
        "priority": bug.priority,
        "blocks_release": bug.blocks_release,
        "assignee_id": bug.assignee_id,
        "assignee_name": assignee.full_name if assignee else None,
        "reporter_id": bug.reporter_id,
        "change_request_id": bug.change_request_id,
    }


@router.get("/bugs")
def list_bugs(
    scope: BugScope = Depends(),
    status: Status | None = None,
    search: str | None = Query(None, max_length=250),
    change_request_id: int | None = None,
    limit: int = Query(40, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(current_employee),
):
    return list_result(
        db,
        query_filters(employee_scope(db, user), scope, status, search, change_request_id),
        limit,
        offset,
    )


@router.get("/portal/bugs")
def list_portal_bugs(
    scope: BugScope = Depends(),
    status: Status | None = None,
    limit: int = Query(40, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    access = effective_permissions(db, user)
    if user.user_type != "CLIENT_PORTAL":
        raise AuthorizationError()
    assigned_clients = Bug.client_id.in_(access.client_scope_ids)
    linked = (
        visible_ticket_query(db, user)
        .with_only_columns(Ticket.id)
        .join(BugTicket, BugTicket.ticket_id == Ticket.id)
        .where(BugTicket.bug_id == Bug.id, matching_scope())
        .correlate(Bug)
    )
    if scope.client_id is not None:
        linked = linked.where(Ticket.client_id == scope.client_id)
        assigned_clients = and_(assigned_clients, Bug.client_id == scope.client_id)
        scope = scope.model_copy(update={"client_id": None})
    if access.branch_scope_ids:
        assigned_clients = and_(
            assigned_clients,
            or_(Bug.branch_id.is_(None), Bug.branch_id.in_(access.branch_scope_ids)),
        )
        linked = linked.where(Ticket.branch_id.in_(access.branch_scope_ids))
    query = select(Bug).where(
        Bug.status != "NOT_A_BUG",
        Bug.public_summary.is_not(None),
        or_(assigned_clients, and_(Bug.client_id.is_(None), linked.exists())),
    )
    return list_result(
        db, query_filters(query, scope, status, None, None), limit, offset, portal=True
    )


def linked_bug_id(db: Session, ticket_id: int) -> int | None:
    return db.scalar(
        select(Bug.id)
        .join(BugTicket, BugTicket.bug_id == Bug.id)
        .join(Ticket, Ticket.id == BugTicket.ticket_id)
        .where(Ticket.id == ticket_id, matching_scope())
    )


def existing_bug_for_ticket(db: Session, user: User, link: BugTicket) -> dict:
    if not linked_bug_id(db, link.ticket_id):
        raise ConflictError(
            "BUG_LINK_SCOPE_CHANGED", "This ticket changed scope after it was linked to a bug."
        )
    return {"id": employee_bug(db, user, link.bug_id).id}


@router.get("/bugs/by-ticket/{ticket_id}")
def bug_for_ticket(
    ticket_id: int, db: Session = Depends(get_db), user: User = Depends(current_employee)
):
    ticket = visible_ticket(db, user, ticket_id)
    bug_id = linked_bug_id(db, ticket_id)
    return {
        "bug_id": bug_id,
        "title": ticket.subject,
        "observed": ticket.description,
        "client_id": ticket.client_id,
        "branch_id": ticket.branch_id,
        "product_id": ticket.product_id,
        "product_module_id": ticket.product_module_id,
    }


@router.post("/bugs")
def create_bug(
    data: BugCreate, db: Session = Depends(get_db), user: User = Depends(current_employee)
):
    access = effective_permissions(db, user)
    if "ticket.create" not in access.permissions:
        raise AuthorizationError()
    ticket = visible_ticket(db, user, data.ticket_id) if data.ticket_id is not None else None
    if ticket:
        lock_ticket_work(db, ticket.id)
        link = db.get(BugTicket, ticket.id)
        if link:
            return existing_bug_for_ticket(db, user, link)
        if db.get(PortalBugReport, ticket.id):
            raise ConflictError(
                "BUG_REVIEW_REQUIRED", "Review this portal report from the Bugs review queue."
            )
    else:
        require_manager(db, user)

    scope = data.model_dump(include=set(BugScope.model_fields))
    if ticket:
        scope = {
            name: value if name in data.model_fields_set else getattr(ticket, name)
            for name, value in scope.items()
        }
        if scope["client_id"] != ticket.client_id or (
            scope["branch_id"] and scope["branch_id"] != ticket.branch_id
        ):
            raise ConflictError(
                "INVALID_BUG_SCOPE", "Use the ticket's client and branch or report at client level."
            )
    client_id = scope["client_id"]
    if client_id is not None and not db.get(Client, client_id):
        raise ConflictError("INVALID_BUG_SCOPE", "Select a valid client.")
    if not client_id and not scope["product_id"]:
        raise ConflictError("INVALID_BUG_SCOPE", "Select a client or product.")
    if scope["branch_id"] is not None:
        branch = db.get(Branch, scope["branch_id"])
        if not branch or branch.client_id != client_id:
            raise ConflictError("INVALID_BUG_BRANCH", "Select a branch for this client.")
    if scope["product_id"] is not None and not db.get(Product, scope["product_id"]):
        raise ConflictError("INVALID_BUG_PRODUCT", "Select a valid product.")
    if scope["product_module_id"] is not None:
        module = db.get(ProductModule, scope["product_module_id"])
        if not module or module.product_id != scope["product_id"]:
            raise ConflictError("INVALID_BUG_MODULE", "Select a module for this product.")
    validates_change_request(db, user, data.change_request_id, client_id)
    bug = Bug(
        **scope,
        title=data.title,
        observed=data.observed,
        expected=data.expected,
        reporter_id=user.id,
        priority=data.priority,
        change_request_id=data.change_request_id,
    )
    db.add(bug)
    try:
        db.flush()
        if ticket:
            db.add(BugTicket(ticket_id=ticket.id, bug_id=bug.id))
        db.add(BugEvent(bug_id=bug.id, actor_id=user.id, status="REPORTED"))
        db.commit()
    except IntegrityError:
        db.rollback()
        link = db.get(BugTicket, data.ticket_id) if data.ticket_id is not None else None
        if link:
            return existing_bug_for_ticket(db, user, link)
        raise
    return {"id": bug.id}


class PortalBugDecision(BaseModel):
    status: Literal["APPROVED", "NOT_A_BUG"]
    note: Note | None = None


@router.get("/bugs/review")
def portal_bug_review_queue(
    status: Literal["PENDING", "APPROVED", "NOT_A_BUG"] = "PENDING",
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(current_employee),
):
    require_manager(db, user)
    base = (
        select(PortalBugReport, Ticket)
        .join(Ticket, Ticket.id == PortalBugReport.ticket_id)
        .where(PortalBugReport.status == status, Ticket.archived_at.is_(None))
    )
    total = db.scalar(select(func.count()).select_from(base.subquery()))
    rows = db.execute(
        base.order_by(PortalBugReport.ticket_id.desc()).offset(offset).limit(20)
    ).all()
    return {
        "total": total,
        "items": [
            {
                "ticket_id": ticket.id,
                "ticket_number": ticket.ticket_number,
                "title": ticket.subject,
                "observed": ticket.description,
                "expected": report.expected,
                "status": report.status,
                "review_note": report.review_note,
            }
            for report, ticket in rows
        ],
    }


@router.get("/portal/bug-reports")
def my_portal_bug_reports(db: Session = Depends(get_db), user: User = Depends(current_user)):
    if user.user_type != "CLIENT_PORTAL":
        raise AuthorizationError()
    visible = visible_ticket_query(db, user).with_only_columns(Ticket.id).correlate(None)
    rows = db.execute(
        select(Ticket.id, Ticket.ticket_number, Ticket.subject, PortalBugReport.status)
        .join(PortalBugReport, PortalBugReport.ticket_id == Ticket.id)
        .where(Ticket.created_by_user_id == user.id, Ticket.id.in_(visible))
        .order_by(Ticket.id.desc())
        .limit(30)
    ).all()
    return [
        {
            "ticket_id": row.id,
            "ticket_number": row.ticket_number,
            "title": row.subject,
            "status": row.status,
        }
        for row in rows
    ]


@router.post("/bugs/review/{ticket_id}")
def review_portal_bug(
    ticket_id: int,
    data: PortalBugDecision,
    db: Session = Depends(get_db),
    user: User = Depends(current_employee),
):
    require_manager(db, user)
    lock_ticket_work(db, ticket_id)
    ticket = visible_ticket(db, user, ticket_id)
    report = db.get(PortalBugReport, ticket_id)
    if not report:
        raise NotFoundError("Portal bug report not found.")
    if report.status == data.status:
        return {"status": report.status}
    link = db.get(BugTicket, ticket_id)
    if data.status == "APPROVED":
        if not link:
            bug = Bug(
                client_id=ticket.client_id,
                branch_id=ticket.branch_id,
                product_id=ticket.product_id,
                product_module_id=ticket.product_module_id,
                reporter_id=ticket.created_by_user_id,
                title=ticket.subject[:250],
                observed=ticket.description,
                expected=report.expected,
                priority=ticket.priority,
            )
            db.add(bug)
            db.flush()
            db.add(BugTicket(ticket_id=ticket_id, bug_id=bug.id))
            db.add(BugEvent(bug_id=bug.id, actor_id=user.id, status="REPORTED", note=data.note))
    else:
        if not data.note:
            raise ConflictError(
                "BUG_REVIEW_REASON_REQUIRED", "Explain why this should remain a normal ticket."
            )
        if link:
            lock_number_allocation(db, f"SupportHub.BugTicketLinks.{link.bug_id}")
            bug = db.get(Bug, link.bug_id)
            db.delete(link)
            db.flush()
            remaining = db.scalar(
                select(BugTicket.ticket_id).where(BugTicket.bug_id == link.bug_id).limit(1)
            )
            if bug and remaining is None:
                if bug.change_request_id:
                    lock_ticket_work(db, bug.change_request_id)
                save_version(db, bug, bug.version, {"status": "NOT_A_BUG", "public_summary": None})
                db.add(
                    BugEvent(bug_id=bug.id, actor_id=user.id, status="NOT_A_BUG", note=data.note)
                )
    db.add(
        AuditLog(
            actor_user_id=user.id,
            entity_type="PortalBugReport",
            entity_id=str(ticket_id),
            action="bug.portal_approved"
            if data.status == "APPROVED"
            else "bug.portal_reclassified",
            reason=data.note[:500] if data.note else None,
        )
    )
    report.status = data.status
    report.review_note = data.note
    report.reviewer_id = user.id
    report.reviewed_at = utc_now()
    db.commit()
    return {"status": data.status}


@router.get("/bugs/{bug_id}")
def get_bug(bug_id: int, db: Session = Depends(get_db), user: User = Depends(current_employee)):
    bug = employee_bug(db, user, bug_id)
    tickets = db.execute(
        visible_ticket_query(db, user)
        .with_only_columns(Ticket.id, Ticket.ticket_number)
        .join(BugTicket, BugTicket.ticket_id == Ticket.id)
        .where(BugTicket.bug_id == bug_id)
    ).all()
    history = db.execute(
        select(BugEvent, User.full_name)
        .join(User, User.id == BugEvent.actor_id)
        .where(BugEvent.bug_id == bug_id)
        .order_by(BugEvent.id.desc())
    ).all()
    can_manage = is_manager(db, user)
    result = describe(db, bug)
    if bug.change_request_id and not db.scalar(
        visible_ticket_query(db, user)
        .with_only_columns(Ticket.id)
        .where(Ticket.id == bug.change_request_id)
    ):
        result["change_request_id"] = None
    return {
        **result,
        "observed": bug.observed,
        "expected": bug.expected,
        "public_summary": bug.public_summary,
        "version": bug.version,
        "can_manage": can_manage,
        "next_statuses": sorted(
            target
            for target in TRANSITIONS[bug.status]
            if can_transition(bug, user, can_manage, target)
        ),
        "tickets": [{"id": item.id, "number": item.ticket_number} for item in tickets],
        "history": [
            {
                "id": event.id,
                "actor": name,
                "status": event.status,
                "note": event.note,
                "created_at": event.created_at,
            }
            for event, name in history
        ],
    }


def save_version(db: Session, bug: Bug, version: int, values: dict):
    result = db.execute(
        update(Bug)
        .where(Bug.id == bug.id, Bug.version == version)
        .values(**values, version=Bug.version + 1, updated_at=utc_now())
    )
    if result.rowcount != 1:
        raise ConflictError("STALE_BUG", "This bug changed. Refresh and try again.")


@router.put("/bugs/{bug_id}")
def update_bug(
    bug_id: int,
    data: BugUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(current_employee),
):
    require_manager(db, user)
    bug = employee_bug(db, user, bug_id)
    if data.assignee_id is not None:
        assignee = db.get(User, data.assignee_id)
        if not assignee or not assignee.is_active or assignee.user_type != "EMPLOYEE":
            raise ConflictError("INVALID_BUG_ASSIGNEE", "Select an active employee.")
    elif bug.status in {"IN_PROGRESS", "READY_TO_VERIFY"}:
        raise ConflictError("BUG_ASSIGNEE_REQUIRED", "An active bug needs an engineer.")
    for ticket_id in sorted(
        {value for value in (bug.change_request_id, data.change_request_id) if value}
    ):
        lock_ticket_work(db, ticket_id)
    validates_change_request(db, user, data.change_request_id, bug.client_id)
    save_version(db, bug, data.version, data.model_dump(exclude={"version"}))
    db.commit()
    return {"id": bug_id}


def can_transition(bug: Bug, user: User, manager: bool, target: str) -> bool:
    if bug.status == "READY_TO_VERIFY":
        return manager or bug.reporter_id == user.id
    return manager or bug.assignee_id == user.id


@router.post("/bugs/{bug_id}/transition")
def transition_bug(
    bug_id: int,
    data: BugTransition,
    db: Session = Depends(get_db),
    user: User = Depends(current_employee),
):
    bug = employee_bug(db, user, bug_id)
    manager = is_manager(db, user)
    if data.status not in TRANSITIONS[bug.status]:
        raise ConflictError("INVALID_BUG_TRANSITION", "Choose a valid next status.")
    if not can_transition(bug, user, manager, data.status):
        raise AuthorizationError()
    if data.status == "IN_PROGRESS" and not bug.assignee_id:
        raise ConflictError("BUG_ASSIGNEE_REQUIRED", "Assign an engineer first.")
    if (
        data.status in {"READY_TO_VERIFY", "CLOSED"} or bug.status == "READY_TO_VERIFY"
    ) and not data.note:
        raise ConflictError("BUG_NOTE_REQUIRED", "Enter the fix or verification result.")
    if bug.change_request_id:
        lock_ticket_work(db, bug.change_request_id)
    save_version(db, bug, data.version, {"status": data.status})
    db.add(BugEvent(bug_id=bug_id, actor_id=user.id, status=data.status, note=data.note))
    db.commit()
    return {"id": bug_id}


@router.post("/bugs/{bug_id}/tickets")
def link_ticket(
    bug_id: int,
    data: LinkTicket,
    db: Session = Depends(get_db),
    user: User = Depends(current_employee),
):
    require_manager(db, user)
    bug = employee_bug(db, user, bug_id)
    lookup = (
        Ticket.id == int(data.ticket)
        if data.ticket.isascii() and data.ticket.isdecimal() and len(data.ticket) <= 18
        else Ticket.ticket_number == data.ticket
    )
    ticket = db.scalar(visible_ticket_query(db, user).where(lookup))
    if not ticket:
        raise NotFoundError("Ticket not found.")
    lock_ticket_work(db, ticket.id)
    lock_number_allocation(db, f"SupportHub.BugTicketLinks.{bug_id}")
    db.refresh(bug)
    if bug.status == "NOT_A_BUG":
        raise NotFoundError("Bug not found.")
    report = db.get(PortalBugReport, ticket.id)
    if report and report.status != "APPROVED":
        raise ConflictError(
            "BUG_REVIEW_REQUIRED", "Approve this report in the Bugs review queue before linking it."
        )
    if not db.scalar(
        select(Ticket.id)
        .select_from(Ticket)
        .join(Bug, Bug.id == bug.id)
        .where(Ticket.id == ticket.id, matching_scope())
    ):
        raise ConflictError(
            "INVALID_BUG_SCOPE",
            "The ticket must match the bug's client and branch or product and module scope.",
        )
    link = db.get(BugTicket, ticket.id)
    if not link:
        db.add(BugTicket(ticket_id=ticket.id, bug_id=bug.id))
        try:
            db.commit()
            return {"id": bug_id}
        except IntegrityError:
            db.rollback()
            link = db.get(BugTicket, ticket.id)
            if not link:
                raise
    if link.bug_id != bug_id:
        raise ConflictError("TICKET_ALREADY_LINKED", "This ticket already belongs to another bug.")
    return {"id": bug_id}
