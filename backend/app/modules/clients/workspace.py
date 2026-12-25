import hashlib
import json
import secrets
from calendar import monthrange
from datetime import date, datetime, time, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, Path, Query, Response
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Integer, and_, case, cast, func, or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import require_permission
from app.core.clock import server_now, server_timezone, server_today
from app.core.config import get_settings
from app.core.exceptions import AuthorizationError, ConflictError, NotFoundError
from app.db.session import get_db
from app.modules.clients.models import Client, ClientOverviewShare, ClientWorkPlanItem
from app.modules.iam.models import AuditLog, User
from app.modules.iam.service import effective_permissions
from app.modules.projects.numbering import lock_number_allocation
from app.modules.service_management.models import ChangeRequestDetail, ChangeRequestStatusHistory
from app.modules.tickets.models import Ticket, TicketStatus, TicketType
from app.modules.tickets.service import visible_ticket_query
from app.modules.tickets.work_sessions import CHANGE_DEVELOPMENT_SOURCE

router = APIRouter(tags=["client workspace"])
Period = Literal["MONTH", "QUARTER", "YEAR", "CUSTOM"]


class WorkPlanWrite(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=250)
    section: str = Field(default="", max_length=120)
    details: str = Field(default="", max_length=4000)
    next_step: str = Field(default="", max_length=500)
    owner: str = Field(default="", max_length=150)
    status: Literal["PLANNED", "IN_PROGRESS", "WAITING_CLIENT", "COMPLETED"] = "PLANNED"
    target_date: date | None = None
    published: bool = False
    agenda: bool = False
    position: int = Field(default=0, ge=0, le=10000)


class WorkPlanUpdate(WorkPlanWrite):
    version: int = Field(ge=1)


class OverviewShareWrite(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    label: str = Field(min_length=1, max_length=150)
    period: Period = "MONTH"
    date_from: date | None = None
    date_to: date | None = None
    ticket_ids: list[int] = Field(default_factory=list, max_length=200)
    expires_in_days: int = Field(default=14, ge=1, le=90)
    snapshot: bool = False


def workspace_client(db: Session, actor: User, client_id: int) -> Client:
    access = effective_permissions(db, actor)
    if actor.user_type != "EMPLOYEE" or access.branch_scope_ids or "client.view" not in access.permissions:
        raise AuthorizationError("Client Workspace requires client-wide access.")
    if access.client_scope_ids and client_id not in access.client_scope_ids:
        raise NotFoundError()
    client = db.get(Client, client_id)
    if client is None:
        raise NotFoundError()
    return client


def _audit(db: Session, actor: User, kind: str, row_id: int, action: str) -> None:
    db.add(AuditLog(actor_user_id=actor.id, entity_type=kind, entity_id=str(row_id), action=action))


def _bounds(period: Period, start: date | None, end: date | None) -> tuple[date, date]:
    today = server_today()
    if period == "CUSTOM":
        if not start or not end or start > end or (end - start).days > 3660 or start.year < 1900 or end.year >= 9999:
            raise ConflictError("INVALID_CLIENT_OVERVIEW_PERIOD", "Choose a valid date range of up to ten years.")
        return start, end
    if period == "YEAR":
        return date(today.year, 1, 1), date(today.year, 12, 31)
    month = ((today.month - 1) // 3) * 3 + 1 if period == "QUARTER" else today.month
    last_month = month + 2 if period == "QUARTER" else month
    return date(today.year, month, 1), date(today.year, last_month, monthrange(today.year, last_month)[1])


def _ticket_rows(db: Session, client_id: int, start: date, end: date, *, actor: User | None = None, allowed_ids: list[int] | None = None, record_offset: int = 0) -> tuple[list[dict[str, object]], int, int]:
    if allowed_ids == []:
        return [], 0, 0
    zone = server_timezone()
    after = datetime.combine(start, time.min, zone)
    before = datetime.combine(end + timedelta(days=1), time.min, zone)
    joined = (
        select(Ticket.id, Ticket.ticket_number, Ticket.subject, TicketType.code.label("type"),
               TicketStatus.code.label("status"), ChangeRequestDetail.change_status.label("change_status"))
        .join(TicketType, TicketType.id == Ticket.ticket_type_id)
        .join(TicketStatus, TicketStatus.id == Ticket.status_id)
        .outerjoin(ChangeRequestDetail, ChangeRequestDetail.ticket_id == Ticket.id)
        .where(Ticket.client_id == client_id, Ticket.archived_at.is_(None),
               Ticket.source_channel != CHANGE_DEVELOPMENT_SOURCE)
    )
    cr_closed = (
        select(func.max(ChangeRequestStatusHistory.changed_at))
        .where(ChangeRequestStatusHistory.change_request_id == ChangeRequestDetail.id,
               ChangeRequestStatusHistory.to_status == "CLOSED")
        .correlate(ChangeRequestDetail)
        .scalar_subquery()
    )
    is_cr = TicketType.code == "CHANGE_REQUEST"
    closed = or_(
        and_(is_cr, ChangeRequestDetail.change_status == "CLOSED"),
        and_(~is_cr, TicketStatus.code.in_(["RESOLVED", "CLOSED"])),
    )
    open_now = and_(
        TicketStatus.code != "CANCELLED",
        or_(and_(is_cr, func.coalesce(ChangeRequestDetail.change_status, "").not_in(["CLOSED", "CANCELLED", "REJECTED"])),
            and_(~is_cr, TicketStatus.code.not_in(["RESOLVED", "CLOSED"]))),
    )
    finished_at = case(
        (is_cr, func.coalesce(cr_closed, Ticket.closed_at)),
        else_=func.coalesce(Ticket.resolved_at, Ticket.closed_at),
    )
    joined = joined.add_columns(case((closed, 1), else_=0).label("finished"), finished_at.label("finished_at"))
    joined = joined.where(or_(
        and_(open_now, Ticket.created_at < before),
        and_(closed, finished_at >= after, finished_at < before),
    ))
    if actor is not None:
        joined = joined.where(Ticket.id.in_(visible_ticket_query(db, actor).with_only_columns(Ticket.id).order_by(None)))
    if allowed_ids is not None:
        joined = joined.where(Ticket.id.in_(allowed_ids))
    matched = joined.subquery()
    total, finished_total = db.execute(
        select(func.count(), cast(func.coalesce(func.sum(matched.c.finished), 0), Integer)).select_from(matched)
    ).one()
    rows = db.execute(joined.order_by(Ticket.updated_at.desc(), Ticket.id.desc()).offset(record_offset).limit(200)).mappings()
    return [
        {
            "id": row["id"], "number": row["ticket_number"], "title": row["subject"],
            "kind": "CR" if row["type"] == "CHANGE_REQUEST" else "TICKET",
            "status": row["change_status"] or row["status"],
            "finished": bool(row["finished"]), "finished_at": row["finished_at"],
        }
        for row in rows
    ], total - finished_total, finished_total


def _plan(db: Session, client_id: int, *, published: bool = False, agenda: bool = False) -> list[ClientWorkPlanItem]:
    query = select(ClientWorkPlanItem).where(
        ClientWorkPlanItem.client_id == client_id, ClientWorkPlanItem.archived_at.is_(None),
    )
    if published:
        query = query.where(ClientWorkPlanItem.published.in_([True]))
    if agenda:
        query = query.where(ClientWorkPlanItem.agenda.in_([True]), ClientWorkPlanItem.status != "COMPLETED")
    return list(db.scalars(query.order_by(ClientWorkPlanItem.position, ClientWorkPlanItem.id)))


def _plan_row(item: ClientWorkPlanItem, *, internal: bool = False, linked_ids: set[int] | None = None) -> dict:
    data = {name: getattr(item, name) for name in WorkPlanWrite.model_fields if name not in {"published", "position"}}
    data["id"] = item.id
    if internal:
        data.update(published=item.published, position=item.position, version=item.version, linked_ticket_id=item.linked_ticket_id)
    if linked_ids is not None and item.linked_ticket_id in linked_ids:
        data["linked_ticket_id"] = item.linked_ticket_id
    return data


def _overview(db: Session, client: Client, period: Period, start: date | None, end: date | None, *, actor: User | None = None, allowed_ids: list[int] | None = None, record_offset: int = 0) -> dict[str, object]:
    start, end = _bounds(period, start, end)
    rows, open_total, finished_total = _ticket_rows(db, client.id, start, end, actor=actor, allowed_ids=allowed_ids, record_offset=record_offset)
    return {
        "client_name": client.name, "date_from": start, "date_to": end, "generated_at": server_now(),
        "open": [row for row in rows if not row["finished"]],
        "finished": [row for row in rows if row["finished"]],
        "open_total": open_total, "finished_total": finished_total,
        "truncated": open_total + finished_total > len(rows),
        "agenda": [_plan_row(item) for item in _plan(db, client.id, published=True, agenda=True)],
    }


@router.get("/clients/{client_id}/workspace")
def get_workspace(
    client_id: int, period: Period = "MONTH", date_from: date | None = None, date_to: date | None = None,
    record_offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db), actor: User = Depends(require_permission("client.view")),
) -> dict:
    client = workspace_client(db, actor, client_id)
    return {
        **_overview(db, client, period, date_from, date_to, actor=actor, record_offset=record_offset),
        "work_plan": [_plan_row(item, internal=True) for item in _plan(db, client_id)],
    }


@router.get("/clients/{client_id}/workspace/meeting-agenda")
def workspace_meeting_agenda(
    client_id: int, db: Session = Depends(get_db), actor: User = Depends(require_permission("client.view")),
) -> list[dict]:
    workspace_client(db, actor, client_id)
    return [_plan_row(item) for item in _plan(db, client_id, agenda=True)]


@router.post("/clients/{client_id}/workspace/items", status_code=201)
def create_plan_item(
    client_id: int, data: WorkPlanWrite, db: Session = Depends(get_db),
    actor: User = Depends(require_permission("client.manage")),
) -> dict:
    workspace_client(db, actor, client_id)
    item = ClientWorkPlanItem(client_id=client_id, version=1, **data.model_dump())
    db.add(item)
    db.flush()
    _audit(db, actor, "ClientWorkPlanItem", item.id, "client.work_plan.created")
    db.commit()
    return _plan_row(item, internal=True)


def lock_plan_item(db: Session, client_id: int, item_id: int) -> ClientWorkPlanItem:
    lock_number_allocation(db, f"MIHUB.ClientWorkPlanItem.{item_id}")
    item = db.scalar(select(ClientWorkPlanItem).where(
        ClientWorkPlanItem.id == item_id, ClientWorkPlanItem.client_id == client_id,
        ClientWorkPlanItem.archived_at.is_(None),
    ).with_for_update().execution_options(populate_existing=True))
    if item is None:
        raise NotFoundError()
    return item


@router.patch("/clients/{client_id}/workspace/items/{item_id}")
def update_plan_item(
    client_id: int, item_id: int, data: WorkPlanUpdate, db: Session = Depends(get_db),
    actor: User = Depends(require_permission("client.manage")),
) -> dict:
    workspace_client(db, actor, client_id)
    item = lock_plan_item(db, client_id, item_id)
    if item.version != data.version:
        raise ConflictError("CONCURRENT_UPDATE", "The work plan item changed. Refresh and try again.")
    for key, value in data.model_dump(exclude={"version"}).items():
        setattr(item, key, value)
    item.version += 1
    _audit(db, actor, "ClientWorkPlanItem", item.id, "client.work_plan.updated")
    db.commit()
    return _plan_row(item, internal=True)


@router.delete("/clients/{client_id}/workspace/items/{item_id}", status_code=204)
def archive_plan_item(
    client_id: int, item_id: int, version: int, db: Session = Depends(get_db),
    actor: User = Depends(require_permission("client.manage")),
) -> None:
    workspace_client(db, actor, client_id)
    item = lock_plan_item(db, client_id, item_id)
    if item.version != version:
        raise ConflictError("CONCURRENT_UPDATE", "The work plan item changed. Refresh and try again.")
    item.archived_at = server_now()
    item.version += 1
    _audit(db, actor, "ClientWorkPlanItem", item.id, "client.work_plan.archived")
    db.commit()


def _share_row(share: ClientOverviewShare) -> dict:
    return {
        "id": share.id, "label": share.label, "snapshot": share.snapshot_json is not None,
        "period": share.period, "created_at": share.created_at, "expires_at": share.expires_at,
        "revoked_at": share.revoked_at,
    }


@router.get("/clients/{client_id}/workspace/shares")
def list_shares(
    client_id: int, db: Session = Depends(get_db), actor: User = Depends(require_permission("client.manage")),
) -> list[dict]:
    workspace_client(db, actor, client_id)
    return [_share_row(row) for row in db.scalars(
        select(ClientOverviewShare).where(ClientOverviewShare.client_id == client_id)
        .order_by(ClientOverviewShare.created_at.desc(), ClientOverviewShare.id.desc()).limit(100)
    )]


@router.post("/clients/{client_id}/workspace/shares", status_code=201)
def create_share(
    client_id: int, data: OverviewShareWrite, db: Session = Depends(get_db),
    actor: User = Depends(require_permission("client.manage")),
) -> dict:
    client = workspace_client(db, actor, client_id)
    start, end = _bounds(data.period, data.date_from, data.date_to)
    ids = list(dict.fromkeys(data.ticket_ids))
    if ids:
        visible_ids = set(db.scalars(
            visible_ticket_query(db, actor).with_only_columns(Ticket.id).where(
                Ticket.client_id == client_id, Ticket.id.in_(ids), Ticket.source_channel != CHANGE_DEVELOPMENT_SOURCE,
            )
        ))
        if visible_ids != set(ids):
            raise NotFoundError("One or more selected records are outside this client workspace.")

    now = server_now()
    token = secrets.token_urlsafe(32)
    row = ClientOverviewShare(
        client_id=client_id, token_hash=hashlib.sha256(token.encode()).hexdigest(),
        label=data.label, period=data.period, date_from=start if data.period == "CUSTOM" else None,
        date_to=end if data.period == "CUSTOM" else None, ticket_ids_json=json.dumps(ids),
        snapshot_json=json.dumps(jsonable_encoder(
            _overview(db, client, data.period, data.date_from, data.date_to, allowed_ids=ids)
        ), ensure_ascii=False) if data.snapshot else None,
        created_at=now, expires_at=now + timedelta(days=data.expires_in_days),
    )
    db.add(row)
    db.flush()
    _audit(db, actor, "ClientOverviewShare", row.id, "client.workspace.share_created")
    db.commit()
    return {**_share_row(row), "url": f"{get_settings().frontend_base_url.rstrip('/')}/shared/client-overview/{token}"}


@router.post("/clients/{client_id}/workspace/shares/{share_id}/revoke")
def revoke_share(
    client_id: int, share_id: int, db: Session = Depends(get_db),
    actor: User = Depends(require_permission("client.manage")),
) -> dict:
    workspace_client(db, actor, client_id)
    row = db.scalar(select(ClientOverviewShare).where(
        ClientOverviewShare.id == share_id, ClientOverviewShare.client_id == client_id,
    ))
    if row is None:
        raise NotFoundError()
    if row.revoked_at is None:
        row.revoked_at = server_now()
        _audit(db, actor, "ClientOverviewShare", row.id, "client.workspace.share_revoked")
        db.commit()
    return _share_row(row)


@router.get("/public/client-overview/{token}")
def public_overview(
    response: Response, token: str = Path(min_length=32, max_length=64), db: Session = Depends(get_db),
) -> dict:
    response.headers["Cache-Control"] = "no-store"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Robots-Tag"] = "noindex, nofollow"
    row = db.scalar(select(ClientOverviewShare).where(
        ClientOverviewShare.token_hash == hashlib.sha256(token.encode()).hexdigest(),
        ClientOverviewShare.revoked_at.is_(None), ClientOverviewShare.expires_at > server_now(),
    ))
    if row is None:
        raise NotFoundError("This overview link is invalid or expired.")
    client = db.get(Client, row.client_id)
    if client is None or not client.is_active:
        raise NotFoundError("This overview link is invalid or expired.")
    content = json.loads(row.snapshot_json) if row.snapshot_json is not None else _overview(
        db, client, row.period, row.date_from, row.date_to, allowed_ids=json.loads(row.ticket_ids_json),
    )
    return {**content, "label": row.label, "snapshot": row.snapshot_json is not None}


@router.get("/portal/client-work-plan")
def portal_work_plan(
    client_id: int, db: Session = Depends(get_db),
    user: User = Depends(require_permission("portal.client_profile.view")),
) -> list[dict]:
    from app.modules.client_portal.routes import require_portal_client

    require_portal_client(db, user, client_id)
    items = _plan(db, client_id, published=True)
    ids = {item.linked_ticket_id for item in items if item.linked_ticket_id is not None}
    visible = set(db.scalars(
        visible_ticket_query(db, user).with_only_columns(Ticket.id).where(Ticket.client_id == client_id, Ticket.id.in_(ids))
    )) if ids else set()
    return [_plan_row(item, linked_ids=visible) for item in items]
