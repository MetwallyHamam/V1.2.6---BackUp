import json
import logging
from hashlib import sha256
from pathlib import Path

from fastapi import APIRouter, Depends, File, Query, Response, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import Select, delete, func, or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import require_any_permission, require_permission
from app.core.clock import server_now, server_today
from app.core.config import Settings, get_settings
from app.core.exceptions import AuthorizationError, ConflictError, NotFoundError
from app.db.session import get_db
from app.modules.clients.models import Client, Product, ProductModule, ServiceCatalogItem
from app.modules.clients.schemas import ClientAccessCreate, ContactCreate
from app.modules.contracts.models import Contract, ContractTemplate, ContractType
from app.modules.iam.models import AuditLog, Department, User
from app.modules.iam.service import effective_permissions
from app.modules.project_handovers.models import (
    HandoverComment,
    HandoverDocument,
    HandoverPendingPoint,
    HandoverProduct,
    HandoverRecipient,
    HandoverSourceTemplate,
    ProjectHandover,
    ProjectManager,
)
from app.modules.project_handovers.schemas import (
    CommentCreate,
    HandoverCreate,
    HandoverCustomizations,
    HandoverRead,
    HandoverReview,
    HandoverUpdate,
    HandoverWarrantyTerm,
    ProjectManagerRead,
    ProjectManagerWrite,
)
from app.modules.projects.access import authorized_project_ids, require_project_access
from app.modules.projects.models import CompanyProject, ProjectDeliveryScope

router = APIRouter(prefix="/project-handovers", tags=["project-handovers"])
logger = logging.getLogger(__name__)


def _has(db: Session, user: User, permission: str) -> bool:
    return permission in effective_permissions(db, user).permissions


def _handover_company_project(
    db: Session, user: User, client_id: int, project_number: str,
) -> CompanyProject:
    access = effective_permissions(db, user)
    if user.user_type != "EMPLOYEE" or not {"client.view", "project.portfolio.view"}.issubset(access.permissions):
        raise AuthorizationError()
    if access.client_scope_ids and client_id not in access.client_scope_ids:
        raise NotFoundError("Project does not exist for this client.")
    scoped_delivery = select(ProjectDeliveryScope.id).where(
        ProjectDeliveryScope.project_id == CompanyProject.id,
        ProjectDeliveryScope.kind == "CUSTOMER",
        ProjectDeliveryScope.client_id == client_id,
    )
    if access.branch_scope_ids:
        scoped_delivery = scoped_delivery.where(ProjectDeliveryScope.branch_id.in_(access.branch_scope_ids))
    client_match = scoped_delivery.exists()
    if not access.branch_scope_ids:
        client_match = or_(CompanyProject.client_id == client_id, client_match)
    project = db.scalar(select(CompanyProject).where(
        CompanyProject.project_number == project_number.strip(),
        CompanyProject.id.in_(authorized_project_ids(db, user)),
        client_match,
    ))
    if project is None:
        raise NotFoundError("Project does not exist for this client.")
    return project


@router.get("/options/warranty-terms", response_model=list[HandoverWarrantyTerm])
def delivery_warranty_terms(
    client_id: int = Query(gt=0),
    project_number: str = Query(min_length=1, max_length=50),
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("project_handover.view")),
) -> list[HandoverWarrantyTerm]:
    if not _has(db, user, "contract.view"):
        raise AuthorizationError()
    project = _handover_company_project(db, user, client_id, project_number)
    query = (
        select(Contract.id, Contract.contract_number.label("number"), Contract.start_date, Contract.end_date)
        .join(ContractType, ContractType.id == Contract.contract_type_id)
        .join(ProjectDeliveryScope, ProjectDeliveryScope.contract_id == Contract.id)
        .where(
            ProjectDeliveryScope.project_id == project.id, ProjectDeliveryScope.kind == "CUSTOMER",
            ProjectDeliveryScope.client_id == client_id, ContractType.code == "WARRANTY",
        )
        .distinct()
        .order_by(Contract.id)
    )
    branch_ids = effective_permissions(db, user).branch_scope_ids
    if branch_ids:
        query = query.where(ProjectDeliveryScope.branch_id.in_(branch_ids))
    return [HandoverWarrantyTerm.model_validate(row) for row in db.execute(query).mappings()]


@router.get("/options/clients")
def delivery_clients(
    search: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("project_handover.client.lookup")),
) -> list[dict[str, object]]:
    statement = select(Client).where(Client.is_active.in_([True]))
    access = effective_permissions(db, actor)
    if access.branch_scope_ids:
        raise AuthorizationError()
    if access.client_scope_ids:
        statement = statement.where(Client.id.in_(access.client_scope_ids))
    if term := (search or "").strip():
        statement = statement.where(or_(Client.code.icontains(term, autoescape=True), Client.name.icontains(term, autoescape=True)))
    return [{"id": row.id, "code": row.code, "name": row.name} for row in db.scalars(statement.order_by(Client.name, Client.id).offset(offset).limit(limit))]


def handover_employees(project_management: bool = False) -> Select[tuple[User]]:
    codes = ("PMO", "PROJECT_MANAGEMENT") if project_management else ("SUPPORT", "TECHNICAL_SUPPORT")
    names = ("project management", "pmo") if project_management else ("support", "technical support")
    return select(User).join(Department, Department.id == User.department_id).where(
        User.user_type == "EMPLOYEE",
        User.is_active.in_([True]),
        Department.is_active.in_([True]),
        or_(func.upper(Department.code).in_(codes), func.lower(Department.name).in_(names)),
    )


def validate_handover_assignments(
    db: Session, data: HandoverCreate, existing: ProjectHandover | None = None,
) -> set[int]:
    engineer_ids = set(data.recipient_user_ids)
    previous_ids = set(db.scalars(
        select(HandoverRecipient.user_id).where(HandoverRecipient.handover_id == existing.id)
    )) if existing else set()
    new_ids = engineer_ids - previous_ids
    if new_ids and {u.id for u in db.scalars(handover_employees().where(User.id.in_(new_ids)))} != new_ids:
        raise ConflictError("INVALID_HANDOVER_ENGINEER", "Select active employees from the Support department.")
    manager_id = data.project_manager_user_id
    if manager_id and (existing is None or manager_id != existing.project_manager_user_id):
        if db.scalar(handover_employees(project_management=True).where(User.id == manager_id)) is None:
            raise ConflictError("INVALID_HANDOVER_MANAGER", "Select an active employee from Project Management.")
    return engineer_ids


@router.get("/options/engineers")
def delivery_engineers(
    db: Session = Depends(get_db),
    _: User = Depends(require_any_permission(
        "project_handover.engineer.lookup", "project_handover.manage", "project_handover.edit_pending"
    )),
) -> list[dict[str, object]]:
    return [{"id": row.id, "full_name": row.full_name} for row in db.scalars(
        handover_employees().order_by(User.full_name, User.id)
    )]


@router.get("/options/project-managers")
def delivery_project_managers(
    db: Session = Depends(get_db),
    _: User = Depends(require_any_permission("project_handover.manage", "project_handover.edit_pending")),
) -> list[dict[str, object]]:
    return [{"id": row.id, "full_name": row.full_name} for row in db.scalars(
        handover_employees(project_management=True).order_by(User.full_name, User.id)
    )]


@router.get("/options/products")
def delivery_products(
    db: Session = Depends(get_db),
    _: User = Depends(require_any_permission("project_handover.manage", "project_handover.edit_pending")),
) -> list[dict[str, object]]:
    return [{"id": row.id, "name": row.name, "name_ar": row.name_ar} for row in db.scalars(select(Product).order_by(Product.name))]


@router.get("/options/scope-catalog")
def delivery_scope_catalog(
    db: Session = Depends(get_db),
    _: User = Depends(
        require_any_permission("project_handover.manage", "project_handover.edit_pending")
    ),
) -> dict[str, object]:
    return {
        "modules": [{"id": row.id, "product_id": row.product_id, "name": row.name, "name_ar": row.name_ar} for row in db.scalars(select(ProductModule).where(ProductModule.is_active.in_([True])).order_by(ProductModule.name))],
        "services": [{"id": row.id, "name": row.name, "name_ar": row.name_ar} for row in db.scalars(select(ServiceCatalogItem).where(ServiceCatalogItem.is_active.in_([True])).order_by(ServiceCatalogItem.name))],
        "templates": [{"id": row.id, "name": row.name, "version": row.version} for row in db.scalars(select(ContractTemplate).where(ContractTemplate.is_active.in_([True])).order_by(ContractTemplate.name))],
    }


@router.get("/options/templates/{template_id}/scope")
def delivery_template_scope(template_id: int, db: Session = Depends(get_db), _: User = Depends(require_permission("project_handover.contract_template.apply"))) -> dict[str, object]:
    template = db.get(ContractTemplate, template_id)
    if not template or not template.is_active:
        raise NotFoundError("Active contract template does not exist.")
    rows = [{"product_id": row.product_id, "product_module_id": row.product_module_id, "service_id": row.service_id} for row in template.coverages if row.is_covered and row.product_id]
    return {"template_id": template.id, "template_version": template.version, "rows": rows}


@router.get("/onboarding/options")
def delivery_onboarding_options(
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("project_handover.client.create")),
) -> dict[str, object]:
    from app.modules.clients.models import ClientStatus
    from app.modules.contracts.models import ContractTemplate
    from app.modules.iam.models import Department

    statuses = [{"id": row.id, "name": row.name, "name_ar": row.name_ar} for row in db.scalars(select(ClientStatus).order_by(ClientStatus.name))]
    departments = [{"id": row.id, "name": row.name, "name_ar": row.name_ar, "is_active": row.is_active} for row in db.scalars(select(Department).where(Department.is_active.in_([True])).order_by(Department.name))]
    templates: list[dict[str, object]] = []
    if _has(db, actor, "project_handover.contract_template.apply"):
        templates = [{"id": row.id, "name": row.name, "version": row.version, "default_duration_months": row.default_duration_months, "is_default": row.is_default, "is_active": row.is_active} for row in db.scalars(select(ContractTemplate).where(ContractTemplate.is_active.in_([True])).order_by(ContractTemplate.name))]
    return {"statuses": statuses, "departments": departments, "templates": templates}


@router.post("/onboard-client", status_code=201)
def delivery_onboard_client(
    data: dict[str, object],
    db: Session = Depends(get_db),
    actor: User = Depends(require_permission("project_handover.client.create")),
) -> object:
    from app.modules.contracts.routes import onboard_client
    from app.modules.contracts.schemas import ClientOnboardingWrite

    parsed = ClientOnboardingWrite.model_validate(data)
    if parsed.contract and not _has(db, actor, "project_handover.contract_template.apply"):
        raise AuthorizationError(details={"required_permission": "project_handover.contract_template.apply"})
    if parsed.contact and not _has(db, actor, "project_handover.contact.create"):
        raise AuthorizationError(details={"required_permission": "project_handover.contact.create"})
    result = onboard_client(parsed, db, actor)
    client = db.get(Client, result.client_id)
    if not client:
        raise NotFoundError("The newly created client could not be loaded.")
    return {**result.model_dump(), "client": {"id": client.id, "code": client.code, "name": client.name}}


@router.post("/clients/{client_id}/contacts", status_code=201)
def delivery_create_contact(client_id: int, data: ContactCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("project_handover.contact.create"))) -> dict[str, object]:
    from app.modules.clients.routes import create_contact

    if data.client_id != client_id:
        raise ConflictError("CLIENT_MISMATCH", "The contact client does not match the delivery client.")
    row = create_contact(data, db, actor)
    return {"id": row.id, "code": row.code, "client_id": row.client_id, "full_name": row.full_name}


@router.post("/clients/{client_id}/access", status_code=201)
def delivery_create_access(client_id: int, data: ClientAccessCreate, db: Session = Depends(get_db), actor: User = Depends(require_permission("project_handover.client_access.create"))) -> dict[str, object]:
    from app.modules.clients.routes import create_client_access

    row = create_client_access(client_id, data, db, actor)
    return {"id": row.id, "client_id": row.client_id, "access_type": row.access_type, "label": row.label, "has_password": row.has_password}


def manageable(db: Session, user: User) -> bool:
    return "project_handover.manage" in effective_permissions(db, user).permissions


def validated_scope(db: Session, data: HandoverCreate) -> tuple[list[dict[str, object]], list[dict[str, object]]]:
    products: list[dict[str, object]] = []
    assigned: set[tuple[int, int | None, int | None]] = set()
    for line in data.products:
        if not db.get(Product, line.product_id): raise NotFoundError("Project product does not exist.")
        module = db.get(ProductModule, line.product_module_id) if line.product_module_id else None
        if line.product_module_id and (not module or module.product_id != line.product_id): raise ConflictError("INVALID_PROJECT_MODULE", "The module does not belong to the selected product.")
        if line.service_id and not db.get(ServiceCatalogItem, line.service_id): raise NotFoundError("Project service does not exist.")
        values = line.model_dump()
        values["delivery_date"] = line.delivery_date or server_today() if line.delivery_status == "DELIVERED" else None
        products.append(values); assigned.add((line.product_id, line.product_module_id, line.service_id))
    points: list[dict[str, object]] = []
    for point in data.structured_pending_points:
        if (point.product_id, point.product_module_id, point.service_id) not in assigned:
            raise ConflictError("PENDING_POINT_OUTSIDE_SCOPE", "Every pending point must reference an assigned project product, module, and service row.")
        points.append(point.model_dump())
    return products, points


def validated_templates(db: Session, data: HandoverCreate) -> list[dict[str, int]]:
    requested = [item.model_dump() for item in data.source_templates]
    if not requested and data.source_template_id:
        requested = [{
            "template_id": data.source_template_id,
            "template_version": data.source_template_version,
        }]
    if len({item["template_id"] for item in requested}) != len(requested):
        raise ConflictError("DUPLICATE_CONTRACT_TEMPLATE", "Select each contract template only once.")
    for item in requested:
        template = db.get(ContractTemplate, item["template_id"])
        if not template or not template.is_active or template.version != item["template_version"]:
            raise ConflictError("STALE_CONTRACT_TEMPLATE", "Refresh the selected template scope.")
    return requested


def can_access(db: Session, user: User, row: ProjectHandover) -> bool:
    return manageable(db, user) or row.delivered_by_user_id == user.id or db.scalar(select(HandoverRecipient.id).where(HandoverRecipient.handover_id == row.id, HandoverRecipient.user_id == user.id)) is not None


def reviewer_scope(db: Session, user: User):
    access = effective_permissions(db, user)
    if user.user_type == "EMPLOYEE" and "project_handover.review" in access.permissions and not access.branch_scope_ids:
        return set(access.client_scope_ids)
    return None


def reviewer_has_scope(db: Session, user: User, row: ProjectHandover) -> bool:
    scope = reviewer_scope(db, user)
    return scope is not None and (not scope or row.client_id in scope)


def last_submitter(db: Session, row: ProjectHandover) -> int:
    actor_id = db.scalar(select(AuditLog.actor_user_id).where(
        AuditLog.entity_type == "ProjectHandover", AuditLog.entity_id == str(row.id),
        AuditLog.action.in_(["project_handover.submitted", "project_handover.updated"]),
    ).order_by(AuditLog.id.desc()).limit(1))
    return actor_id or row.delivered_by_user_id


def review_revision(row: ProjectHandover, products: list[HandoverProduct]) -> str:
    return sha256(f"{row.id}:{row.updated_at.isoformat()}:{sorted(product.id for product in products)}".encode()).hexdigest()


def require_submission_scope(db: Session, user: User, client_id: int) -> None:
    access = effective_permissions(db, user)
    if access.branch_scope_ids or (access.client_scope_ids and client_id not in access.client_scope_ids):
        raise AuthorizationError()


def handover_for_update(db: Session, handover_id: int) -> ProjectHandover:
    row = db.scalar(select(ProjectHandover).where(ProjectHandover.id == handover_id).with_for_update().with_hint(
        ProjectHandover, "WITH (UPDLOCK, ROWLOCK)", dialect_name="mssql",
    ))
    if row is None:
        raise NotFoundError()
    return row


def serialize(db: Session, row: ProjectHandover, user: User) -> HandoverRead:
    client = db.get(Client, row.client_id); deliverer = db.get(User, row.delivered_by_user_id)
    recipients = list(db.scalars(select(HandoverRecipient).where(HandoverRecipient.handover_id == row.id)))
    products = list(db.scalars(select(HandoverProduct).where(HandoverProduct.handover_id == row.id)))
    can_review = (
        row.current_status == "READY" and reviewer_has_scope(db, user, row)
        and user.id not in {row.delivered_by_user_id, last_submitter(db, row)}
    )
    points = list(db.scalars(select(HandoverPendingPoint).where(HandoverPendingPoint.handover_id == row.id)))
    source_templates = list(db.scalars(select(HandoverSourceTemplate).where(HandoverSourceTemplate.handover_id == row.id).order_by(HandoverSourceTemplate.id)))
    documents=list(db.scalars(select(HandoverDocument).where(HandoverDocument.handover_id==row.id)))
    comments = list(db.scalars(select(HandoverComment).where(HandoverComment.handover_id == row.id).order_by(HandoverComment.created_at)))
    users = {u.id: u.full_name for u in db.scalars(select(User))}; product_names = {p.id: p.name for p in db.scalars(select(Product))}; module_names = {m.id: m.name for m in db.scalars(select(ProductModule))}; service_names = {s.id: s.name for s in db.scalars(select(ServiceCatalogItem))}
    manager = db.get(ProjectManager, row.project_manager_id) if row.project_manager_id else None
    employee_manager = db.get(User, row.project_manager_user_id) if row.project_manager_user_id else None
    company_project_number = None
    if row.company_project_id:
        project = db.get(CompanyProject, row.company_project_id)
        if project is not None:
            try:
                company_project_number = _handover_company_project(db, user, row.client_id, project.project_number).project_number
            except (AuthorizationError, NotFoundError):
                pass
    return HandoverRead(
        id=row.id, project_number=row.project_number, project_name=row.project_name, client_id=row.client_id, source_template_id=row.source_template_id, source_template_version=row.source_template_version,
        company_project_number=company_project_number,
        source_templates=[{"template_id": x.template_id, "template_version": x.template_version} for x in source_templates] or ([{"template_id": row.source_template_id, "template_version": row.source_template_version}] if row.source_template_id and row.source_template_version else []),
        client_name=client.name if client else "Unknown client", delivered_by_user_id=row.delivered_by_user_id,
        delivered_by_name=deliverer.full_name if deliverer else "Unknown", project_manager_user_id=row.project_manager_user_id, project_manager_id=row.project_manager_id,
        project_manager_name=employee_manager.full_name if employee_manager else (manager.full_name if manager else row.project_manager_name),
        project_manager_email=employee_manager.email if employee_manager else (manager.email if manager else row.project_manager_email),
        project_manager_phone=employee_manager.phone_number if employee_manager else (manager.phone_number if manager else row.project_manager_phone),
        customizations=HandoverCustomizations.model_validate_json(row.customizations_json) if row.customizations_json else None,
        warranty_months=row.warranty_months, warranty_start_date=row.warranty_start_date, acceptance_date=row.acceptance_date,
        pending_points=row.pending_points, current_status=row.current_status, notes=row.notes, created_at=row.created_at,
        can_review=can_review, review_revision=review_revision(row, products) if can_review else None,
        recipients=[{"user_id": x.user_id, "name": users.get(x.user_id, "Unknown"), "accepted": x.accepted} for x in recipients],
        products=[{"id": x.id, "product_id": x.product_id, "product": product_names.get(x.product_id, "Unknown"), "product_module_id": x.product_module_id, "module": module_names.get(x.product_module_id) if x.product_module_id else None, "service_id": x.service_id, "service": service_names.get(x.service_id) if x.service_id else None, "delivery_status": x.delivery_status, "delivered_version": x.delivered_version, "delivery_percent": float(x.delivery_percent) if x.delivery_percent is not None else None, "delivery_date": x.delivery_date, "notes": x.notes} for x in products],
        structured_pending_points=[{"id": x.id, "product_id": x.product_id, "product": product_names.get(x.product_id, "Unknown"), "product_module_id": x.product_module_id, "module": module_names.get(x.product_module_id) if x.product_module_id else None, "service_id": x.service_id, "service": service_names.get(x.service_id) if x.service_id else None, "description": x.description, "status": x.status} for x in points],
        comments=[{"id": x.id, "author_user_id": x.author_user_id, "author": users.get(x.author_user_id, "Unknown"), "body": x.body, "created_at": x.created_at} for x in comments],
        documents=[{"id":x.id,"original_filename":x.original_filename,"size_bytes":x.size_bytes,"uploaded_by":users.get(x.uploaded_by_user_id,"Unknown")} for x in documents],
    )


@router.get("", response_model=list[HandoverRead])
def list_handovers(db: Session = Depends(get_db), user: User = Depends(require_permission("project_handover.view"))) -> list[HandoverRead]:
    query = select(ProjectHandover).order_by(ProjectHandover.created_at.desc())
    if not manageable(db, user):
        assigned = select(HandoverRecipient.handover_id).where(HandoverRecipient.user_id == user.id)
        access = [ProjectHandover.delivered_by_user_id == user.id, ProjectHandover.id.in_(assigned)]
        review_clients = reviewer_scope(db, user)
        if review_clients is None:
            query = query.where(or_(*access))
        elif review_clients:
            query = query.where(or_(*access, ProjectHandover.client_id.in_(review_clients)))
    return [serialize(db, row, user) for row in db.scalars(query).all()]


@router.get("/project-managers/options", response_model=list[ProjectManagerRead])
def list_project_managers(db: Session = Depends(get_db), _: User = Depends(require_permission("project_handover.view"))) -> list[ProjectManager]:
    return list(db.scalars(select(ProjectManager).where(ProjectManager.is_active.in_([True])).order_by(ProjectManager.full_name)))


@router.post("/project-managers", response_model=ProjectManagerRead, status_code=201)
def create_project_manager(data: ProjectManagerWrite, db: Session = Depends(get_db), _: User = Depends(require_permission("project_handover.manage"))) -> ProjectManager:
    manager = ProjectManager(**data.model_dump(), is_active=True)
    db.add(manager); db.commit(); db.refresh(manager)
    return manager


@router.post("", response_model=HandoverRead, status_code=201)
def create_handover(data: HandoverCreate, db: Session = Depends(get_db), user: User = Depends(require_any_permission("project_handover.manage", "project_handover.submit"))) -> HandoverRead:
    if data.current_status in {"DELIVERED", "ACCEPTED"}:
        raise ConflictError("HANDOVER_REVIEW_REQUIRED", "Submit the handover for authorized delivery review first.")
    require_submission_scope(db, user, data.client_id)
    if data.project_number and db.scalar(select(ProjectHandover.id).where(ProjectHandover.project_number == data.project_number)):
        raise ConflictError("DUPLICATE_PROJECT_NUMBER", "That project number already exists.")
    client = db.get(Client, data.client_id)
    if not client or not client.is_active: raise NotFoundError("Client not found or inactive.")
    project = (
        _handover_company_project(db, user, data.client_id, data.company_project_number)
        if data.company_project_number else None
    )
    engineer_ids = validate_handover_assignments(db, data)
    manager_id = None if data.project_manager_user_id else data.project_manager_id
    if manager_id and not db.get(ProjectManager, manager_id):
        raise NotFoundError("Project manager does not exist.")
    if not data.project_manager_user_id and not manager_id and data.project_manager_name:
        manager = ProjectManager(full_name=data.project_manager_name, email=data.project_manager_email, phone_number=data.project_manager_phone, is_active=True)
        db.add(manager); db.flush(); manager_id = manager.id
    product_values, point_values = validated_scope(db, data)
    template_values = validated_templates(db, data)
    values = data.model_dump(exclude={"recipient_user_ids", "products", "structured_pending_points", "source_templates", "project_manager_id", "customizations"})
    values["customizations_json"] = data.customizations.model_dump_json() if data.customizations else None
    values.pop("company_project_number")
    values["company_project_id"] = project.id if project else None
    requested_number = values.pop("project_number", None)
    values["project_number"] = requested_number or f"PENDING-{server_now().timestamp()}"
    row = ProjectHandover(**values, project_manager_id=manager_id, delivered_by_user_id=user.id)
    db.add(row); db.flush()
    if not requested_number:
        row.project_number = f"PRJ-{server_now().year}-{row.id:06d}"
    db.add_all(HandoverRecipient(handover_id=row.id, user_id=x) for x in engineer_ids)
    db.add_all(HandoverSourceTemplate(handover_id=row.id, **values) for values in template_values)
    db.add_all(HandoverProduct(handover_id=row.id, **values) for values in product_values)
    db.add_all(HandoverPendingPoint(handover_id=row.id, **values) for values in point_values)
    action = "project_handover.submitted" if row.current_status == "READY" else "project_handover.created"
    db.add(AuditLog(actor_user_id=user.id, entity_type="ProjectHandover", entity_id=str(row.id), action=action, new_values_json=json.dumps(data.model_dump(), default=str)))
    db.commit(); db.refresh(row); return serialize(db, row, user)


@router.patch("/{handover_id}", response_model=HandoverRead)
def update_handover(
    handover_id: int,
    data: HandoverUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_any_permission("project_handover.edit_pending", "project_handover.manage")),
) -> HandoverRead:
    row = handover_for_update(db, handover_id)
    require_submission_scope(db, user, row.client_id)
    if row.client_id != data.client_id:
        require_submission_scope(db, user, data.client_id)
    finalized = row.current_status in {"DELIVERED", "ACCEPTED"}
    if finalized:
        if not manageable(db, user):
            raise AuthorizationError()
        if "current_status" in data.model_fields_set and data.current_status != row.current_status:
            raise ConflictError("HANDOVER_FINALIZED", "The status of a finalized handover cannot be changed.")
    else:
        if not _has(db, user, "project_handover.edit_pending") or not can_access(db, user, row):
            raise AuthorizationError()
        if data.current_status in {"DELIVERED", "ACCEPTED"}:
            raise ConflictError("HANDOVER_REVIEW_REQUIRED", "Submit the handover for authorized delivery review first.")
    client = db.get(Client, data.client_id)
    if not client or not client.is_active:
        raise NotFoundError("Client not found or inactive.")
    linked_project_id = row.company_project_id
    if "company_project_number" in data.model_fields_set:
        if linked_project_id is not None:
            old_project = require_project_access(db, user, linked_project_id)
            _handover_company_project(db, user, row.client_id, old_project.project_number)
        linked_project_id = (
            _handover_company_project(db, user, data.client_id, data.company_project_number).id
            if data.company_project_number else None
        )
    elif linked_project_id is not None and row.client_id != data.client_id:
        raise ConflictError("HANDOVER_PROJECT_CLIENT_CHANGED", "Review the project link before changing the client.")
    engineer_ids = validate_handover_assignments(db, data, row)
    manager_id = None if data.project_manager_user_id else data.project_manager_id
    if manager_id and not db.get(ProjectManager, manager_id):
        raise NotFoundError("Project manager does not exist.")
    if not data.project_manager_user_id and not manager_id and data.project_manager_name:
        manager = ProjectManager(full_name=data.project_manager_name, email=data.project_manager_email, phone_number=data.project_manager_phone, is_active=True)
        db.add(manager); db.flush(); manager_id = manager.id
    product_values, point_values = validated_scope(db, data)
    if finalized:
        existing_products = list(db.scalars(select(HandoverProduct).where(HandoverProduct.handover_id == row.id)))
        confirmed_fields = ("product_id", "product_module_id", "service_id", "delivery_status", "delivered_version",
                            "delivery_percent", "delivery_date", "notes")
        saved_products = [{key: getattr(product, key) for key in confirmed_fields} for product in existing_products]
        def signature(product):
            fields = dict(product)
            for key in ("delivered_version", "notes"):
                fields[key] = fields.get(key) or None
            if fields["delivery_percent"] is not None:
                fields["delivery_percent"] = float(fields["delivery_percent"])
            return tuple(fields[key] for key in confirmed_fields)
        if "products" in data.model_fields_set and sorted(map(signature, saved_products), key=str) != sorted(
            map(signature, product_values), key=str
        ):
            raise ConflictError("HANDOVER_SCOPE_CONFIRMED", "Confirmed product delivery cannot be changed in the handover editor.")
    template_values = validated_templates(db, data)
    values = data.model_dump(exclude={"project_number", "recipient_user_ids", "products", "structured_pending_points", "source_templates", "project_manager_id", "customizations"})
    values.pop("company_project_number")
    if finalized or "current_status" not in data.model_fields_set:
        values["current_status"] = row.current_status
    old_values = {field: getattr(row, field) for field in values}
    old_values["company_project_id"] = row.company_project_id
    row.company_project_id = linked_project_id
    row.updated_at = server_now()
    for field, value in values.items():
        setattr(row, field, value)
    row.project_manager_id = manager_id
    if "customizations" in data.model_fields_set:
        row.customizations_json = data.customizations.model_dump_json() if data.customizations else None
    existing_recipients = list(db.scalars(
        select(HandoverRecipient).where(HandoverRecipient.handover_id == row.id)
    ))
    for recipient in existing_recipients:
        if recipient.user_id not in engineer_ids:
            db.delete(recipient)
    assigned_ids = {recipient.user_id for recipient in existing_recipients}
    if not finalized:
        db.execute(delete(HandoverProduct).where(HandoverProduct.handover_id == row.id))
        db.add_all(HandoverProduct(handover_id=row.id, **values) for values in product_values)
    db.execute(delete(HandoverPendingPoint).where(HandoverPendingPoint.handover_id == row.id))
    db.execute(delete(HandoverSourceTemplate).where(HandoverSourceTemplate.handover_id == row.id))
    db.add_all(HandoverRecipient(handover_id=row.id, user_id=engineer_id) for engineer_id in engineer_ids - assigned_ids)
    db.add_all(HandoverSourceTemplate(handover_id=row.id, **values) for values in template_values)
    db.add_all(HandoverPendingPoint(handover_id=row.id, **values) for values in point_values)
    new_values = data.model_dump()
    new_values["current_status"] = row.current_status
    db.add(AuditLog(actor_user_id=user.id, entity_type="ProjectHandover", entity_id=str(row.id), action="project_handover.updated", old_values_json=json.dumps(old_values, default=str), new_values_json=json.dumps(new_values, default=str)))
    db.commit(); db.refresh(row)
    return serialize(db, row, user)


@router.post("/{handover_id}/review", response_model=HandoverRead)
def review_handover(
    handover_id: int, data: HandoverReview, db: Session = Depends(get_db),
    user: User = Depends(require_permission("project_handover.review")),
) -> HandoverRead:
    row = handover_for_update(db, handover_id)
    if not reviewer_has_scope(db, user, row) or user.id in {row.delivered_by_user_id, last_submitter(db, row)}:
        raise AuthorizationError("A separate authorized reviewer must confirm delivery.")
    products = list(db.scalars(select(HandoverProduct).where(HandoverProduct.handover_id == row.id)))
    if row.current_status != "READY" or data.revision != review_revision(row, products):
        raise ConflictError("HANDOVER_REVIEW_STALE", "The submission changed. Open the latest handover and review it again.")
    decisions = {item.product_line_id: item.status for item in data.products}
    notes = (data.notes or "").strip()
    if len(decisions) != len(data.products) or set(decisions) != {product.id for product in products}:
        raise ConflictError("HANDOVER_REVIEW_INCOMPLETE", "Review every product line exactly once.")
    confirming = data.decision == "CONFIRM"
    if confirming and (not products or any(status != "DELIVERED" for status in decisions.values())):
        raise ConflictError("HANDOVER_DELIVERY_UNCONFIRMED", "Confirm delivery for every product before confirming the project.")
    today = server_today()
    if any(product.delivery_date and product.delivery_date > today and decisions[product.id] == "DELIVERED"
           for product in products):
        raise ConflictError("HANDOVER_FUTURE_DELIVERY", "Confirmed delivery dates cannot be in the future.")
    if not confirming and not notes:
        raise ConflictError("HANDOVER_RETURN_REASON_REQUIRED", "Explain what Implementation needs to correct.")
    old = {"status": row.current_status, "products": {product.id: product.delivery_status for product in products}}
    for product in products:
        product.delivery_status = decisions[product.id]
        product.delivery_date = (product.delivery_date or today) if product.delivery_status == "DELIVERED" else None
    row.current_status = "DELIVERED" if confirming else "ON_HOLD"
    row.updated_at = server_now()
    if notes:
        db.add(HandoverComment(handover_id=row.id, author_user_id=user.id, body=notes))
    db.add(AuditLog(
        actor_user_id=user.id, entity_type="ProjectHandover", entity_id=str(row.id),
        action="project_handover.confirmed" if confirming else "project_handover.returned",
        old_values_json=json.dumps(old), new_values_json=json.dumps({"status": row.current_status, "products": decisions}),
    ))
    db.commit()
    db.refresh(row)
    return serialize(db, row, user)


@router.delete("/{handover_id}", status_code=204)
def delete_handover(
    handover_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("project_handover.delete")),
    settings: Settings = Depends(get_settings),
) -> Response:
    row = db.get(ProjectHandover, handover_id)
    if not row:
        raise NotFoundError()
    if not can_access(db, user, row):
        raise AuthorizationError()
    filenames = db.scalars(select(HandoverDocument.stored_filename).where(
        HandoverDocument.handover_id == row.id,
    )).all()
    db.add(AuditLog(
        actor_user_id=user.id, entity_type="ProjectHandover", entity_id=str(row.id),
        action="project_handover.deleted",
        old_values_json=json.dumps({
            "project_number": row.project_number,
            "project_name": row.project_name,
            "client_id": row.client_id,
            "company_project_id": row.company_project_id,
            "current_status": row.current_status,
        }),
    ))
    db.delete(row)
    db.commit()
    if filenames:
        root = (Path(settings.attachment_storage_path).expanduser().resolve() / "internal-operations").resolve()
        directory = (root / str(handover_id)).resolve()
        if directory.parent == root:
            for filename in filenames:
                target = (directory / filename).resolve()
                if target.parent == directory:
                    try:
                        target.unlink(missing_ok=True)
                    except OSError:
                        logger.exception("Failed to remove an attachment for deleted handover %s", handover_id)
    return Response(status_code=204)


@router.get("/{handover_id}", response_model=HandoverRead)
def get_handover(handover_id: int, db: Session = Depends(get_db), user: User = Depends(require_permission("project_handover.view"))) -> HandoverRead:
    row=db.get(ProjectHandover,handover_id)
    if not row: raise NotFoundError()
    if not (can_access(db,user,row) or reviewer_has_scope(db, user, row)): raise AuthorizationError()
    return serialize(db,row,user)


@router.post("/{handover_id}/comments", response_model=HandoverRead)
def comment(handover_id: int, data: CommentCreate, db: Session = Depends(get_db), user: User = Depends(require_any_permission("project_handover.manage", "project_handover.submit"))) -> HandoverRead:
    row=db.get(ProjectHandover,handover_id)
    if not row: raise NotFoundError()
    if not can_access(db,user,row): raise AuthorizationError()
    db.add(HandoverComment(handover_id=row.id,author_user_id=user.id,body=data.body)); db.commit(); return serialize(db,row,user)

@router.post("/{handover_id}/documents",response_model=HandoverRead)
async def upload_doc(handover_id:int,upload:UploadFile=File(...),db:Session=Depends(get_db),user:User=Depends(require_any_permission("project_handover.manage", "project_handover.submit")),settings:Settings=Depends(get_settings))->HandoverRead:
    from app.modules.internal_operations.attachments import store_document
    row=db.get(ProjectHandover,handover_id)
    if not row or not can_access(db,user,row): raise NotFoundError()
    original,stored,content_type,size=await store_document(upload,handover_id,settings);db.add(HandoverDocument(handover_id=handover_id,original_filename=original,stored_filename=stored,content_type=content_type,size_bytes=size,uploaded_by_user_id=user.id));db.commit();return serialize(db,row,user)

@router.get("/{handover_id}/documents/{document_id}/download")
def download_doc(handover_id:int,document_id:int,db:Session=Depends(get_db),user:User=Depends(require_permission("project_handover.view")),settings:Settings=Depends(get_settings))->FileResponse:
    row=db.get(ProjectHandover,handover_id);doc=db.get(HandoverDocument,document_id)
    if not row or not doc or doc.handover_id!=handover_id or not (can_access(db,user,row) or reviewer_has_scope(db,user,row)): raise NotFoundError()
    path=Path(settings.attachment_storage_path).resolve()/"internal-operations"/str(handover_id)/doc.stored_filename
    return FileResponse(path,media_type=doc.content_type,filename=doc.original_filename)
