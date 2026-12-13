from datetime import date

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.clients.models import Client, ClientDepartmentLink, ClientStatus, Product, ProductModule, ServiceCatalogItem
from app.modules.contracts.models import BusinessCalendar, Contract, ContractCoverage, ContractTemplate
from app.modules.dashboards.models import SavedView
from app.modules.iam.models import AuditLog, Department, Permission, Profile, ProfilePermission, User
from app.modules.project_handovers.models import HandoverSourceTemplate, ProjectHandover
from app.modules.visits.models import ClientVisitEntitlement, VisitType


def setup_catalog(database: Session) -> tuple[ClientStatus, Department, BusinessCalendar]:
    status = ClientStatus(
        code="ONBOARD_ACTIVE",
        name="Onboarding active",
        portal_allowed=True,
        ticket_creation_allowed=True,
        is_active=True,
    )
    department = Department(code="ONBOARD_SUPPORT", name="Onboarding Support", is_active=True)
    calendar = BusinessCalendar(
        code="ONBOARD_CAL",
        name="Onboarding calendar",
        timezone="Africa/Cairo",
        is_active=True,
    )
    database.add_all([status, department, calendar])
    database.commit()
    return status, department, calendar


def create_template(client: TestClient, headers: dict[str, str], calendar_id: int) -> dict[str, object]:
    response = client.post(
        "/api/v1/contract-templates",
        headers=headers,
        json={
            "name": "Global starter",
            "template_type": "GLOBAL",
            "calendar_id": calendar_id,
            "default_duration_months": 12,
            "has_sla": True,
            "ticket_catalog_visibility": "CONTRACT_ONLY",
            "is_default": True,
            "is_active": True,
            "coverages": [],
        },
    )
    assert response.status_code == 201, response.text
    assert response.json()["code"].startswith("CTP-")
    return response.json()


def test_atomic_onboarding_generates_codes_and_snapshots_template(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    status, department, calendar = setup_catalog(database)
    template = create_template(client, admin_headers, calendar.id)
    manager = database.scalar(select(User).where(User.username == "admin"))
    visit_type = VisitType(code="TEMPLATE_VISIT", name="Template visit")
    product = Product(code="TEMPLATE_PRODUCT", name="Template product")
    service = ServiceCatalogItem(code="TEMPLATE_SERVICE", name="Template service")
    database.add_all([visit_type, product, service])
    database.flush()
    module = ProductModule(product_id=product.id, code="TEMPLATE_MODULE", name="Template module")
    database.add(module)
    database.commit()
    settings = {
        **template, "project_manager_user_id": manager.id, "default_acceptance_date": "2026-08-22",
        "default_delivery_date": "2026-08-20",
        "visit_defaults": [{"visit_type_id": visit_type.id, "allowed_visits": 4, "recurrence": "QUARTERLY"}],
        "coverages": [{"product_id": product.id, "product_module_id": module.id, "service_id": service.id}],
    }
    template_url = f"/api/v1/contract-templates/{template['id']}"
    invalid = client.patch(template_url, headers=admin_headers, json={
        **settings, "coverages": [{"product_module_id": module.id}],
    })
    assert invalid.status_code == 409, invalid.text
    update = client.patch(template_url, headers=admin_headers, json=settings)
    assert update.status_code == 200, update.text
    template = update.json()
    accepted = date(2026, 8, 22)
    response = client.post(
        "/api/v1/clients/onboard",
        headers=admin_headers,
        json={
            "client": {
                "name": "Template Client",
                "status_id": status.id,
                "owner_department_id": department.id,
                "timezone": "Africa/Cairo",
                "is_active": True,
            },
            "contact": {"full_name": "Optional Contact", "email": "contact@example.com"},
            "contract": {
                "template_id": template["id"],
                "expected_template_version": template["version"],
                "idempotency_key": "onboard-template-client-001",
                "change_overrides": {},
            },
            "source": "CLIENT_SETUP",
        },
    )
    assert response.status_code == 201, response.text
    result = response.json()
    assert result["client_code"].startswith("CLI-")
    assert result["contact_code"].startswith("CON-")
    assert result["contract_number"].startswith("CTR-2026-")
    contract = database.get(Contract, result["contract_id"])
    assert contract is not None
    assert contract.acceptance_date == accepted
    assert contract.start_date == accepted
    assert contract.end_date == date(2027, 8, 21)
    assert contract.source_template_id == template["id"]
    assert contract.source_template_version == template["version"]
    assert contract.project_manager_user_id == manager.id
    assert contract.delivery_date == date(2026, 8, 20)
    coverage = database.scalars(select(ContractCoverage).where(ContractCoverage.contract_id == contract.id)).one()
    assert (coverage.product_id, coverage.product_module_id, coverage.service_id) == (product.id, module.id, service.id)
    entitlement = database.scalars(select(ClientVisitEntitlement).where(
        ClientVisitEntitlement.contract_id == contract.id,
    )).one()
    assert (entitlement.visit_type_id, entitlement.allowed_visits, entitlement.recurrence) == (
        visit_type.id, 4, "QUARTERLY",
    )
    assert (entitlement.service_period_start, entitlement.service_period_end) == (contract.start_date, contract.end_date)

    update = client.patch(
        f"/api/v1/contract-templates/{template['id']}",
        headers=admin_headers,
        json={**template, "name": "Changed template", "default_duration_months": 24},
    )
    assert update.status_code == 200, update.text
    database.refresh(contract)
    assert contract.end_date == date(2027, 8, 21)
    assert contract.name == "Template Client — Global starter"


def test_client_only_then_create_separate_contract_is_idempotent(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    status, department, calendar = setup_catalog(database)
    template = create_template(client, admin_headers, calendar.id)
    onboard = client.post(
        "/api/v1/clients/onboard",
        headers=admin_headers,
        json={
            "client": {
                "name": "Client Without Contract",
                "status_id": status.id,
                "owner_department_id": department.id,
                "timezone": "Africa/Cairo",
            },
            "contact": None,
            "contract": None,
            "source": "DELIVERY_PROJECT",
        },
    )
    assert onboard.status_code == 201, onboard.text
    assert onboard.json()["contract_id"] is None
    client_id = onboard.json()["client_id"]
    payload = {
        "template_id": template["id"],
        "expected_template_version": template["version"],
        "acceptance_date": "2026-08-22",
        "idempotency_key": "existing-client-contract-001",
        "change_overrides": {},
    }
    first = client.post(f"/api/v1/clients/{client_id}/contracts/from-template", headers=admin_headers, json=payload)
    second = client.post(f"/api/v1/clients/{client_id}/contracts/from-template", headers=admin_headers, json=payload)
    assert first.status_code == 201, first.text
    assert second.status_code == 201, second.text
    assert first.json()["id"] == second.json()["id"]
    assert database.scalar(select(Client).where(Client.id == client_id)) is not None
    assert len(database.scalars(select(Contract).where(Contract.client_id == client_id)).all()) == 1
    assert database.scalar(select(ContractTemplate).where(ContractTemplate.id == template["id"])) is not None


def test_client_can_be_shared_with_multiple_departments(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    status, owner, _ = setup_catalog(database)
    shared_a = Department(code="SHARED_A", name="Shared A", is_active=True)
    shared_b = Department(code="SHARED_B", name="Shared B", is_active=True)
    database.add_all([shared_a, shared_b])
    database.commit()
    response = client.post(
        "/api/v1/clients",
        headers=admin_headers,
        json={
            "name": "Multi Department Client",
            "status_id": status.id,
            "owner_department_id": owner.id,
            "shared_department_ids": [owner.id, shared_a.id, shared_b.id],
            "timezone": "Africa/Cairo",
        },
    )
    assert response.status_code == 201, response.text
    assert set(response.json()["shared_department_ids"]) == {shared_a.id, shared_b.id}
    links = database.scalars(
        select(ClientDepartmentLink).where(ClientDepartmentLink.client_id == response.json()["id"])
    ).all()
    assert {link.department_id for link in links} == {shared_a.id, shared_b.id}


def test_department_creation_provisions_escalation_saved_views(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    response = client.post(
        "/api/v1/departments",
        headers=admin_headers,
        json={"name": "Automatic Queue", "is_active": True},
    )
    assert response.status_code == 201, response.text
    assert response.json()["code"].startswith("DEP-")
    rows = database.scalars(
        select(SavedView).where(SavedView.department_id == response.json()["id"])
    ).all()
    assert {row.name.split(" — ")[-1] for row in rows} == {
        "Escalations Received",
        "New Department Requests",
        "Department Work In Progress",
        "Escalations Sent",
        "Resolved / Returned",
    }
    assert all(row.scope == "DEPARTMENT" for row in rows)


def test_contract_template_types_are_managed_master_data(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    seeded = client.get("/api/v1/contract-template-types", headers=admin_headers)
    assert seeded.status_code == 200, seeded.text
    assert "GLOBAL" in {row["code"] for row in seeded.json()}

    created = client.post(
        "/api/v1/contract-template-types",
        headers=admin_headers,
        json={"name": "Cloud Services", "description": "Cloud service agreements", "is_active": True},
    )
    assert created.status_code == 201, created.text
    assert created.json()["code"].startswith("CTT-")

    updated = client.patch(
        f"/api/v1/contract-template-types/{created.json()['id']}",
        headers=admin_headers,
        json={"name": "Managed Cloud", "description": "Managed cloud agreements", "is_active": True},
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["name"] == "Managed Cloud"

    deleted = client.delete(
        f"/api/v1/contract-template-types/{created.json()['id']}", headers=admin_headers
    )
    assert deleted.status_code == 204, deleted.text


def test_delivery_project_number_is_generated_automatically(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    status, department, _ = setup_catalog(database)
    created_client = client.post(
        "/api/v1/clients",
        headers=admin_headers,
        json={
            "name": "Delivery Number Client",
            "status_id": status.id,
            "owner_department_id": department.id,
            "timezone": "Africa/Cairo",
        },
    )
    assert created_client.status_code == 201, created_client.text
    handover = client.post(
        "/api/v1/project-handovers",
        headers=admin_headers,
        json={
            "project_name": "Automatic Number Project",
            "client_id": created_client.json()["id"],
            "recipient_user_ids": [],
            "current_status": "DRAFT",
            "products": [],
        },
    )
    assert handover.status_code == 201, handover.text
    assert handover.json()["project_number"].startswith("PRJ-2026-")
    updated = client.patch(
        f"/api/v1/project-handovers/{handover.json()['id']}",
        headers=admin_headers,
        json={
            "project_name": "Updated Pending Project",
            "client_id": created_client.json()["id"],
            "recipient_user_ids": [],
            "current_status": "READY",
            "pending_points": "Awaiting final customer sign-off",
            "products": [],
        },
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["project_name"] == "Updated Pending Project"
    assert updated.json()["pending_points"] == "Awaiting final customer sign-off"
    finalized = client.patch(
        f"/api/v1/project-handovers/{handover.json()['id']}",
        headers=admin_headers,
        json={
            "project_name": "Updated Pending Project",
            "client_id": created_client.json()["id"],
            "recipient_user_ids": [],
            "current_status": "DELIVERED",
            "products": [],
        },
    )
    assert finalized.status_code == 409, finalized.text
    assert finalized.json()["error"]["code"] == "HANDOVER_REVIEW_REQUIRED"
    legacy = database.get(ProjectHandover, handover.json()["id"])
    legacy.current_status = "DELIVERED"
    database.commit()
    corrected = client.patch(
        f"/api/v1/project-handovers/{handover.json()['id']}",
        headers=admin_headers,
        json={
            "project_name": "Corrected Delivery",
            "client_id": created_client.json()["id"],
            "notes": "Corrected delivery notes",
        },
    )
    assert corrected.status_code == 200, corrected.text
    assert corrected.json()["project_name"] == "Corrected Delivery"
    assert corrected.json()["notes"] == "Corrected delivery notes"
    assert corrected.json()["current_status"] == "DELIVERED"
    locked = client.patch(
        f"/api/v1/project-handovers/{handover.json()['id']}",
        headers=admin_headers,
        json={
            "project_name": "Forbidden Reopen",
            "client_id": created_client.json()["id"],
            "recipient_user_ids": [],
            "current_status": "DRAFT",
            "products": [],
        },
    )
    assert locked.status_code == 409
    assert locked.json()["error"]["code"] == "HANDOVER_FINALIZED"

    path = f"/api/v1/project-handovers/{handover.json()['id']}"
    permission_id = database.scalar(select(Permission.id).where(Permission.code == "project_handover.delete"))
    profile_id = database.scalar(select(Profile.id).where(Profile.code == "ADMINISTRATOR"))
    database.delete(database.get(ProfilePermission, (profile_id, permission_id)))
    database.commit()
    assert client.delete(path, headers=admin_headers).status_code == 403
    assert client.get(path, headers=admin_headers).status_code == 200

    database.add(ProfilePermission(profile_id=profile_id, permission_id=permission_id))
    database.commit()
    assert client.delete(path, headers=admin_headers).status_code == 204
    assert client.get(path, headers=admin_headers).status_code == 404
    assert database.get(Client, created_client.json()["id"]) is not None
    assert database.scalar(select(AuditLog.id).where(
        AuditLog.entity_type == "ProjectHandover",
        AuditLog.entity_id == str(handover.json()["id"]),
        AuditLog.action == "project_handover.deleted",
    )) is not None


def test_project_handover_keeps_multiple_template_versions(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    status, department, calendar = setup_catalog(database)
    first = create_template(client, admin_headers, calendar.id)
    second_response = client.post(
        "/api/v1/contract-templates",
        headers=admin_headers,
        json={
            "name": "Additional delivery scope",
            "template_type": "GLOBAL",
            "calendar_id": calendar.id,
            "default_duration_months": 12,
            "has_sla": True,
            "ticket_catalog_visibility": "CONTRACT_ONLY",
            "is_default": False,
            "is_active": True,
            "coverages": [],
        },
    )
    assert second_response.status_code == 201, second_response.text
    second = second_response.json()
    customer = client.post(
        "/api/v1/clients",
        headers=admin_headers,
        json={
            "name": "Multi-template delivery customer",
            "status_id": status.id,
            "owner_department_id": department.id,
            "timezone": "Africa/Cairo",
        },
    )
    assert customer.status_code == 201, customer.text
    sources = [
        {"template_id": first["id"], "template_version": first["version"]},
        {"template_id": second["id"], "template_version": second["version"]},
    ]
    handover = client.post(
        "/api/v1/project-handovers",
        headers=admin_headers,
        json={
            "project_name": "Combined template project",
            "client_id": customer.json()["id"],
            "recipient_user_ids": [],
            "current_status": "DRAFT",
            "source_templates": sources,
            "products": [],
        },
    )
    assert handover.status_code == 201, handover.text
    assert handover.json()["source_templates"] == sources
    stored = list(
        database.scalars(
            select(HandoverSourceTemplate).where(
                HandoverSourceTemplate.handover_id == handover.json()["id"]
            )
        )
    )
    assert {(row.template_id, row.template_version) for row in stored} == {
        (first["id"], first["version"]),
        (second["id"], second["version"]),
    }


def test_handover_filters_employee_roles_and_saves_scope_and_customizations(
    client: TestClient, admin_headers: dict[str, str], database: Session
) -> None:
    from app.modules.iam.models import User

    status, other, _ = setup_catalog(database)
    support = Department(code="SUPPORT", name="Support", is_active=True)
    pmo = Department(code="PMO", name="Project Management", is_active=True)
    database.add_all([support, pmo])
    database.flush()
    staff = {}
    for code, department_id, active in (
        ("support", support.id, True), ("manager", pmo.id, True),
        ("other", other.id, True), ("inactive", support.id, False),
    ):
        email = f"delivery-{code}@example.com"
        employee = User(
            full_name=f"Delivery {code}", username=email, username_normalized=email,
            email=email, email_normalized=email, password_hash="unused", department_id=department_id,
            phone_number="555-0101", is_active=active,
        )
        database.add(employee)
        staff[code] = employee
    database.commit()

    root = "/api/v1/project-handovers"
    engineers = client.get(f"{root}/options/engineers", headers=admin_headers)
    managers = client.get(f"{root}/options/project-managers", headers=admin_headers)
    assert engineers.status_code == managers.status_code == 200
    engine_ids = {row["id"] for row in engineers.json()}
    assert staff["support"].id in engine_ids
    assert engine_ids.isdisjoint(staff[role].id for role in ("manager", "other", "inactive"))
    assert {row["id"] for row in managers.json()} == {staff["manager"].id}

    customer = client.post("/api/v1/clients", headers=admin_headers, json={
        "name": "Delivery Wizard Customer", "status_id": status.id, "owner_department_id": other.id,
    })
    assert customer.status_code == 201, customer.text
    matching_clients = client.get(
        f"{root}/options/clients", headers=admin_headers, params={"search": "  wizard CUSTOMER  "},
    )
    assert matching_clients.status_code == 200, matching_clients.text
    assert [row["id"] for row in matching_clients.json()] == [customer.json()["id"]]
    product = client.post("/api/v1/products", headers=admin_headers, json={"name": "Delivery Product"})
    assert product.status_code == 201, product.text
    product_id = product.json()["id"]
    modules = []
    for name in ("Module Alpha", "Module Beta"):
        result = client.post(
            f"/api/v1/products/{product_id}/modules", headers=admin_headers, json={"name": name},
        )
        assert result.status_code == 201, result.text
        modules.append(result.json()["id"])

    payload = {
        "project_name": "Multi-module delivery", "client_id": customer.json()["id"],
        "project_manager_user_id": staff["manager"].id, "recipient_user_ids": [staff["support"].id],
        "current_status": "READY", "customizations": {
            "ui": "Custom intake screen", "reports": "Daily audit report", "integrations": "ERP interface",
        },
        "products": [
            {"product_id": product_id, "product_module_id": module, "delivery_status": "DELIVERED"}
            for module in modules
        ],
        "structured_pending_points": [{
            "product_id": product_id, "product_module_id": modules[1], "description": "Confirm report access",
        }],
    }
    wrong_recipient = client.post(root, headers=admin_headers, json={
        **payload, "recipient_user_ids": [staff["manager"].id],
    })
    assert wrong_recipient.status_code == 409, wrong_recipient.text
    wrong_manager = client.post(root, headers=admin_headers, json={
        **payload, "project_manager_user_id": staff["support"].id,
    })
    assert wrong_manager.status_code == 409, wrong_manager.text

    handover = client.post(root, headers=admin_headers, json=payload)
    assert handover.status_code == 201, handover.text
    result = handover.json()
    assert result["project_manager_name"] == staff["manager"].full_name
    assert result["project_manager_email"] == staff["manager"].email
    assert result["project_manager_phone"] == staff["manager"].phone_number
    assert set(row["product_module_id"] for row in result["products"]) == set(modules)
    assert result["structured_pending_points"][0]["product_module_id"] == modules[1]
    assert result["customizations"]["integrations"] == "ERP interface"

    handover_url = f"{root}/{result['id']}"
    updated = client.patch(handover_url, headers=admin_headers, json={
        **payload, "customizations": {"other": "Deployment runbook"},
    })
    assert updated.status_code == 200, updated.text
    reloaded = client.get(handover_url, headers=admin_headers)
    assert reloaded.status_code == 200, reloaded.text
    assert reloaded.json()["customizations"]["other"] == "Deployment runbook"
    assert reloaded.json()["customizations"]["ui"] is None
