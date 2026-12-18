import json
from datetime import date, datetime, time, timedelta

from sqlalchemy import or_, select, text
from sqlalchemy.orm import Session

from app.core.clock import server_timezone, server_today
from app.modules.clients.models import Branch, Client, Product, ProductModule
from app.modules.configuration.models import SiteSetting
from app.modules.contracts.access import can_receive_renewal
from app.modules.contracts.models import (
    Contract,
    ContractClientLink,
    ContractCoverage,
    ContractExpirationNotificationDelivery,
    ContractRenewalLine,
    ContractRenewalOpportunity,
    ContractRenewalTask,
    ContractType,
    SlaPolicy,
    SlaTarget,
)
from app.modules.contracts.service import CONTEXT_FIELDS, effective_coverage_terms
from app.modules.iam.models import AuditLog, User
from app.modules.iam.service import effective_permissions
from app.modules.notifications.models import EventOutbox, Notification
from app.modules.visits.models import ClientVisitEntitlement

REMINDER_DAYS = (60, 30, 14, 7, 0)


def warranty_has_full_service_successor(
    db: Session, warranty: Contract, *, include_historical: bool = False
) -> bool:
    fully_covered, _ = warranty_transition_coverage(db, warranty, server_today(), include_historical=include_historical)
    return fully_covered


def warranty_transition_coverage(
    db: Session, warranty: Contract, today: date, *, include_historical: bool,
    late_service_starts: dict[int | None, date] | None = None,
) -> tuple[bool, set[int] | None]:
    """Return completion and uncovered rule IDs. None represents contract-wide scope."""
    if warranty.end_date == date.max:
        return False, None
    first_day = warranty.end_date + timedelta(days=1)
    renewals = db.scalars(select(ContractRenewalOpportunity).where(
        ContractRenewalOpportunity.source_contract_id == warranty.id,
        ContractRenewalOpportunity.successor_contract_id.is_not(None),
    )).all()
    approved: dict[int, Contract] = {}
    for renewal in renewals:
        successor = db.get(Contract, renewal.successor_contract_id)
        historical = include_historical and renewal.stage == "CLOSED" and renewal.outcome in {"RENEWED", "PARTIAL"}
        if successor is None or successor.start_date < first_day:
            continue
        if late_service_starts is None and successor.start_date != first_day:
            continue
        if service_successor_ready(
            db, warranty, successor, successor.start_date, today, include_expired=historical,
        ):
            approved[renewal.id] = successor
    source_rows = db.scalars(select(ContractCoverage).where(
        ContractCoverage.contract_id == warranty.id,
    )).all()
    if warranty.coverage_validation_level == "CONTRACT" or not source_rows:
        start = min((
            successor.start_date for successor in approved.values()
            if successor.coverage_validation_level == "CONTRACT" or not db.scalar(
                select(ContractCoverage.id).where(ContractCoverage.contract_id == successor.id).limit(1)
            )
        ), default=None)
        if late_service_starts is not None and start is not None and start > first_day:
            late_service_starts[None] = start
        return start == first_day, None
    mappings: dict[int, list[ContractRenewalLine]] = {}
    for line in db.scalars(select(ContractRenewalLine).where(
        ContractRenewalLine.opportunity_id.in_(list(approved)),
        ContractRenewalLine.outcome.in_(("RENEWED", "CHANGED")),
        ContractRenewalLine.successor_coverage_id.is_not(None),
    )):
        mappings.setdefault(line.coverage_id, []).append(line)
    uncovered = set()
    has_coverage = False
    for row in source_rows:
        terms = effective_coverage_terms(db, row, warranty.end_date)
        if terms is None or not terms[0]:
            continue
        has_coverage = True
        start = min((
            successor.start_date
            for line in mappings.get(row.id, ())
            if service_successor_matches_rule(
                db, warranty, row, terms[1], (successor := approved[line.opportunity_id]), line, successor.start_date,
            )
        ), default=None)
        if start != first_day:
            uncovered.add(row.id)
            if late_service_starts is not None and start is not None:
                late_service_starts[row.id] = start
    return has_coverage and not uncovered, uncovered


def _warranty_reminder_scope(db: Session, warranty: Contract, uncovered: set[int] | None) -> str:
    def client_names(client_ids: set[int]) -> str:
        return ", ".join(db.scalars(
            select(Client.name).where(Client.id.in_(client_ids)).order_by(Client.name)
        ))

    clients = "All clients" if warranty.applies_to_all_clients else client_names(warranty.customer_ids)
    if uncovered is None:
        return f"Clients: {clients}. Outstanding coverage: contract-wide."
    if not uncovered:
        return f"Clients: {clients}. Review the warranty coverage rules."
    scopes = []
    for row in db.scalars(select(ContractCoverage).where(
        ContractCoverage.id.in_(uncovered),
    ).order_by(ContractCoverage.id)):
        terms = effective_coverage_terms(db, row, warranty.end_date)
        scope_clients = client_names(terms[1]) if terms and terms[1] else clients
        branch = db.get(Branch, row.branch_id) if row.branch_id else None
        product = db.get(Product, row.product_id) if row.product_id else None
        module = db.get(ProductModule, row.product_module_id) if row.product_module_id else None
        scope = [scope_clients, branch.name if branch else "Client-wide"]
        scope.append(product.name if product else "All products" if not module else module.name)
        if product and module:
            scope.append(module.name)
        scopes.append(" / ".join(scope))
    return "Outstanding coverage: " + "; ".join(dict.fromkeys(scopes)) + "."


def _warranty_reminder_renewals(
    db: Session, open_renewals: list[ContractRenewalOpportunity], uncovered: set[int] | None,
) -> list[ContractRenewalOpportunity]:
    if uncovered is None or not open_renewals:
        return open_renewals
    lines_by_renewal: dict[int, list[ContractRenewalLine]] = {}
    for line in db.scalars(select(ContractRenewalLine).where(
        ContractRenewalLine.opportunity_id.in_([renewal.id for renewal in open_renewals]),
    )):
        lines_by_renewal.setdefault(line.opportunity_id, []).append(line)
    return [
        renewal for renewal in open_renewals
        if (renewal.successor_contract_id is None and renewal.id not in lines_by_renewal)
        or any(
            line.coverage_id in uncovered and line.outcome not in {"LOST", "EXCLUDED"}
            and (renewal.successor_contract_id is None or line.successor_coverage_id is not None)
            for line in lines_by_renewal.get(renewal.id, ())
        )
    ]


def service_successor_ready(
    db: Session, warranty: Contract, successor: Contract, first_day: date, today: date, *, include_expired: bool
) -> bool:
    historical = include_expired and successor.status == "EXPIRED" and successor.end_date < today
    if not (historical or (successor.status == "ACTIVE" and successor.is_active)) or not (
        successor.start_date == first_day <= successor.end_date
    ):
        return False
    service_type = db.get(ContractType, successor.contract_type_id) if successor.contract_type_id else None
    if service_type is None or service_type.code != "SERVICE":
        return False
    if not successor.applies_to_all_clients and (
        warranty.applies_to_all_clients or not warranty.customer_ids.issubset(successor.customer_ids)
    ):
        return False
    if historical or not successor.has_sla:
        return True
    policy = db.get(SlaPolicy, successor.sla_policy_id) if successor.sla_policy_id else None
    return bool(
        policy is not None and policy.is_active and policy.contract_id in {None, successor.id}
        and db.scalar(select(SlaTarget.id).where(SlaTarget.policy_id == policy.id).limit(1))
    )


def service_successor_matches_rule(
    db: Session, warranty: Contract, row: ContractCoverage, clients: set[int],
    successor: Contract, line: ContractRenewalLine, first_day: date,
) -> bool:
    mapped = db.get(ContractCoverage, line.successor_coverage_id)
    if mapped is None or mapped.contract_id != successor.id or any(
        getattr(mapped, field) != getattr(row, field) for field in CONTEXT_FIELDS
    ):
        return False
    if warranty.coverage_validation_level != successor.coverage_validation_level and any(
        getattr(row, field) is not None for field in CONTEXT_FIELDS if field != "product_id"
    ):
        return False
    target = effective_coverage_terms(db, mapped, first_day)
    return bool(target and target[0] and (
        not target[1] or (
            (clients or not warranty.applies_to_all_clients)
            and (clients or warranty.customer_ids).issubset(target[1])
        )
    ))


def _queue_overdue_warranty_follow_up(
    db: Session, warranty: Contract, recipients: list[User], today: date,
) -> bool:
    key = f"warranty-overdue:{warranty.end_date.isoformat()}"
    renewals = list(db.scalars(
        select(ContractRenewalOpportunity)
        .where(ContractRenewalOpportunity.source_contract_id == warranty.id)
        .order_by(ContractRenewalOpportunity.id.desc())
    ))
    if any(item.idempotency_key == key for item in renewals):
        return False
    fully_covered, uncovered = warranty_transition_coverage(db, warranty, today, include_historical=True)
    if fully_covered or (uncovered is not None and not uncovered):
        return False
    open_renewals = [item for item in renewals if item.stage != "CLOSED"]
    unlinked = {item.id for item in open_renewals if item.successor_contract_id is None}
    linked = {
        item.id for item in open_renewals if item.successor_contract_id is not None
        and (successor := db.get(Contract, item.successor_contract_id)) is not None
        and successor.status in {"DRAFT", "ACTIVE"} and successor.is_active and successor.end_date >= today
    }
    if uncovered is None and (unlinked or linked):
        return False
    if uncovered is not None and (unlinked or linked):
        working_lines = db.scalars(select(ContractRenewalLine).where(
            ContractRenewalLine.opportunity_id.in_(unlinked | linked),
            ContractRenewalLine.outcome.notin_(("LOST", "EXCLUDED")),
        ))
        uncovered.difference_update(
            line.coverage_id for line in working_lines
            if line.opportunity_id in unlinked or line.successor_coverage_id is not None
        )
        if not uncovered:
            return False
    owner_ids = dict.fromkeys([
        *(item.owner_user_id for item in open_renewals),
        *(item.owner_user_id for item in renewals),
        *(user.id for user in recipients),
    ])
    owner = next((
        user for user_id in owner_ids
        if (user := db.get(User, user_id)) is not None and can_receive_renewal(db, user, warranty)
    ), None)
    if owner is None:
        return False
    reason = "Review warranty coverage that expired without a confirmed Service successor."
    item = ContractRenewalOpportunity(
        source_contract_id=warranty.id,
        idempotency_key=key,
        stage="IDENTIFIED",
        owner_user_id=owner.id,
        target_close_date=warranty.end_date,
        reason=reason,
        created_by_user_id=owner.id,
    )
    db.add(item)
    db.flush()
    coverage_ids = sorted(uncovered or ())
    db.add_all(
        ContractRenewalLine(opportunity_id=item.id, coverage_id=coverage_id, outcome="PENDING")
        for coverage_id in coverage_ids
    )
    db.add(ContractRenewalTask(
        opportunity_id=item.id,
        title="Review overdue warranty coverage",
        assigned_user_id=owner.id,
        due_at=datetime.combine(warranty.end_date, time(17), tzinfo=server_timezone()),
        created_by_user_id=owner.id,
    ))
    db.add(Notification(
        recipient_user_id=owner.id,
        notification_type="CONTRACT_RENEWAL_ASSIGNED",
        severity="WARNING",
        title=f"Overdue warranty follow-up: {warranty.contract_number}",
        message=f"{warranty.name} expired on {warranty.end_date.isoformat()}. {reason}",
        deep_link=f"/contracts?section=contracts&contract_id={warranty.id}&tab=renewals",
        deduplication_key=f"warranty-overdue:{item.id}:u{owner.id}",
    ))
    db.add(AuditLog(
        entity_type="ContractRenewalOpportunity",
        entity_id=str(item.id),
        action="contract.renewal.overdue_warranty_created",
        reason=reason,
        new_values_json=json.dumps({"owner_user_id": owner.id, "coverage_ids": coverage_ids}),
    ))
    return True


def _json_setting(db: Session, key: str, default: list[object]) -> list[object]:
    row = db.get(SiteSetting, key)
    if not row:
        return default
    try:
        value = json.loads(row.value)
        return value if isinstance(value, list) else default
    except (TypeError, ValueError):
        return default


def recalculate_client_contract_service_status(
    db: Session, client_ids: set[int], today: date | None = None
) -> None:
    today = today or server_today()
    for client in db.scalars(select(Client).where(Client.id.in_(client_ids or {-1}))):
        if not client.is_active:
            client.contract_service_status = "ADMIN_INACTIVE"
            continue
        contracts = list(
            db.scalars(
                select(Contract).where(
                    Contract.is_shared_default.in_([False]),
                    or_(
                        Contract.client_id == client.id,
                        Contract.client_links.any(ContractClientLink.client_id == client.id),
                    ),
                )
            )
        )
        if any(row.status == "ACTIVE" and row.is_active and row.start_date <= today <= row.end_date for row in contracts):
            client.contract_service_status = "COVERED"
        elif any(row.end_date < today and (today - row.end_date).days <= row.expiry_grace_days for row in contracts):
            client.contract_service_status = "GRACE_PERIOD"
        elif any(row.start_date > today and row.status in {"DRAFT", "ACTIVE"} for row in contracts):
            client.contract_service_status = "FUTURE_CONTRACT"
        else:
            client.contract_service_status = "NO_ACTIVE_CONTRACT"


def process_contract_lifecycle(
    db: Session, today: date | None = None, metrics: dict[str, int] | None = None
) -> int:
    """Expire contracts and visit allowances, then queue reminders and warranty follow-ups."""
    # Saving notification settings and the background scheduler can evaluate the
    # lifecycle concurrently on different IIS workers. Serialize that small
    # critical section on SQL Server to deduplicate reminders and follow-ups.
    if db.get_bind().dialect.name == "mssql":
        lock_result = db.scalar(text("""
            SET NOCOUNT ON;
            DECLARE @result int;
            EXEC @result = sys.sp_getapplock
                @Resource = 'SupportHub.ContractLifecycleNotifications',
                @LockMode = 'Exclusive',
                @LockOwner = 'Transaction',
                @LockTimeout = 15000;
            -- SET options survive transaction commit and pool check-in. Restore
            -- row counts before any ORM flush uses this physical connection.
            SET NOCOUNT OFF;
            SELECT @result;
        """))
        if lock_result is None or int(lock_result) < 0:
            raise RuntimeError("Could not acquire the contract lifecycle notification lock.")
    today = today or server_today()
    contracts = list(db.scalars(select(Contract)))
    linked_client_ids = set(db.scalars(select(ContractClientLink.client_id)))
    to_user_ids = [int(value) for value in _json_setting(db, "contract_expiration_notification_to_user_ids", []) if isinstance(value, int)]
    cc_user_ids = [int(value) for value in _json_setting(db, "contract_expiration_notification_cc_user_ids", []) if isinstance(value, int)]
    if not to_user_ids:
        legacy_to = {str(value).strip().lower() for value in _json_setting(db, "contract_expiration_notification_to", [])}
        legacy_cc = {str(value).strip().lower() for value in _json_setting(db, "contract_expiration_notification_cc", [])}
        legacy_users = list(db.scalars(select(User).where(
            User.is_active.in_([True]), User.user_type == "EMPLOYEE"
        )))
        to_user_ids = [user.id for user in legacy_users if user.email and user.email.strip().lower() in legacy_to]
        cc_user_ids = [user.id for user in legacy_users if user.email and user.email.strip().lower() in legacy_cc and user.id not in to_user_ids]
    selected_user_ids = list(dict.fromkeys([*to_user_ids, *cc_user_ids]))
    selected_users = {
        user.id: user
        for user in db.scalars(
            select(User).where(
                User.id.in_(selected_user_ids or [-1]),
                User.is_active.in_([True]),
                User.user_type == "EMPLOYEE",
            )
        )
    }
    recipients = [selected_users[user_id] for user_id in selected_user_ids if user_id in selected_users]
    use_default_contract_managers = not selected_user_ids
    if use_default_contract_managers:
        recipients = [
            user
            for user in db.scalars(
                select(User).where(User.is_active.in_([True]), User.user_type == "EMPLOYEE")
            )
            if "contract.manage" in effective_permissions(db, user).permissions
        ]
    configured_days = tuple(
        sorted(
            {
                int(value)
                for value in _json_setting(
                    db, "contract_expiration_notification_days", list(REMINDER_DAYS)
                )
                if isinstance(value, int) and 0 <= value <= 3650
            },
            reverse=True,
        )
    ) or REMINDER_DAYS
    warranty_days = tuple(sorted({
        value for value in _json_setting(db, "contract_warranty_notification_days", list(configured_days))
        if isinstance(value, int) and 0 <= value <= 3650
    }, reverse=True)) or configured_days
    warranty_type_id = db.scalar(select(ContractType.id).where(ContractType.code == "WARRANTY"))
    pilot_setting = db.get(SiteSetting, "contract_warranty_pilot_contract_ids")
    pilot_ids = json.loads(pilot_setting.value) if pilot_setting else None
    enabled_row = db.get(SiteSetting, "contract_expiration_notifications_enabled")
    email_enabled = bool(enabled_row and enabled_row.value.lower() == "true")
    to_addresses = [selected_users[user_id].email.strip().lower() for user_id in to_user_ids if user_id in selected_users and selected_users[user_id].email]
    cc_addresses = [selected_users[user_id].email.strip().lower() for user_id in cc_user_ids if user_id in selected_users and selected_users[user_id].email]
    subject_row = db.get(SiteSetting, "contract_expiration_notification_subject")
    body_row = db.get(SiteSetting, "contract_expiration_notification_body")
    version_row = db.get(SiteSetting, "contract_expiration_notification_version")
    rule_version = int(version_row.value) if version_row else 1
    subject_template = (
        subject_row.value
        if subject_row
        else "Contract {contract_number} — {contract_name} expires in {days_remaining} day(s)"
    )
    body_template = body_row.value if body_row else "Contract {contract_number} ({contract_name}) expires on {end_date}. {renewal_status}"
    expired = reminders = emails = follow_ups = 0
    expired_contract_ids: set[int] = set()
    for contract in contracts:
        if contract.status == "ACTIVE" and contract.end_date < today:
            contract.status = "EXPIRED"
            contract.is_active = False
            expired += 1
            expired_contract_ids.add(contract.id)
            for entitlement in db.scalars(
                select(ClientVisitEntitlement).where(
                    ClientVisitEntitlement.contract_id == contract.id,
                    ClientVisitEntitlement.status == "ACTIVE",
                )
            ):
                entitlement.status = "EXPIRED"
    for contract in contracts:
        is_warranty = warranty_type_id is not None and contract.contract_type_id == warranty_type_id
        if is_warranty and pilot_ids is not None and contract.id not in pilot_ids:
            continue
        if is_warranty and contract.status == "EXPIRED" and contract.end_date < today:
            follow_ups += _queue_overdue_warranty_follow_up(db, contract, recipients, today)
        if contract.status != "ACTIVE" or not contract.is_active:
            continue
        days_remaining = (contract.end_date - today).days
        custom_notice_due = contract.renewal_notice_date is not None and contract.renewal_notice_date <= today
        milestones: list[tuple[str, int | None]] = []
        schedule = warranty_days if is_warranty else configured_days
        crossed_milestones = [value for value in schedule if days_remaining <= value]
        if crossed_milestones:
            closest = min(crossed_milestones)
            milestones.append((f"d{closest}", closest))
        if custom_notice_due:
            milestones.append((f"notice:{contract.renewal_notice_date}", None))
        if not milestones:
            continue
        warranty_scope = ""
        uncovered = None
        if is_warranty:
            fully_covered, uncovered = warranty_transition_coverage(
                db, contract, today, include_historical=False,
            )
            if fully_covered:
                continue
            warranty_scope = _warranty_reminder_scope(db, contract, uncovered)
        open_renewal_query = select(ContractRenewalOpportunity).where(
            ContractRenewalOpportunity.source_contract_id == contract.id,
            ContractRenewalOpportunity.stage != "CLOSED",
        )
        owners: dict[int, User] = {}
        if is_warranty:
            open_renewals = _warranty_reminder_renewals(
                db, list(db.scalars(open_renewal_query.order_by(ContractRenewalOpportunity.id))), uncovered,
            )
            renewal_in_progress = bool(open_renewals)
            for owner_id in dict.fromkeys(item.owner_user_id for item in open_renewals):
                owner = db.get(User, owner_id)
                if owner is not None and can_receive_renewal(db, owner, contract):
                    owners[owner_id] = owner
        else:
            renewal_in_progress = db.scalar(open_renewal_query.limit(1)) is not None
        notice_recipients = recipients
        notice_to, notice_cc = to_addresses, cc_addresses
        if owners:
            notice_recipients = [*owners.values(), *(user for user in recipients if user.id not in owners)]
            owner_emails = dict.fromkeys(
                address for owner in owners.values() if owner.email and (address := owner.email.strip().lower())
            )
            if owner_emails:
                notice_to = list(owner_emails)
                notice_cc = [address for address in dict.fromkeys([*to_addresses, *cc_addresses]) if address not in owner_emails]
        kind_label = "Warranty" if is_warranty else "Contract"
        renewal_status = "Renewal is in progress." if renewal_in_progress else "Renewal has not been started."
        for milestone, milestone_days in milestones:
            eligible_recipient_count = 0
            for recipient in notice_recipients:
                if recipient.id not in owners and use_default_contract_managers and not can_receive_renewal(db, recipient, contract):
                    continue
                eligible_recipient_count += 1
                # A configured date also catches up after scheduler downtime, once per term.
                key = f"contract-lifecycle:{contract.id}:{contract.end_date}:{milestone}:u{recipient.id}"
                applied = db.scalar(select(ContractExpirationNotificationDelivery).where(
                    ContractExpirationNotificationDelivery.contract_id == contract.id,
                    ContractExpirationNotificationDelivery.contract_end_date == contract.end_date,
                    ContractExpirationNotificationDelivery.milestone_key == milestone,
                    ContractExpirationNotificationDelivery.channel == "SYSTEM",
                    ContractExpirationNotificationDelivery.recipient_key == str(recipient.id),
                ))
                if applied:
                    continue
                notification = db.scalar(select(Notification).where(Notification.deduplication_key == key))
                if not notification:
                    message = renewal_status
                    if is_warranty:
                        message = (
                            f"{contract.name} expires on {contract.end_date.isoformat()}. "
                            f"{renewal_status} {warranty_scope}"
                        )
                        if len(message) > 1000:
                            message = message[:997].rstrip() + "..."
                    notification = Notification(
                        recipient_user_id=recipient.id,
                        notification_type="CONTRACT_RENEWAL",
                        severity="CRITICAL" if days_remaining <= 7 else "WARNING",
                        title=f"{kind_label} expires in {days_remaining} day(s): {contract.contract_number}",
                        message=message,
                        deep_link=f"/contracts?section=contracts&contract_id={contract.id}&tab=renewals",
                        deduplication_key=key,
                    )
                    db.add(notification)
                    db.flush()
                db.add(ContractExpirationNotificationDelivery(
                    contract_id=contract.id,
                    contract_end_date=contract.end_date,
                    milestone_key=milestone,
                    milestone_days=milestone_days,
                    rule_version=rule_version,
                    channel="SYSTEM",
                    recipient_key=str(recipient.id),
                    notification_id=notification.id,
                    status="DELIVERED",
                    sent_at=notification.created_at,
                ))
                reminders += 1
            if eligible_recipient_count == 0:
                missing_recipient_log = db.scalar(select(ContractExpirationNotificationDelivery.id).where(
                    ContractExpirationNotificationDelivery.contract_id == contract.id,
                    ContractExpirationNotificationDelivery.contract_end_date == contract.end_date,
                    ContractExpirationNotificationDelivery.milestone_key == milestone,
                    ContractExpirationNotificationDelivery.channel == "SYSTEM",
                    ContractExpirationNotificationDelivery.recipient_key == "none",
                ))
                if not missing_recipient_log:
                    db.add(ContractExpirationNotificationDelivery(
                        contract_id=contract.id,
                        contract_end_date=contract.end_date,
                        milestone_key=milestone,
                        milestone_days=milestone_days,
                        rule_version=rule_version,
                        channel="SYSTEM",
                        recipient_key="none",
                        status="SKIPPED",
                        last_error="No active system users are selected for this notification rule.",
                    ))
            if email_enabled and notice_to:
                applied = db.scalar(select(ContractExpirationNotificationDelivery).where(
                    ContractExpirationNotificationDelivery.contract_id == contract.id,
                    ContractExpirationNotificationDelivery.contract_end_date == contract.end_date,
                    ContractExpirationNotificationDelivery.milestone_key == milestone,
                    ContractExpirationNotificationDelivery.channel == "EMAIL",
                    ContractExpirationNotificationDelivery.recipient_key == "rule",
                ))
                if applied:
                    continue
                outbox_key = f"contract-expiration-email:{contract.id}:{contract.end_date}:{milestone}"
                existing_outbox = db.scalar(select(EventOutbox).where(EventOutbox.deduplication_key == outbox_key))
                if not existing_outbox:
                    template_values = {
                        "contract_number": contract.contract_number,
                        "contract_name": contract.name,
                        "end_date": contract.end_date.isoformat(),
                        "days_remaining": days_remaining,
                        "renewal_status": renewal_status,
                    }
                    existing_outbox = EventOutbox(
                        event_type="CONTRACT_EXPIRATION_EMAIL",
                        aggregate_type="Contract",
                        aggregate_id=str(contract.id),
                        deduplication_key=outbox_key,
                        payload_json=json.dumps({
                            "to": list(dict.fromkeys(notice_to)),
                            "cc": list(dict.fromkeys(notice_cc)),
                            "subject": subject_template.format(**template_values),
                            "body": body_template.format(**template_values) + (
                                f"\n\nWarranty {contract.contract_number} expires on {contract.end_date.isoformat()} "
                                f"({days_remaining} day(s) remaining). {renewal_status}\n{warranty_scope}"
                                if is_warranty else ""
                            ),
                            "deep_link": f"/contracts?section=contracts&contract_id={contract.id}&tab=renewals",
                        }),
                    )
                    db.add(existing_outbox)
                    db.flush()
                    emails += 1
                db.add(ContractExpirationNotificationDelivery(
                    contract_id=contract.id,
                    contract_end_date=contract.end_date,
                    milestone_key=milestone,
                    milestone_days=milestone_days,
                    rule_version=rule_version,
                    channel="EMAIL",
                    recipient_key="rule",
                    to_json=json.dumps(list(dict.fromkeys(notice_to))),
                    cc_json=json.dumps(list(dict.fromkeys(notice_cc))),
                    outbox_id=existing_outbox.id,
                    status="SENT" if existing_outbox.status == "SENT" else ("FAILED" if existing_outbox.status == "DEAD" else "QUEUED"),
                ))
    recalculate_client_contract_service_status(
        db, {row.client_id for row in contracts} | linked_client_ids, today
    )
    if expired_contract_ids:
        from app.modules.service_checklists.contract_provision import sync_contract_checklists
        from app.modules.service_checklists.models import ServiceChecklistSchedule

        schedules = list(db.scalars(select(ServiceChecklistSchedule).where(
            ServiceChecklistSchedule.is_contract_managed.in_([True]),
            ServiceChecklistSchedule.contract_id.in_(expired_contract_ids),
        )))
        for schedule in sorted(schedules, key=lambda row: row.client_id):
            owner = db.get(User, schedule.created_by_user_id)
            if owner:
                sync_contract_checklists(db, {schedule.client_id}, owner)
    db.commit()
    if metrics is not None:
        metrics.update({
            "contracts_scanned": len(contracts), "expired": expired, "reminders": reminders,
            "emails": emails, "warranty_follow_ups": follow_ups,
        })
    return expired + reminders + emails + follow_ups
