"""Contract-anchored preventive maintenance schedules."""

from datetime import datetime, time, timedelta, tzinfo
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.clock import as_server_time, server_now, server_today
from app.core.exceptions import AuthorizationError, ConflictError
from app.modules.clients.models import Client
from app.modules.contracts.models import Contract, ContractClientLink
from app.modules.iam.models import AuditLog, User
from app.modules.iam.service import effective_permissions
from app.modules.notifications.models import Notification
from app.modules.service_checklists.models import (
    ServiceChecklistOccurrence,
    ServiceChecklistSchedule,
    ServiceChecklistTemplate,
    ServiceChecklistTemplateItem,
)
from app.modules.service_checklists.schemas import OccurrenceCreate

TEMPLATE_CODE = "CLIENT-PREVENTIVE-MAINTENANCE"
DEFAULT_INTERVAL_DAYS = 30
DEFAULT_DURATION_MINUTES = 120
TASKS = (
    ("BACKUP_DATABASE", "Backup database", "DATABASE", "Verify the database backup was created successfully and can be located."),
    ("BACKUP_PUBLISH", "Backup Publish", "SYSTEM_FOLDER", "Verify the application Publish folder backup and record its location."),
    ("BACKUP_SERVICES", "Backup services", "SERVICE", "Verify the backup of application services and their configuration."),
    ("BACKUP_DOCTOR_TEMPLATES", "Backup doctor templates", "SYSTEM_FOLDER", "Verify the doctor templates backup and record its location."),
    ("BACKUP_DOCTOR_PROFILES", "Backup doctor profiles", "PROFILE", "Verify the doctor profiles backup and record its location."),
    ("LOG_CLEANUP", "Log cleanup", "CUSTOM", "Verify cleanup of eligible application logs according to the approved retention settings and record the log location."),
)


def validate_client_checklist_engineer(db: Session, actor: User, user_id: int | None) -> None:
    if not set(effective_permissions(db, actor).permissions) & {
        "service_checklist.schedule.manage", "service_checklist.reassign",
    }:
        raise AuthorizationError("Checklist engineer assignment requires checklist scheduling or reassignment permission.")
    if user_id is None:
        return
    engineer = db.get(User, user_id)
    if not engineer or not engineer.is_active or engineer.user_type != "EMPLOYEE":
        raise ConflictError("CHECKLIST_ENGINEER_INVALID", "Select an active employee for the checklist.")


def maintenance_template(db: Session, actor: User) -> ServiceChecklistTemplate:
    query = select(ServiceChecklistTemplate).where(ServiceChecklistTemplate.code == TEMPLATE_CODE)
    if db.get_bind().dialect.name == "mssql":
        query = query.with_hint(ServiceChecklistTemplate, "WITH (UPDLOCK, HOLDLOCK)", "mssql")
    template = db.scalar(query)
    if template:
        if not template.is_active or template.publication_status != "PUBLISHED":
            raise ConflictError("CHECKLIST_TEMPLATE_INACTIVE", "Publish the client preventive maintenance template before provisioning checklists.")
        return template
    template = ServiceChecklistTemplate(
        code=TEMPLATE_CODE, name="Client preventive maintenance", schedule_mode="SCHEDULED",
        description="Contract-delivery anchored backup verification and log cleanup.",
        publication_status="PUBLISHED", is_default=False, version=1, created_by_user_id=actor.id,
    )
    db.add(template)
    db.flush()
    for index, (code, title, resource_type, instructions) in enumerate(TASKS):
        db.add(ServiceChecklistTemplateItem(
            template_id=template.id, item_code=code, title=title, resource_type=resource_type,
            instructions=instructions, display_order=index, is_required=True,
            responsibility="MILLENSYS", evidence_type="LINK", evidence_required=True,
        ))
    db.flush()
    return template


def eligible_contract(db: Session, client_id: int, preferred_id: int | None = None) -> Contract | None:
    from sqlalchemy import case

    return db.scalar(select(Contract).where(
        Contract.is_active.in_([True]), Contract.status == "ACTIVE", Contract.is_shared_default.in_([False]),
        Contract.delivery_date.is_not(None), Contract.delivery_date <= Contract.end_date,
        Contract.end_date >= server_today(),
        or_(Contract.client_id == client_id, Contract.client_links.any(ContractClientLink.client_id == client_id)),
    ).order_by(
        case((Contract.id == preferred_id, 0), else_=1), Contract.delivery_date, Contract.id,
    ).limit(1))


def contract_anchor(contract: Contract) -> datetime:
    assert contract.delivery_date is not None
    zone: tzinfo | None
    try:
        zone = ZoneInfo(contract.timezone)
    except (ZoneInfoNotFoundError, ValueError):
        zone = server_now().tzinfo
    return datetime.combine(contract.delivery_date, time(hour=9), tzinfo=zone)


def current_cycle(anchor: datetime, interval_days: int) -> datetime:
    elapsed = max(0, (server_now().astimezone(anchor.tzinfo).date() - anchor.date()).days)
    return anchor + timedelta(days=(elapsed // interval_days) * interval_days)


def schedule_allows_date(db: Session, schedule: ServiceChecklistSchedule, scheduled_at: datetime) -> bool:
    if not schedule.is_contract_managed:
        return True
    contract = db.get(Contract, schedule.contract_id) if schedule.contract_id else None
    if not contract or not contract.is_active or contract.status != "ACTIVE" or not contract.delivery_date:
        return False
    date_in_contract = as_server_time(scheduled_at).astimezone(contract_anchor(contract).tzinfo).date()
    return bool(schedule.is_active and not schedule.is_paused and contract.end_date >= server_today() and contract.delivery_date <= date_in_contract <= contract.end_date)


def _open_occurrences(db: Session, schedule: ServiceChecklistSchedule) -> list[ServiceChecklistOccurrence]:
    return list(db.scalars(select(ServiceChecklistOccurrence).where(
        ServiceChecklistOccurrence.schedule_id == schedule.id,
        ServiceChecklistOccurrence.status.in_(["SCHEDULED", "IN_PROGRESS", "BLOCKED"]),
    )))


def sync_contract_checklists(db: Session, client_ids: set[int], actor: User) -> int:
    """Provision one managed recurring checklist per client once delivery is known."""
    from app.modules.service_checklists.routes import (
        create_occurrence_row,
        sync_occurrence_ticket_tasks,
        sync_ticket_status,
    )
    from app.modules.tickets.models import Ticket, TicketAssignmentHistory

    created = 0
    for client_id in sorted(client_ids):
        query = select(Client).where(Client.id == client_id)
        if db.get_bind().dialect.name == "mssql":
            query = query.with_hint(Client, "WITH (UPDLOCK, HOLDLOCK)", "mssql")
        client = db.scalar(query)
        if not client:
            continue
        schedule = db.scalar(select(ServiceChecklistSchedule).where(
            ServiceChecklistSchedule.client_id == client.id, ServiceChecklistSchedule.is_contract_managed.in_([True]),
        ))
        contract = eligible_contract(db, client.id, schedule.contract_id if schedule else None) if client.is_active else None
        if not contract:
            if schedule and schedule.is_active:
                schedule.is_active = False
                schedule.version += 1
                for occurrence in _open_occurrences(db, schedule):
                    if occurrence.status == "SCHEDULED":
                        occurrence.status = "CANCELLED"
                        occurrence.cancelled_at = server_now()
                        occurrence.version += 1
                        sync_ticket_status(db, occurrence, actor, "CANCELLED", "Contract checklist coverage ended")
            continue
        assert contract.delivery_date is not None
        anchor = contract_anchor(contract)
        engineer = db.get(User, client.checklist_engineer_user_id) if client.checklist_engineer_user_id else None
        assigned = engineer.id if engineer and engineer.is_active and engineer.user_type == "EMPLOYEE" else None
        first = schedule is None
        if schedule is None:
            template = maintenance_template(db, actor)
            # Reuse a manually configured schedule for the same system template if one already exists.
            schedule = db.scalar(select(ServiceChecklistSchedule).where(
                ServiceChecklistSchedule.client_id == client.id, ServiceChecklistSchedule.template_id == template.id,
                ServiceChecklistSchedule.is_active.in_([True]),
            ).order_by(ServiceChecklistSchedule.id).limit(1))
            if schedule is None:
                schedule = ServiceChecklistSchedule(
                    name=f"{client.name[:165]} - preventive maintenance", template_id=template.id, client_id=client.id,
                    assigned_user_id=assigned, starts_at=anchor, next_generate_at=current_cycle(anchor, DEFAULT_INTERVAL_DAYS),
                    interval_days=DEFAULT_INTERVAL_DAYS, duration_minutes=DEFAULT_DURATION_MINUTES,
                    timezone=contract.timezone, created_by_user_id=actor.id, is_contract_managed=True, contract_id=contract.id,
                )
                db.add(schedule)
                db.flush()
            else:
                schedule.is_contract_managed = True
                client.checklist_engineer_user_id = assigned or schedule.assigned_user_id
                assigned = client.checklist_engineer_user_id
            created += 1
        previous_anchor = as_server_time(schedule.starts_at)
        changed_anchor = previous_anchor != as_server_time(anchor)
        was_inactive = not schedule.is_active
        previous_assignee = schedule.assigned_user_id
        changed_contract = schedule.contract_id != contract.id
        schedule.contract_id = contract.id
        schedule.is_active = True
        schedule.starts_at = anchor
        schedule.timezone = contract.timezone
        schedule.assigned_user_id = assigned
        if changed_anchor or was_inactive:
            schedule.next_generate_at = current_cycle(anchor, schedule.interval_days)
        if changed_anchor or was_inactive or previous_assignee != assigned or changed_contract:
            schedule.version += 1
        existing_open = _open_occurrences(db, schedule)
        for occurrence in existing_open:
            occurrence_day = as_server_time(occurrence.scheduled_at).astimezone(anchor.tzinfo).date()
            if occurrence.status == "SCHEDULED" and (changed_anchor or not (contract.delivery_date <= occurrence_day <= contract.end_date)):
                occurrence.status = "CANCELLED"
                occurrence.cancelled_at = server_now()
                occurrence.version += 1
                sync_ticket_status(db, occurrence, actor, "CANCELLED", "Contract checklist delivery schedule changed")
                continue
            ticket = db.get(Ticket, occurrence.ticket_id) if occurrence.ticket_id else None
            if occurrence.assigned_user_id != assigned:
                occurrence.assigned_user_id = assigned
                occurrence.version += 1
                if ticket:
                    ticket.assigned_user_id = assigned
                    ticket.version += 1
                    sync_occurrence_ticket_tasks(db, occurrence)
                    db.add(TicketAssignmentHistory(ticket_id=ticket.id, assigned_user_id=assigned,
                        assigned_by_user_id=actor.id, reason="Dedicated checklist engineer updated", created_at=server_now()))
            if ticket and changed_contract:
                ticket.contract_id = contract.id
                ticket.version += 1
        db.flush()
        if not schedule.is_paused and not _open_occurrences(db, schedule):
            due_start = current_cycle(anchor, schedule.interval_days) if first or changed_anchor or was_inactive else schedule.next_generate_at
            # Preserve delivery cadence and never overwrite an existing historical event.
            while schedule_allows_date(db, schedule, due_start):
                existing = db.scalar(select(ServiceChecklistOccurrence.id).where(
                    ServiceChecklistOccurrence.template_id == schedule.template_id,
                    ServiceChecklistOccurrence.client_id == client.id,
                    ServiceChecklistOccurrence.scheduled_at == due_start,
                ))
                if not existing:
                    create_occurrence_row(db, OccurrenceCreate(
                        template_id=schedule.template_id, client_id=client.id, assigned_user_id=assigned,
                        scheduled_at=due_start, due_at=due_start + timedelta(minutes=schedule.duration_minutes),
                        recurrence_days=schedule.interval_days,
                    ), actor, schedule_id=schedule.id, carry_forward_items=False)
                    schedule.next_generate_at = due_start + timedelta(days=schedule.interval_days)
                    break
                due_start += timedelta(days=schedule.interval_days)
        if assigned and (first or previous_assignee != assigned):
            key = f"contract-checklist-assignment:{schedule.id}:{assigned}:v{schedule.version}"
            if not db.scalar(select(Notification.id).where(Notification.deduplication_key == key)):
                db.add(Notification(recipient_user_id=assigned, notification_type="SERVICE_CHECKLIST_ASSIGNED",
                                    severity="INFO", title=f"Preventive checklist assigned: {client.name}"[:200],
                                    message="Verify the client backups and log cleanup in My Checklists.",
                                    deep_link="/service-checklists?view=mine", deduplication_key=key))
        if first or changed_anchor or changed_contract or was_inactive or previous_assignee != assigned:
            db.add(AuditLog(actor_user_id=actor.id, entity_type="ServiceChecklistSchedule", entity_id=str(schedule.id),
                            action="service_checklist.contract_provisioned" if first else "service_checklist.contract_reconciled"))
    return created
