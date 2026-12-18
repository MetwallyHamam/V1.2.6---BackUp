"""Transactional synchronization on top of the normal client and ticket lifecycle."""

import hashlib
import json
from typing import Any

from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.core.exceptions import AppError, AuthorizationError, ConflictError, NotFoundError
from app.modules.clients.models import Client, ClientStatus
from app.modules.clients.routes import create_client_record, update_client_record
from app.modules.clients.schemas import ClientCreate, ClientUpdate
from app.modules.iam.models import User
from app.modules.iam.service import effective_permissions
from app.modules.integrations.models import SyncConnector, SyncEvent, SyncRecordLink
from app.modules.integrations.sync_schemas import (
    EVENT_MODELS,
    ClientCreateEvent,
    ClientUpdateEvent,
    Event,
    Operation,
    SyncResult,
    TicketCreateEvent,
    TicketUpdateEvent,
)
from app.modules.tickets.models import Ticket, TicketStatus, TicketType
from app.modules.tickets.routes import edit_ticket_record
from app.modules.tickets.schemas import TicketCreate, TicketEdit, TicketTransition
from app.modules.tickets.service import create_ticket, ensure_ticket_access, transition_ticket


def actor_for(db: Session, connector: SyncConnector, operation: Operation) -> User:
    if operation not in json.loads(connector.operations_json):
        raise AuthorizationError("This connector does not allow the requested operation.")
    user = db.get(User, connector.actor_user_id)
    if not user or not user.is_active or user.require_password_change or user.user_type != "EMPLOYEE":
        raise AuthorizationError("The integration service account is unavailable.")
    permission = {"client.create": "client.manage", "client.update": "client.manage",
                  "ticket.create": "ticket.create"}.get(operation)
    if permission and permission not in effective_permissions(db, user).permissions:
        raise AuthorizationError("The integration service account lacks permission.")
    return user


def client_scope(db: Session, connector: SyncConnector, actor: User, client_id: int) -> None:
    if connector.client_id is not None and connector.client_id != client_id:
        raise AuthorizationError("This connector is restricted to another client.")
    scope = effective_permissions(db, actor).client_scope_ids
    if scope and client_id not in scope:
        raise AuthorizationError("Client is outside the service account scope.")


def linked_id(db: Session, connector: SyncConnector, entity: str, external_id: str) -> int:
    item = db.scalar(select(SyncRecordLink).where(
        SyncRecordLink.connector_id == connector.id,
        SyncRecordLink.entity == entity,
        SyncRecordLink.external_id == external_id,
    ))
    if item is None:
        raise NotFoundError("The external ID is not linked to MIHUB.")
    return item.record_id


def status_id(db: Session, code: str) -> int:
    value = db.scalar(select(ClientStatus.id).where(ClientStatus.code == code.upper()))
    if value is None:
        raise NotFoundError("Client status code does not exist.")
    return value


def record_result(db: Session, record: Client | Ticket, external_id: str) -> SyncResult:
    if isinstance(record, Client):
        status = db.get(ClientStatus, record.status_id)
        return SyncResult(external_id=external_id, entity="client", record_id=record.id,
                          record_number=record.code, status_code=status.code if status else "")
    ticket_status = db.get(TicketStatus, record.status_id)
    return SyncResult(external_id=external_id, entity="ticket", record_id=record.id,
                      record_number=record.ticket_number or "", status_code=ticket_status.code if ticket_status else "",
                      version=record.version)


def create_link(db: Session, connector: SyncConnector, entity: str, external_id: str, record_id: int) -> None:
    db.add(SyncRecordLink(connector_id=connector.id, entity=entity, external_id=external_id, record_id=record_id))
    db.flush()


def perform(db: Session, connector: SyncConnector, operation: Operation, event: Event) -> SyncResult:
    actor = actor_for(db, connector, operation)
    fingerprint = hashlib.sha256(json.dumps(
        [operation, event.model_dump(mode="json", exclude_unset=True)],
        sort_keys=True, separators=(",", ":"),
    ).encode()).hexdigest()
    previous = db.scalar(select(SyncEvent).where(
        SyncEvent.connector_id == connector.id, SyncEvent.event_id == event.event_id,
    ))
    if previous:
        if previous.fingerprint != fingerprint:
            raise ConflictError("SYNC_EVENT_CONFLICT", "The event ID was already used for a different request.")
        return SyncResult.model_validate_json(previous.result_json).model_copy(update={"duplicate": True})

    entity = "client" if operation.startswith("client.") else "ticket"
    if operation.endswith(".create") and db.scalar(select(SyncRecordLink.id).where(
        SyncRecordLink.connector_id == connector.id, SyncRecordLink.entity == entity,
        SyncRecordLink.external_id == event.external_id,
    )):
        raise ConflictError("SYNC_EXTERNAL_ID_EXISTS", "The external ID already exists. Use the update operation.")

    record: Client | Ticket
    if isinstance(event, ClientCreateEvent):
        if connector.client_id is not None or effective_permissions(db, actor).client_scope_ids:
            raise AuthorizationError("A restricted connector cannot create clients.")
        values = event.data.model_dump(exclude_none=True, exclude={"status_code"})
        values["status_id"] = status_id(db, event.data.status_code)
        record = create_client_record(db, ClientCreate.model_validate(values), actor, commit=False)
        create_link(db, connector, entity, event.external_id, record.id)
    elif isinstance(event, ClientUpdateEvent):
        record_id = linked_id(db, connector, entity, event.external_id)
        client_scope(db, connector, actor, record_id)
        values = event.data.model_dump(exclude_unset=True, exclude={"status_code"})
        if event.data.status_code is not None:
            values["status_id"] = status_id(db, event.data.status_code)
        if not values:
            raise AppError("SYNC_EMPTY_UPDATE", "Specify at least one client change.", 422)
        record = update_client_record(db, record_id, ClientUpdate.model_validate(values), actor, commit=False)
    elif isinstance(event, TicketCreateEvent):
        data = event.data
        client_id = data.client_id if data.client_id is not None else linked_id(db, connector, "client", data.client_external_id or "")
        client_scope(db, connector, actor, client_id)
        ticket_type = db.scalar(select(TicketType).where(TicketType.code == data.ticket_type_code.upper()))
        if ticket_type is None:
            raise NotFoundError("Ticket type code does not exist.")
        ticket_values = data.model_dump(exclude={"client_id", "client_external_id", "ticket_type_code"})
        record = create_ticket(db, TicketCreate(
            **ticket_values, client_id=client_id, ticket_type_id=ticket_type.id, source_channel="API",
        ), actor, commit=False)
        create_link(db, connector, entity, event.external_id, record.id)
    elif isinstance(event, TicketUpdateEvent):
        ticket_id = linked_id(db, connector, entity, event.external_id)
        ticket = db.get(Ticket, ticket_id)
        if ticket is None or ticket.archived_at is not None:
            raise NotFoundError("Ticket is unavailable.")
        client_scope(db, connector, actor, ticket.client_id)
        ensure_ticket_access(db, actor, ticket)
        data = event.data
        if ticket.version != data.version:
            raise ConflictError("CONCURRENT_UPDATE", "Read the current ticket version before updating.")
        changes = data.model_dump(exclude_unset=True, exclude={"version", "reason", "status_code", "resolution_summary", "root_cause_summary", "sla_reevaluation_reason"})
        if changes:
            if data.sla_reevaluation_reason:
                changes["sla_reevaluation_reason"] = data.sla_reevaluation_reason
            ticket = edit_ticket_record(db, ticket.id, TicketEdit(
                **changes, version=ticket.version, reason=data.reason,
            ), actor, commit=False)
        if data.status_code:
            current = db.get(TicketStatus, ticket.status_id)
            if current is None or current.code != data.status_code.upper():
                ticket = transition_ticket(db, ticket, TicketTransition(
                    to_status_code=data.status_code.upper(), version=ticket.version, reason=data.reason,
                    resolution_summary=data.resolution_summary, root_cause_summary=data.root_cause_summary,
                ), actor, commit=False, source="INTEGRATION")
        record = ticket
    else:
        raise AppError("SYNC_INVALID_EVENT", "Unsupported synchronization event.", 422)

    result = record_result(db, record, event.external_id)
    db.add(SyncEvent(connector_id=connector.id, event_id=event.event_id, operation=operation,
                     fingerprint=fingerprint, result_json=result.model_dump_json()))
    connector.last_used_at = server_now()
    db.commit()
    return result


def read_path(value: Any, path: str) -> Any:
    for segment in path.split(".") if path else ():
        if not isinstance(value, dict) or segment not in value:
            raise KeyError(path)
        value = value[segment]
    return value


def mapped_event(connector: SyncConnector, operation: Operation, payload: dict[str, Any], *, derive_event_id: bool = False) -> Event:
    mapping = json.loads(connector.mappings_json).get(operation, {})
    if not mapping:
        raise AppError("SYNC_MAPPING_REQUIRED", "Configure the JSON field mapping first.", 422)
    mapped: dict[str, Any] = {"data": {}}
    for target, source in mapping.items():
        try:
            value = read_path(payload, source)
        except KeyError:
            continue
        if target.startswith("data."):
            mapped["data"][target[5:]] = value
        else:
            mapped[target] = value
    if derive_event_id:
        fingerprint = hashlib.sha256(json.dumps(
            [operation, mapped], sort_keys=True, separators=(",", ":"),
        ).encode()).hexdigest()
        mapped["event_id"] = f"pull:{fingerprint}"
    try:
        return EVENT_MODELS[operation].model_validate(mapped)
    except ValidationError as exc:
        errors = [{"field": ".".join(map(str, item["loc"])), "message": item["msg"]}
                  for item in exc.errors(include_input=False, include_context=False)]
        raise AppError("SYNC_MAPPING_INVALID", "Mapped data failed validation.", 422, {"fields": errors}) from exc
