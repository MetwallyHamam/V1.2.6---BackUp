"""Administration and documented, scoped synchronization API."""

import hashlib
import hmac
import json
import secrets
from pathlib import Path
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Query, Security
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.openapi.utils import get_openapi
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.security import APIKeyHeader
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import require_permission
from app.core.config import Settings, get_settings
from app.core.exceptions import (
    AppError,
    AuthenticationError,
    ConflictError,
    NotFoundError,
)
from app.db.session import get_db
from app.modules.clients.models import Client
from app.modules.iam.models import AuditLog, User
from app.modules.integrations.models import SyncConnector, SyncEvent, SyncRecordLink
from app.modules.integrations.sync_schemas import (
    ClientCreateEvent,
    ClientUpdateEvent,
    ConnectorCreated,
    ConnectorRead,
    ConnectorWrite,
    Event,
    LinkWrite,
    Operation,
    PullRequest,
    SyncResult,
    TicketCreateEvent,
    TicketUpdateEvent,
)
from app.modules.integrations.sync_service import (
    actor_for,
    client_scope,
    create_link,
    linked_id,
    mapped_event,
    perform,
    read_path,
    record_result,
)
from app.modules.integrations.sync_transport import OutboundRequest, execute, targets
from app.modules.tickets.models import Ticket
from app.modules.tickets.service import ensure_ticket_access

router = APIRouter(prefix="/integrations/sync", tags=["Integration Sync"])
key_header = APIKeyHeader(name="X-API-Key", scheme_name="MIHUBIntegrationKey", auto_error=False)
Admin = Annotated[User, Depends(require_permission("configuration.manage"))]
DB = Annotated[Session, Depends(get_db)]


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def locked(connector_id: int, db: Session) -> SyncConnector:
    row = db.scalar(select(SyncConnector).where(SyncConnector.id == connector_id)
                    .with_hint(SyncConnector, "WITH (UPDLOCK, HOLDLOCK)", dialect_name="mssql").with_for_update())
    if not row:
        raise NotFoundError("Integration connector does not exist.")
    return row


def authenticated(db: DB, key: Annotated[str | None, Security(key_header)]) -> SyncConnector:
    if not key or not key.startswith("mih_sync_"):
        raise AuthenticationError("INVALID_SYNC_KEY", "A valid integration connector key is required.")
    row = db.scalar(select(SyncConnector).where(SyncConnector.key_prefix == key[:20])
                    .with_hint(SyncConnector, "WITH (UPDLOCK, HOLDLOCK)", dialect_name="mssql").with_for_update())
    if row is None or not row.is_active or not hmac.compare_digest(row.key_hash, digest(key)):
        raise AuthenticationError("INVALID_SYNC_KEY", "A valid integration connector key is required.")
    return row


Connector = Annotated[SyncConnector, Depends(authenticated)]


def read_connector(row: SyncConnector) -> ConnectorRead:
    return ConnectorRead(
        id=row.id, name=row.name, actor_user_id=row.actor_user_id, client_id=row.client_id,
        operations=json.loads(row.operations_json), mappings=json.loads(row.mappings_json),
        key_prefix=row.key_prefix, is_active=row.is_active,
        last_used_at=row.last_used_at.isoformat() if row.last_used_at else None,
    )


def configure(db: Session, row: SyncConnector, data: ConnectorWrite, actor_id: int) -> None:
    if data.client_id is not None and db.get(Client, data.client_id) is None:
        raise NotFoundError("Scoped client does not exist.")
    row.name = data.name
    row.actor_user_id = data.actor_user_id or actor_id
    row.client_id = data.client_id
    row.operations_json = json.dumps(data.operations)
    row.mappings_json = json.dumps(data.mappings)
    for operation in data.operations:
        actor_for(db, row, operation)


def save(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("SYNC_CONFLICT", "Connector name or external record mapping already exists.") from exc


def audit(db: Session, admin: User, connector: SyncConnector, action: str) -> None:
    db.add(AuditLog(actor_user_id=admin.id, entity_type="IntegrationSyncConnector",
                    entity_id=str(connector.id), action=action))


@router.get("/admin/connectors", response_model=list[ConnectorRead])
def connectors(db: DB, _: Admin) -> list[ConnectorRead]:
    return [read_connector(row) for row in db.scalars(select(SyncConnector).order_by(SyncConnector.name))]


@router.post("/admin/connectors", response_model=ConnectorCreated, status_code=201)
def create_connector(data: ConnectorWrite, db: DB, admin: Admin) -> ConnectorCreated:
    key = f"mih_sync_{secrets.token_urlsafe(32)}"
    row = SyncConnector(name=data.name, key_prefix=key[:20], key_hash=digest(key),
                        actor_user_id=admin.id, operations_json="[]", mappings_json="{}", is_active=True)
    configure(db, row, data, admin.id)
    db.add(row)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("SYNC_CONNECTOR_EXISTS", "A connector with that name already exists.") from exc
    audit(db, admin, row, "integration.sync_connector.created")
    save(db)
    return ConnectorCreated(**read_connector(row).model_dump(), api_key=key)


@router.put("/admin/connectors/{connector_id}", response_model=ConnectorRead)
def update_connector(connector_id: int, data: ConnectorWrite, db: DB, admin: Admin) -> ConnectorRead:
    row = locked(connector_id, db)
    configure(db, row, data, row.actor_user_id)
    audit(db, admin, row, "integration.sync_connector.updated")
    save(db)
    return read_connector(row)


@router.post("/admin/connectors/{connector_id}/rotate", response_model=ConnectorCreated)
def rotate_connector(connector_id: int, db: DB, admin: Admin) -> ConnectorCreated:
    row = locked(connector_id, db)
    key = f"mih_sync_{secrets.token_urlsafe(32)}"
    row.key_prefix, row.key_hash, row.is_active = key[:20], digest(key), True
    audit(db, admin, row, "integration.sync_connector.rotated")
    save(db)
    return ConnectorCreated(**read_connector(row).model_dump(), api_key=key)


@router.post("/admin/connectors/{connector_id}/revoke", response_model=ConnectorRead)
def revoke_connector(connector_id: int, db: DB, admin: Admin) -> ConnectorRead:
    row = locked(connector_id, db)
    row.is_active = False
    audit(db, admin, row, "integration.sync_connector.revoked")
    save(db)
    return read_connector(row)


@router.post("/admin/connectors/{connector_id}/links", response_model=SyncResult)
def bind_record(connector_id: int, data: LinkWrite, db: DB, admin: Admin) -> SyncResult:
    row = locked(connector_id, db)
    operation: Operation = "client.update" if data.entity == "client" else "ticket.update"
    actor = actor_for(db, row, operation)
    record = db.get(Client if data.entity == "client" else Ticket, data.record_id)
    if record is None:
        raise NotFoundError("MIHUB record does not exist.")
    if isinstance(record, Ticket):
        if record.archived_at is not None:
            raise NotFoundError("Ticket is archived.")
        ensure_ticket_access(db, actor, record)
        client_scope(db, row, actor, record.client_id)
    else:
        client_scope(db, row, actor, record.id)
    try:
        create_link(db, row, data.entity, data.external_id, data.record_id)
        audit(db, admin, row, "integration.sync_record.linked")
        save(db)
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("SYNC_LINK_EXISTS", "This record or external ID is already linked.") from exc
    return record_result(db, record, data.external_id)


@router.get("/admin/connectors/{connector_id}/events")
def event_history(connector_id: int, db: DB, _: Admin,
                  before_id: int | None = Query(default=None, ge=1),
                  limit: int = Query(default=25, ge=1, le=100)) -> dict[str, object]:
    statement = select(SyncEvent).where(SyncEvent.connector_id == connector_id)
    if before_id is not None:
        statement = statement.where(SyncEvent.id < before_id)
    rows = list(db.scalars(statement.order_by(SyncEvent.id.desc()).limit(limit + 1)))
    return {"items": [
        {"id": row.id, "event_id": row.event_id, "operation": row.operation, "result": json.loads(row.result_json),
         "created_at": row.created_at.isoformat()}
        for row in rows[:limit]
    ], "next_before_id": rows[limit - 1].id if len(rows) > limit else None}


def run(db: Session, connector: SyncConnector, operation: Operation, event: Event) -> SyncResult:
    try:
        return perform(db, connector, operation, event)
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("SYNC_CONFLICT", "A concurrent request or duplicate external record conflicted with this event.") from exc


@router.post("/clients", response_model=SyncResult, status_code=201, summary="Create a client")
def push_client(data: ClientCreateEvent, db: DB, connector: Connector) -> SyncResult:
    return run(db, connector, "client.create", data)


@router.patch("/clients", response_model=SyncResult, summary="Update a linked client")
def patch_client(data: ClientUpdateEvent, db: DB, connector: Connector) -> SyncResult:
    return run(db, connector, "client.update", data)


@router.post("/tickets", response_model=SyncResult, status_code=201, summary="Create a ticket")
def push_ticket(data: TicketCreateEvent, db: DB, connector: Connector) -> SyncResult:
    return run(db, connector, "ticket.create", data)


@router.patch("/tickets", response_model=SyncResult, summary="Update a linked ticket")
def patch_ticket(data: TicketUpdateEvent, db: DB, connector: Connector) -> SyncResult:
    return run(db, connector, "ticket.update", data)


@router.get("/clients/{external_id}", response_model=SyncResult, summary="Read a linked client")
def get_linked_client(external_id: str, db: DB, connector: Connector) -> SyncResult:
    operation: Operation = "client.update" if "client.update" in json.loads(connector.operations_json) else "client.create"
    actor = actor_for(db, connector, operation)
    target = linked_id(db, connector, "client", external_id)
    client_scope(db, connector, actor, target)
    record = db.get(Client, target)
    if record is None:
        raise NotFoundError()
    result = record_result(db, record, external_id)
    return result.model_copy(update={"data": {
        key: getattr(record, key) for key in
        ("name", "is_active", "phone_number", "email", "address", "country", "zone", "timezone")
    }})


@router.get("/tickets/{external_id}", response_model=SyncResult, summary="Read ticket status and current version")
def get_linked_ticket(external_id: str, db: DB, connector: Connector) -> SyncResult:
    operation: Operation = "ticket.update" if "ticket.update" in json.loads(connector.operations_json) else "ticket.create"
    actor = actor_for(db, connector, operation)
    record = db.get(Ticket, linked_id(db, connector, "ticket", external_id))
    if record is None or record.archived_at is not None:
        raise NotFoundError()
    client_scope(db, connector, actor, record.client_id)
    ensure_ticket_access(db, actor, record)
    result = record_result(db, record, external_id)
    return result.model_copy(update={"data": {
        key: getattr(record, key) for key in
        ("client_id", "subject", "description", "priority", "impact", "urgency", "assigned_user_id", "resolution_summary")
    }})


@router.post("/mapped/{operation}", response_model=SyncResult, summary="Receive a custom third-party JSON payload")
def mapped_push(operation: Operation, payload: dict[str, Any], db: DB, connector: Connector) -> SyncResult:
    actor_for(db, connector, operation)
    return run(db, connector, operation, mapped_event(connector, operation, payload))


@router.post("/admin/connectors/{connector_id}/preview/{operation}")
def preview_mapping(connector_id: int, operation: Operation, payload: dict[str, Any], db: DB, _: Admin) -> dict[str, Any]:
    row = locked(connector_id, db)
    actor_for(db, row, operation)
    return mapped_event(row, operation, payload).model_dump(mode="json", exclude_unset=True)


@router.get("/admin/targets")
def list_targets(_: Admin, settings: Annotated[Settings, Depends(get_settings)]) -> list[dict[str, str]]:
    return [{"name": name, "url": target.url, "method": target.method} for name, target in targets(settings).items()]


@router.post("/admin/request")
def outbound_request(data: OutboundRequest, db: DB, admin: Admin,
                     settings: Annotated[Settings, Depends(get_settings)]) -> dict[str, Any]:
    actor_id = admin.id
    db.rollback()
    result = execute(settings, data)
    db.add(AuditLog(actor_user_id=actor_id, entity_type="IntegrationTarget",
                    entity_id=data.target, action="integration.outbound.requested"))
    db.commit()
    return {"response": result}


@router.post("/admin/connectors/{connector_id}/pull")
def pull_records(connector_id: int, data: PullRequest, db: DB, _: Admin,
                 settings: Annotated[Settings, Depends(get_settings)]) -> dict[str, Any]:
    row = locked(connector_id, db)
    if not row.is_active:
        raise ConflictError("SYNC_CONNECTOR_REVOKED", "The connector is revoked.")
    actor_for(db, row, data.operation)
    if data.upsert_clients:
        if data.operation not in {"client.create", "client.update"}:
            raise AppError("SYNC_UPSERT_CLIENT_ONLY", "Automatic upsert supports clients.", 422)
        actor_for(db, row, "client.create")
        actor_for(db, row, "client.update")
    db.rollback()  # never hold a database or connector lock across a remote request
    response = execute(settings, OutboundRequest(target=data.target, query=data.query, body=data.body), pull=True)
    try:
        records = read_path(response, data.items_path)
    except KeyError as exc:
        raise AppError("SYNC_ITEMS_PATH", "The response does not contain the configured items path.", 422) from exc
    if isinstance(records, dict):
        records = [records]
    if not isinstance(records, list) or len(records) > 100 or any(not isinstance(item, dict) for item in records):
        raise AppError("SYNC_PULL_BATCH", "Select an object or an array of up to 100 objects.", 422)
    row = locked(connector_id, db)
    if not row.is_active:
        raise ConflictError("SYNC_CONNECTOR_REVOKED", "The connector was revoked.")
    actor_for(db, row, data.operation)
    events: list[tuple[Operation, Event]] = []
    for item in records:
        operation = data.operation
        if data.upsert_clients:
            candidate = mapped_event(row, "client.create", item, derive_event_id=True)
            linked = db.scalar(select(SyncRecordLink.id).where(
                SyncRecordLink.connector_id == row.id, SyncRecordLink.entity == "client",
                SyncRecordLink.external_id == candidate.external_id,
            ))
            original_create = db.scalar(select(SyncEvent.id).where(
                SyncEvent.connector_id == row.id, SyncEvent.event_id == candidate.event_id,
                SyncEvent.operation == "client.create",
            ))
            operation = "client.update" if linked and not original_create else "client.create"
        events.append((operation, mapped_event(row, operation, item, derive_event_id=True)))
    if not data.apply:
        return {"count": len(events), "preview": [
            {"operation": operation, "event": event.model_dump(mode="json", exclude_unset=True)}
            for operation, event in events
        ]}
    results: list[dict[str, object]] = []
    for operation, event in events:
        row = locked(connector_id, db)
        if not row.is_active:
            results.append({"event_id": event.event_id, "error": "Connector was revoked."})
            break
        try:
            result = run(db, row, operation, event)
            results.append({"event_id": event.event_id, "result": result.model_dump(mode="json")})
        except AppError as exc:
            db.rollback()
            results.append({"event_id": event.event_id, "error": exc.message, "code": exc.code})
    return {"count": len(events), "results": results}


@router.get("/openapi.json", include_in_schema=False)
def integration_openapi() -> dict[str, Any]:
    public_routes = [route for route in router.routes if "/admin/" not in route.path]
    return get_openapi(
        title="MIHUB Client and Ticket Integration API", version="1.0.0",
        description="Scoped API keys, external record IDs and idempotent client/ticket events. Use a stable event_id for retries.",
        routes=public_routes, servers=[{"url": "../../"}],
    )


@router.get("/docs/assets/{name}", include_in_schema=False)
def integration_swagger_asset(name: Literal["swagger-ui-bundle.js", "swagger-ui.css"]) -> FileResponse:
    return FileResponse(Path(__file__).parent / "swagger_assets" / name)


@router.get("/docs", include_in_schema=False, response_class=HTMLResponse)
def integration_swagger() -> HTMLResponse:
    nonce = secrets.token_urlsafe(24)
    response = get_swagger_ui_html(
        openapi_url="openapi.json", title="MIHUB Integration API",
        swagger_js_url="docs/assets/swagger-ui-bundle.js",
        swagger_css_url="docs/assets/swagger-ui.css",
        swagger_favicon_url="data:,",
        swagger_ui_parameters={"persistAuthorization": False, "validatorUrl": None},
    )
    html = response.body.decode().replace("<script>", f'<script nonce="{nonce}">')
    return HTMLResponse(html, headers={
        "Content-Security-Policy": (
            f"default-src 'none'; script-src 'self' 'nonce-{nonce}'; style-src 'self' 'unsafe-inline'; "
            "connect-src 'self'; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
        ),
    })
