from datetime import date, timedelta

from sqlalchemy import select

from app.modules.clients.models import (
    Branch,
    ClientInstallation,
    ClientStatus,
    Environment,
    Product,
    ProductModule,
    SupportTeam,
    SupportTeamMember,
)
from app.modules.contracts.models import (
    BusinessCalendar, Contract, ContractCoverage, ContractRenewalOpportunity, ContractType, SlaPolicy, SlaTarget,
)
from app.modules.contracts.service import evaluate_entitlement
from app.modules.project_handovers.models import ProjectHandover
from app.modules.iam.models import (
    Department,
    Permission,
    Profile,
    ProfilePermission,
    User,
    UserClientScope,
    UserProfile,
)
from app.modules.iam.security import create_access_token, hash_password
from app.modules.notifications.models import Notification
from app.modules.projects.models import (
    CompanyProject,
    ProjectAssignmentRequest,
    ProjectDeliveryScope,
    ProjectEvidence,
    ProjectModuleScope,
    ProjectPhase,
    ProjectPhaseModuleScope,
    ProjectProductScope,
    ProjectTask,
)
from app.tests.conftest import TEST_SETTINGS
from scripts.backfill_warranty_links import ReviewedBatch, backfill_batch


def _scoped_user_headers(database, department: Department, *permission_codes: str):
    user = User(
        full_name=f"{department.name} scoped user",
        username=f"scope-{department.code.lower()}",
        username_normalized=f"scope-{department.code.lower()}",
        email=f"scope-{department.code.lower()}@example.com",
        email_normalized=f"scope-{department.code.lower()}@example.com",
        password_hash=hash_password("ScopedPassword!123"),
        department_id=department.id,
        is_active=True,
        require_password_change=False,
    )
    profile = Profile(
        code=f"SCOPE-{department.code}",
        name=f"{department.name} scoped profile",
        profile_type="EMPLOYEE",
        is_active=True,
    )
    database.add_all([user, profile])
    database.flush()
    database.add(UserProfile(user_id=user.id, profile_id=profile.id, is_primary=True))
    permission_ids = list(
        database.scalars(select(Permission.id).where(Permission.code.in_(permission_codes)))
    )
    assert len(permission_ids) == len(set(permission_codes))
    database.add_all(
        ProfilePermission(profile_id=profile.id, permission_id=permission_id)
        for permission_id in permission_ids
    )
    database.commit()
    return user, {"Authorization": f"Bearer {create_access_token(user.id, TEST_SETTINGS)}"}


def _scope(client, headers, database):
    account = client.post(
        "/api/v1/accounts", headers=headers, json={"code": "MEG", "name": "Millensys Egypt"}
    ).json()
    organization = client.post(
        "/api/v1/organizations",
        headers=headers,
        json={"account_id": account["id"], "code": "UHIA", "name": "UHIA"},
    ).json()
    status_id = database.scalar(select(ClientStatus.id))
    customer = client.post(
        "/api/v1/clients",
        headers=headers,
        json={"name": "UHIA Luxor", "status_id": status_id, "organization_id": organization["id"]},
    ).json()
    return account, organization, customer


def test_create_internal_project_without_customer(client, admin_headers, database):
    department = Department(code="INT-PRJ", name="Internal Projects", is_active=True)
    database.add(department)
    database.commit()
    manager = database.scalar(select(User.id).where(User.username == "admin"))
    payload = {
        "project_number": "INTERNAL-001",
        "name": "Internal rollout",
        "kind": "INTERNAL",
        "owning_department_id": department.id,
        "project_manager_user_id": manager,
    }
    rejected = client.post("/api/v1/projects", headers=admin_headers, json={**payload, "client_id": 1})
    assert rejected.status_code == 422
    response = client.post("/api/v1/projects", headers=admin_headers, json=payload)
    assert response.status_code == 201, response.text
    project = response.json()
    assert project["kind"] == "INTERNAL"
    assert all(project[key] is None for key in ("account_id", "organization_id", "client_id"))
    scopes = client.get(f"/api/v1/projects/{project['id']}/delivery-scopes", headers=admin_headers)
    assert scopes.status_code == 200
    assert [scope["kind"] for scope in scopes.json()] == ["INTERNAL"]


def test_delivery_scope_list_filters_customer_before_pagination(client, admin_headers, database):
    account, organization, customer = _scope(client, admin_headers, database)
    second = client.post(
        "/api/v1/clients",
        headers=admin_headers,
        json={
            "name": "Second site customer",
            "status_id": database.scalar(select(ClientStatus.id)),
            "organization_id": organization["id"],
        },
    ).json()
    department = Department(code="DELIVERY", name="Delivery", is_active=True)
    database.add(department)
    database.commit()
    actor, headers = _scoped_user_headers(
        database, department, "project.portfolio.view", "client.view", "project.manage.assigned"
    )
    project = CompanyProject(
        project_number="SCOPE-001", name="Scoped rollout", account_id=account["id"],
        organization_id=organization["id"], client_id=customer["id"],
        owning_department_id=department.id, project_manager_user_id=actor.id,
        created_by_user_id=actor.id,
    )
    database.add(project)
    database.flush()
    product = Product(code="SCOPE-PRODUCT", name="Scope product")
    environment = Environment(code="SCOPE-ENV", name="Scope environment")
    database.add_all([product, environment])
    database.flush()
    database.add_all([
        ClientInstallation(client_id=customer["id"], product_id=product.id,
                           environment_id=environment.id, installation_name="Visible installation"),
        ClientInstallation(client_id=second["id"], product_id=product.id,
                           environment_id=environment.id, installation_name="Hidden installation"),
    ])
    database.add_all([
        UserClientScope(user_id=actor.id, client_id=customer["id"]),
        ProjectDeliveryScope(project_id=project.id, scope_key="hidden", kind="CUSTOMER", client_id=second["id"]),
        ProjectDeliveryScope(project_id=project.id, scope_key="visible", kind="CUSTOMER", client_id=customer["id"]),
    ])
    database.commit()
    url = f"/api/v1/projects/{project.id}/delivery-scopes"
    options = client.get(f"{url}/options", headers=headers)
    assert options.status_code == 200
    assert [row["id"] for row in options.json()["clients"]] == [customer["id"]]
    assert [row["name"] for row in options.json()["installations"]] == ["Visible installation"]
    response = client.get(url, headers=headers, params={"limit": 1})
    assert response.status_code == 200
    assert [row["client_id"] for row in response.json()] == [customer["id"]]
    assert response.json()[0]["client_name"] == customer["name"]
    assert client.get(url, headers=headers, params={"after_id": response.json()[0]["id"]}).json() == []
    assert client.post(url, headers=headers, json={"client_id": second["id"]}).status_code == 404
    payload = {"client_id": customer["id"]}
    created = client.post(url, headers=headers, json=payload)
    assert created.status_code == 201
    assert created.json()["client_id"] == customer["id"]
    assert client.post(url, headers=headers, json=payload).status_code == 409

    calendar_id = database.scalar(select(BusinessCalendar.id))
    contracts = [
        Contract(
            contract_number=number, client_id=client_id, name=number, status=state,
            start_date=date.today() - timedelta(days=1),
            end_date=date.today() + timedelta(days=30), calendar_id=calendar_id,
        )
        for number, client_id, state in (
            ("SCOPE-ACTIVE", customer["id"], "ACTIVE"),
            ("SCOPE-DRAFT", customer["id"], "DRAFT"),
            ("SCOPE-OTHER", second["id"], "ACTIVE"),
        )
    ]
    database.add_all(contracts)
    database.commit()
    active, draft, other = contracts
    scope_path = f"{url}/{created.json()['id']}"
    assign = f"{scope_path}/contract"
    choices = client.get(f"{scope_path}/contract-options", headers=admin_headers)
    assert choices.status_code == 200, choices.text
    assert {row["id"] for row in choices.json()} == {active.id, draft.id}
    assert client.put(assign, headers=headers, json={
        "contract_id": active.id, "expected_contract_id": None,
    }).status_code == 403
    assert client.put(assign, headers=admin_headers, json={
        "contract_id": other.id, "expected_contract_id": None,
    }).status_code == 404
    branch = Branch(client_id=customer["id"], code="SCOPE-BRANCH", name="Covered branch")
    database.add(branch)
    database.flush()
    branch_coverage = ContractCoverage(contract_id=active.id, branch_id=branch.id)
    database.add(branch_coverage)
    database.commit()
    restricted = client.put(assign, headers=admin_headers, json={
        "contract_id": active.id, "expected_contract_id": None,
    })
    assert restricted.status_code == 409, restricted.text
    assert "coverage amendment" in restricted.text
    database.delete(branch_coverage)
    database.commit()
    assigned = client.put(assign, headers=admin_headers, json={
        "contract_id": active.id, "expected_contract_id": None,
    })
    assert assigned.status_code == 200, assigned.text
    assert assigned.json()["contract_id"] == active.id
    assert client.put(assign, headers=admin_headers, json={
        "contract_id": draft.id, "expected_contract_id": None,
    }).status_code == 409
    linked_draft = client.put(assign, headers=admin_headers, json={
        "contract_id": draft.id, "expected_contract_id": active.id,
    })
    assert linked_draft.status_code == 200, linked_draft.text
    assert linked_draft.json()["contract_id"] == draft.id
    assert client.delete(f"/api/v1/contracts/{draft.id}", headers=admin_headers).status_code == 409
    assert all(row["contract_id"] is None for row in client.get(url, headers=headers).json())
    cleared = client.put(assign, headers=admin_headers, json={
        "contract_id": None, "expected_contract_id": draft.id,
    })
    assert cleared.status_code == 200, cleared.text
    assert cleared.json()["contract_id"] is None

    branch_scope = client.post(url, headers=admin_headers, json={
        "client_id": customer["id"], "branch_id": branch.id, "product_id": product.id,
    })
    assert branch_scope.status_code == 201, branch_scope.text
    draft_url = f"{url}/{branch_scope.json()['id']}/contract-draft"
    warranty_id = database.scalar(select(ContractType.id).where(ContractType.code == "WARRANTY"))
    owner_id = database.scalar(select(User.id).where(User.username == "admin"))
    policy = SlaPolicy(code="PROJECT-WARRANTY", name="Project Warranty", calendar_id=calendar_id)
    database.add(policy)
    database.flush()
    database.add(SlaTarget(policy_id=policy.id, priority="P1", first_response_minutes=15, resolution_minutes=60))
    database.commit()
    publication = client.post(f"/api/v1/sla-policies/{policy.id}/publish", headers=admin_headers)
    assert publication.status_code == 201, publication.text
    handover = client.post("/api/v1/project-handovers", headers=admin_headers, json={
        "client_id": customer["id"], "project_name": project.name,
        "company_project_number": project.project_number, "warranty_months": 1,
        "warranty_start_date": date.today().isoformat(),
    })
    assert handover.status_code == 201, handover.text
    assert handover.json()["company_project_number"] == project.project_number
    defaults = client.get(draft_url.replace("contract-draft", "warranty-draft-options"), headers=admin_headers)
    assert defaults.status_code == 200, defaults.text
    assert defaults.json()["dates"]["start_date"] == date.today().isoformat()
    draft_payload = {
        "contract_number": "SCOPE-WARRANTY",
        "name": "New branch warranty",
        "contract_type_id": warranty_id,
        "calendar_id": calendar_id,
        "start_date": date.today().isoformat(),
        "end_date": (date.today() + timedelta(days=30)).isoformat(),
        "expected_contract_id": None,
        "sla_policy_id": policy.id,
        "renewal_owner_user_id": owner_id,
    }
    duplicate = client.post(draft_url, headers=admin_headers, json={
        **draft_payload, "contract_number": active.contract_number,
    })
    assert duplicate.status_code == 409, duplicate.text
    generated = client.post(draft_url, headers=admin_headers, json=draft_payload)
    assert generated.status_code == 201, generated.text
    draft_id = generated.json()["id"]
    assert generated.json()["status"] == "DRAFT"
    assert generated.json()["coverage_validation_level"] == "FULL"
    assert generated.json()["sla_policy_id"] == policy.id
    renewal = database.scalar(select(ContractRenewalOpportunity).where(
        ContractRenewalOpportunity.source_contract_id == draft_id,
    ))
    assert renewal is not None and renewal.owner_user_id == owner_id
    warranty_terms = client.get("/api/v1/project-handovers/options/warranty-terms", headers=admin_headers, params={
        "project_number": project.project_number, "client_id": customer["id"],
    })
    assert warranty_terms.status_code == 200, warranty_terms.text
    assert warranty_terms.json() == [{
        "id": draft_id, "number": draft_payload["contract_number"],
        "start_date": draft_payload["start_date"], "end_date": draft_payload["end_date"],
    }]
    repeated = client.post(draft_url, headers=admin_headers, json=draft_payload)
    assert repeated.status_code == 201, repeated.text
    assert repeated.json()["id"] == draft_id
    coverage = database.scalar(select(ContractCoverage).where(ContractCoverage.contract_id == draft_id))
    assert coverage is not None
    assert (coverage.branch_id, coverage.product_id) == (branch.id, product.id)
    planned = database.get(Contract, draft_id)
    assert planned is not None
    planned.status = "ACTIVE"
    database.commit()
    legacy_handover = client.post("/api/v1/project-handovers", headers=admin_headers, json={
        "client_id": customer["id"], "project_name": "Historical Warranty handover",
        "current_status": "DRAFT", "warranty_start_date": date.today().isoformat(),
    })
    assert legacy_handover.status_code == 201, legacy_handover.text
    legacy_id = legacy_handover.json()["id"]
    database.get(ProjectHandover, legacy_id).current_status = "DELIVERED"
    database.commit()
    assert legacy_handover.json()["company_project_number"] is None
    batch = ReviewedBatch.model_validate({"handovers": [{
        "handover_id": legacy_id, "project_id": project.id, "warranty_id": planned.id,
        "review_reference": "Contracts approval 124",
    }]})
    reviewer = database.get(User, owner_id)
    assert backfill_batch(database, batch, reviewer)[0]["status"] == "ready"
    assert backfill_batch(database, batch, reviewer, apply=True)[0]["status"] == "linked"
    database.commit()
    assert backfill_batch(database, batch, reviewer, apply=True)[0]["status"] == "already_linked"
    linked = client.get(f"/api/v1/project-handovers/{legacy_id}", headers=admin_headers)
    assert linked.status_code == 200, linked.text
    assert linked.json()["company_project_number"] == project.project_number
    _, unscoped, _ = evaluate_entitlement(database, client_id=customer["id"], product_id=product.id)
    _, scoped, _ = evaluate_entitlement(
        database, client_id=customer["id"], branch_id=branch.id, product_id=product.id,
    )
    assert unscoped is None or unscoped.id != draft_id
    assert scoped is not None and scoped.id == draft_id
    coverage_url = "/api/v1/contracts/client-coverage"
    overview = client.get(coverage_url, headers=admin_headers, params={"client_id": customer["id"]})
    assert overview.status_code == 200, overview.text
    terms = {term["id"]: term for term in overview.json()["items"]}
    assert other.id not in terms
    assert terms[draft_id]["type"] == "Warranty"
    assert terms[draft_id]["coverage"][0]["branch"] == branch.name
    assert terms[draft_id]["coverage"][0]["product"] == product.name
    assert client.get(coverage_url, headers=headers, params={"client_id": customer["id"]}).status_code == 403


def test_delivery_coverage_request_creates_coverage_only_after_contract_review(
    client, admin_headers, database,
):
    account, organization, customer = _scope(client, admin_headers, database)
    department = Department(code="COVERAGE-PM", name="Coverage Project Management", is_active=True)
    database.add(department)
    database.commit()
    manager, manager_headers = _scoped_user_headers(
        database, department, "project.portfolio.view", "project.manage.assigned", "client.view", "contract.view",
    )
    project = CompanyProject(
        project_number="COVERAGE-REQ-01", name="Branch delivery", account_id=account["id"],
        organization_id=organization["id"], client_id=customer["id"], owning_department_id=department.id,
        project_manager_user_id=manager.id, created_by_user_id=manager.id,
    )
    covered = Branch(client_id=customer["id"], code="COVERED", name="Covered branch")
    new = Branch(client_id=customer["id"], code="NEW", name="New delivery branch")
    denied = Branch(client_id=customer["id"], code="DENIED", name="Separate delivery branch")
    today = date.today()
    contract = Contract(
        contract_number="COVERAGE-WORKFLOW", name="Existing support agreement", client_id=customer["id"],
        start_date=today - timedelta(days=1), end_date=today + timedelta(days=30),
        calendar_id=database.scalar(select(BusinessCalendar.id)), coverage_validation_level="FULL",
    )
    database.add_all([project, covered, new, denied, contract])
    database.flush()
    database.add(ContractCoverage(contract_id=contract.id, branch_id=covered.id))
    database.commit()
    scopes = f"/api/v1/projects/{project.id}/delivery-scopes"
    queue = "/api/v1/contracts/delivery-coverage-requests"
    unassigned_queue = "/api/v1/contracts/unassigned-delivery-scopes"
    requested = []
    for branch in (new, denied):
        scope = client.post(scopes, headers=manager_headers, json={
            "client_id": customer["id"], "branch_id": branch.id,
        })
        assert scope.status_code == 201, scope.text
        path = f"{scopes}/{scope.json()['id']}/coverage-requests"
        payload = {
            "contract_id": contract.id, "effective_from": today.isoformat(),
            "reason": f"Extend support to {branch.name}",
        }
        response = client.post(path, headers=manager_headers, json=payload)
        assert response.status_code == 201, response.text
        assert response.json()["status"] == "PENDING"
        duplicate = client.post(path, headers=manager_headers, json=payload)
        assert duplicate.json()["id"] == response.json()["id"]
        requested.append((path, response.json()["id"]))
    unassigned = client.get(unassigned_queue, headers=admin_headers)
    assert unassigned.status_code == 200, unassigned.text
    assert {row["branch_name"] for row in unassigned.json()} == {new.name, denied.name}
    assert client.get(unassigned_queue, headers=manager_headers).status_code == 403
    approvals = {"decision": "APPROVED", "note": "Coverage approved for the delivery branch."}
    first_path, first_id = requested[0]
    rejected_path, rejected_id = requested[1]
    assert not database.scalar(select(ContractCoverage.id).where(ContractCoverage.branch_id == new.id))
    assert client.get(queue, headers=manager_headers).status_code == 403
    assert client.post(f"{queue}/{first_id}/decision", headers=manager_headers, json=approvals).status_code == 403
    pending = client.get(queue, headers=admin_headers)
    assert pending.status_code == 200, pending.text
    assert {row["branch_name"] for row in pending.json()} == {new.name, denied.name}
    overlap_path = f"{queue}/{first_id}/overlap"
    assert client.get(overlap_path, headers=manager_headers).status_code == 403
    assert client.get(overlap_path, headers=admin_headers).json() == {
        "effective_from": today.isoformat(), "contract_numbers": [],
    }
    competing = Contract(
        contract_number="COVERAGE-OTHER", name="Separate support agreement", client_id=customer["id"],
        start_date=today, end_date=contract.end_date, calendar_id=contract.calendar_id,
        coverage_validation_level="FULL",
    )
    database.add(competing)
    database.flush()
    database.add(ContractCoverage(contract_id=competing.id, branch_id=denied.id))
    database.commit()
    assert client.get(f"{queue}/{rejected_id}/overlap", headers=admin_headers).json() == {
        "effective_from": today.isoformat(), "contract_numbers": [competing.contract_number],
    }
    linked_scope = database.scalar(select(ProjectDeliveryScope).where(
        ProjectDeliveryScope.project_id == project.id, ProjectDeliveryScope.branch_id == new.id,
    ))
    linked_scope.contract_id = competing.id
    database.commit()
    conflict = client.post(f"{queue}/{first_id}/decision", headers=admin_headers, json=approvals)
    assert conflict.status_code == 409, conflict.text
    assert client.get(first_path, headers=manager_headers).json()[0]["status"] == "PENDING"
    assert not database.scalar(select(ContractCoverage.id).where(ContractCoverage.branch_id == new.id))
    linked_scope.contract_id = None
    database.commit()
    approved = client.post(f"{queue}/{first_id}/decision", headers=admin_headers, json=approvals)
    assert approved.status_code == 200, approved.text
    assert approved.json()["applied_effective_from"] == today.isoformat()
    applied = database.get(ContractCoverage, approved.json()["applied_coverage_id"])
    assert applied is not None and applied.branch_id == new.id
    assert applied.client_ids == [customer["id"]]
    scopes_after_review = client.get(scopes, headers=admin_headers).json()
    assigned = next(row for row in scopes_after_review if row["branch_id"] == new.id)
    assert assigned["contract_id"] == contract.id
    assert assigned["contract_start_date"] == contract.start_date.isoformat()
    assert assigned["contract_end_date"] == contract.end_date.isoformat()
    unassigned = client.get(unassigned_queue, headers=admin_headers)
    assert unassigned.status_code == 200, unassigned.text
    assert {row["branch_name"] for row in unassigned.json()} == {denied.name}
    again = client.post(f"{queue}/{first_id}/decision", headers=admin_headers, json=approvals)
    assert again.status_code == 200, again.text
    assert again.json()["applied_coverage_id"] == applied.id
    assert client.get(first_path, headers=manager_headers).json()[0]["status"] == "APPROVED"
    rejected = client.post(f"{queue}/{rejected_id}/decision", headers=admin_headers, json={
        "decision": "REJECTED", "note": "This branch needs a separate contract.",
    })
    assert rejected.status_code == 200, rejected.text
    assert client.get(rejected_path, headers=manager_headers).json()[0]["status"] == "REJECTED"
    assert not database.scalar(select(ContractCoverage.id).where(
        ContractCoverage.branch_id == denied.id, ContractCoverage.contract_id == contract.id,
    ))
    assert len(database.scalars(select(Notification).where(
        Notification.recipient_user_id == manager.id, Notification.notification_type == "DELIVERY_COVERAGE_REVIEW",
    )).all()) == 2
    contract_permission = database.scalars(select(ProfilePermission)
        .join(UserProfile, UserProfile.profile_id == ProfilePermission.profile_id)
        .join(Permission, Permission.id == ProfilePermission.permission_id)
        .where(UserProfile.user_id == manager.id, Permission.code == "contract.view")
    ).one()
    database.delete(contract_permission)
    database.commit()
    restricted = client.get(scopes, headers=manager_headers)
    assert restricted.status_code == 200, restricted.text
    restricted_scope = next(row for row in restricted.json() if row["branch_id"] == new.id)
    assert restricted_scope["contract_start_date"] is None
    assert restricted_scope["contract_end_date"] is None


def test_wizard_contract_options_show_scope_coverage_and_future_overlap(client, admin_headers, database):
    _, _, customer = _scope(client, admin_headers, database)
    today = date.today()
    future = today + timedelta(days=4)
    branch = Branch(client_id=customer["id"], code="PREVIEW", name="Preview branch")
    database.add(branch)
    calendar_id = database.scalar(select(BusinessCalendar.id))
    terms = [
        Contract(
            contract_number=number, name=number, client_id=customer["id"], calendar_id=calendar_id,
            coverage_validation_level="FULL", start_date=start, end_date=today + timedelta(days=30),
        )
        for number, start in (("PREVIEW-CURRENT", today), ("PREVIEW-FUTURE", future), ("PREVIEW-BRANCH", today))
    ]
    database.add_all(terms)
    database.flush()
    database.add(ContractCoverage(contract_id=terms[2].id, branch_id=branch.id))
    database.commit()

    url = "/api/v1/projects/wizard/contract-options"
    response = client.get(url, headers=admin_headers, params={"client_id": customer["id"]})
    assert response.status_code == 200, response.text
    options = {row["number"]: row for row in response.json()}
    assert options["PREVIEW-BRANCH"]["coverage_status"] == "PARTIAL"
    assert options["PREVIEW-CURRENT"]["coverage_status"] == "FULL"
    assert options["PREVIEW-CURRENT"]["assignment_resolution"] == "SELECTED"
    assert options["PREVIEW-CURRENT"]["overlaps"] == {"PREVIEW-FUTURE": future.isoformat()}
    assert options["PREVIEW-FUTURE"]["future"] is True
    assert options["PREVIEW-FUTURE"]["coverage_checked_on"] == future.isoformat()
    assert options["PREVIEW-FUTURE"]["assignment_resolution"] == "SELECTED"

    response = client.get(url, headers=admin_headers, params={"client_id": customer["id"], "branch_id": branch.id})
    assert response.status_code == 200, response.text
    options = {row["number"]: row for row in response.json()}
    assert options["PREVIEW-BRANCH"]["coverage_status"] == "FULL"
    assert options["PREVIEW-BRANCH"]["assignment_resolution"] == "SELECTED"
    assert options["PREVIEW-CURRENT"]["assignment_resolution"] == "BLOCKED"


def test_project_intake_plan_and_assignment_workflow(client, admin_headers, database):
    account, organization, customer = _scope(client, admin_headers, database)
    implementation = Department(code="IMP", name="Implementation", is_active=True)
    database.add(implementation)
    database.commit()
    database.refresh(implementation)
    manager_id = database.scalar(select(User.id).where(User.username == "admin"))
    project_response = client.post(
        "/api/v1/projects",
        headers=admin_headers,
        json={
            "project_number": "PRJ-001",
            "name": "UHIA rollout",
            "account_id": account["id"],
            "organization_id": organization["id"],
            "client_id": customer["id"],
            "owning_department_id": implementation.id,
            "project_manager_user_id": manager_id,
            "planned_start_date": "2026-11-24",
            "planned_end_date": "2027-01-31",
        },
    )
    assert project_response.status_code == 201, project_response.text
    project = project_response.json()
    assert project["status"] == "INTAKE"
    phase = client.post(
        f"/api/v1/projects/{project['id']}/phases",
        headers=admin_headers,
        json={"name": "Discovery", "sequence": 1},
    )
    assert phase.status_code == 201, phase.text
    milestone = client.post(
        f"/api/v1/projects/{project['id']}/milestones",
        headers=admin_headers,
        json={"name": "Scope approved", "phase_id": phase.json()["id"], "is_gate": True},
    )
    assert milestone.status_code == 201, milestone.text
    request = client.post(
        f"/api/v1/projects/{project['id']}/request-implementation",
        headers=admin_headers,
        json={
            "requested_department_id": implementation.id,
            "capability_notes": "PACS implementation",
        },
    )
    assert request.status_code == 201, request.text
    response = client.post(
        f"/api/v1/projects/assignment-requests/{request.json()['id']}/respond",
        headers=admin_headers,
        json={
            "decision": "ACCEPTED",
            "expected_version": request.json()["row_version"],
            "response_notes": "Capacity confirmed",
        },
    )
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "ACCEPTED"
    history = client.get(
        f"/api/v1/projects/{project['id']}/transitions", headers=admin_headers
    )
    assert history.status_code == 200
    assert history.json()[-1]["to_status"] == "READY_FOR_EXECUTION"
    assert history.json()[-1]["source"] == "IMPLEMENTATION_INTAKE"
    duplicate = client.post(
        f"/api/v1/projects/assignment-requests/{request.json()['id']}/respond",
        headers=admin_headers,
        json={
            "decision": "ACCEPTED",
            "expected_version": request.json()["row_version"],
        },
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "ASSIGNMENT_VERSION_CONFLICT"
    plan = client.get(f"/api/v1/projects/{project['id']}/plan", headers=admin_headers).json()
    assert len(plan["phases"]) == len(plan["milestones"]) == len(plan["assignment_requests"]) == 1


def test_wizard_checkpoint_is_versioned_and_private(client, admin_headers, database):
    url = "/api/v1/projects/wizard-draft"
    checkpoint = {"step": 0, "form": {"name": "Unfinished rollout"}}
    assert client.get(url, headers=admin_headers).json() is None
    first = client.put(url, headers=admin_headers, json={"expected_version": 0, "checkpoint": checkpoint})
    assert first.status_code == 200, first.text
    assert client.get(url, headers=admin_headers).json() == {"version": 1, "checkpoint": checkpoint}
    assert client.put(url, headers=admin_headers, json={"expected_version": 0, "checkpoint": {}}).status_code == 409
    department = Department(code="DRAFT_TEST", name="Draft testing", is_active=True)
    database.add(department)
    database.flush()
    _, other_headers = _scoped_user_headers(database, department, "project.create")
    assert client.get(url, headers=other_headers).json() is None
    assert client.delete(f"{url}?expected_version=1", headers=other_headers).status_code == 409
    assert client.delete(f"{url}?expected_version=1", headers=admin_headers).status_code == 204


def test_project_options_static_route_is_not_parsed_as_project_id(client, admin_headers, database):
    account, organization, customer = _scope(client, admin_headers, database)
    response = client.get("/api/v1/projects/options", headers=admin_headers)
    assert response.status_code == 200, response.text
    payload = response.json()
    assert {item["id"] for item in payload["accounts"]} == {account["id"]}
    assert {item["id"] for item in payload["organizations"]} == {organization["id"]}
    assert {item["id"] for item in payload["clients"]} == {customer["id"]}


def test_project_status_requires_governed_transition_and_version(
    client, admin_headers, database
):
    account, organization, customer = _scope(client, admin_headers, database)
    owner = Department(code="PMO", name="Project Management", is_active=True)
    database.add(owner)
    database.commit()
    manager_id = database.scalar(select(User.id).where(User.username == "admin"))
    created = client.post(
        "/api/v1/projects",
        headers=admin_headers,
        json={
            "project_number": "LIFE-001",
            "name": "Lifecycle contract",
            "account_id": account["id"],
            "organization_id": organization["id"],
            "client_id": customer["id"],
            "owning_department_id": owner.id,
            "project_manager_user_id": manager_id,
        },
    ).json()
    arbitrary = client.patch(
        f"/api/v1/projects/{created['id']}",
        headers=admin_headers,
        json={"status": "COMPLETED"},
    )
    assert arbitrary.status_code == 422
    transitioned = client.post(
        f"/api/v1/projects/{created['id']}/transition",
        headers=admin_headers,
        json={
            "target_status": "READY_FOR_EXECUTION",
            "expected_version": created["row_version"],
        },
    )
    assert transitioned.status_code == 200, transitioned.text
    assert transitioned.json()["status"] == "READY_FOR_EXECUTION"
    stale = client.post(
        f"/api/v1/projects/{created['id']}/transition",
        headers=admin_headers,
        json={
            "target_status": "CANCELLED",
            "expected_version": created["row_version"],
            "reason": "No longer required",
        },
    )
    assert stale.status_code == 409
    assert stale.json()["error"]["code"] == "PROJECT_VERSION_CONFLICT"
    recipient, _ = _scoped_user_headers(database, owner, "project.portfolio.view")
    row = database.get(CompanyProject, created["id"])
    row.project_manager_user_id = recipient.id
    database.commit()
    held = client.post(
        f"/api/v1/projects/{created['id']}/hold",
        headers=admin_headers,
        json={
            "expected_version": transitioned.json()["row_version"],
            "reason": "Waiting for approved client access",
        },
    )
    assert held.status_code == 200, held.text
    assert held.json()["status"] == "ON_HOLD"
    notification = database.scalar(
        select(Notification).where(
            Notification.recipient_user_id == recipient.id,
            Notification.notification_type == "PROJECT_LIFECYCLE",
        )
    )
    assert notification and notification.severity == "WARNING"
    resumed = client.post(
        f"/api/v1/projects/{created['id']}/resume",
        headers=admin_headers,
        json={"expected_version": held.json()["row_version"]},
    )
    assert resumed.status_code == 200, resumed.text
    assert resumed.json()["status"] == "READY_FOR_EXECUTION"


def test_project_wizard_saves_draft_and_publishes_governed_plan(client, admin_headers, database, monkeypatch):
    account, organization, customer = _scope(client, admin_headers, database)
    implementation = Department(code="IMP", name="Implementation", is_active=True)
    product = Product(code="PACS", name="PACS", is_active=True)
    database.add_all([implementation, product])
    database.flush()
    module = ProductModule(product_id=product.id, code="RIS", name="RIS", is_active=True)
    manager = database.scalar(select(User).where(User.username == "admin"))
    manager.department_id = implementation.id
    team = SupportTeam(
        code="IMP-TEAM",
        name="Implementation Team",
        department_id=implementation.id,
        leader_user_id=manager.id,
        is_active=True,
    )
    database.add_all([module, team])
    database.flush()
    database.add(SupportTeamMember(team_id=team.id, user_id=manager.id))
    database.commit()

    payload = {
        "project_number": "WIZ-001",
        "name": "Wizard rollout",
        "account_id": account["id"],
        "organization_id": organization["id"],
        "client_id": customer["id"],
        "branch_ids": [],
        "product_ids": [product.id],
        "module_ids": [module.id],
        "owning_department_id": implementation.id,
        "requested_department_id": implementation.id,
        "requested_team_id": team.id,
        "project_manager_user_id": manager.id,
        "intake_owner_user_id": manager.id,
        "planned_start_date": "2026-12-01",
        "planned_end_date": "2026-12-31",
        "capability_notes": "PACS delivery capacity is required.",
        "phases": [
            {
                "name": "Installation",
                "planned_start_at": "2026-12-01T09:00:00+02:00",
                "planned_end_at": "2026-12-05T17:00:00+02:00",
                "product_ids": [product.id],
                "module_ids": [module.id],
                "tasks": [
                    {
                        "task_number": "WIZ-T1",
                        "title": "Configure RIS",
                        "product_id": product.id,
                        "product_module_id": module.id,
                        "owner_user_id": manager.id,
                        "assignee_user_ids": [manager.id],
                        "planned_start_at": "2026-12-01T09:00:00+02:00",
                        "planned_end_at": "2026-12-01T13:00:00+02:00",
                        "estimate_minutes": 240,
                    }
                ],
            }
        ],
        "documents": [
            {
                "title": "Approved scope",
                "document_type": "SCOPE",
                "reference_url": "https://example.test/scope/1",
            }
        ],
    }
    other_account = client.post(
        "/api/v1/accounts", headers=admin_headers, json={"code": "OTHER", "name": "Other account"}
    ).json()
    other_org = client.post(
        "/api/v1/organizations", headers=admin_headers,
        json={"account_id": other_account["id"], "code": "OTHER", "name": "Other organization"},
    ).json()
    other_client = client.post(
        "/api/v1/clients", headers=admin_headers,
        json={"name": "Other customer", "organization_id": other_org["id"],
              "status_id": database.scalar(select(ClientStatus.id))},
    ).json()
    branch = Branch(client_id=customer["id"], code="NEW-BRANCH", name="New branch")
    calendar_id = database.scalar(select(BusinessCalendar.id))
    primary_contract, additional_contract = [
        Contract(
            contract_number=number, client_id=client_id, name=number, status="DRAFT",
            start_date=date.today(), end_date=date.today() + timedelta(days=30),
            calendar_id=calendar_id,
        )
        for number, client_id in (("WIZ-PRIMARY", customer["id"]), ("WIZ-OTHER", other_client["id"]))
    ]
    database.add_all([branch, primary_contract, additional_contract])
    database.commit()
    options = client.get("/api/v1/projects/wizard/contract-options", headers=admin_headers, params={
        "client_id": customer["id"], "branch_id": branch.id,
    })
    assert options.status_code == 200, options.text
    assert [option["id"] for option in options.json()] == [primary_contract.id]
    assignment = {
        "client_id": customer["id"], "branch_id": branch.id, "product_id": product.id,
        "product_module_id": module.id, "contract_id": primary_contract.id,
    }
    wizard_payload = {**payload, "branch_ids": [branch.id], "additional_client_ids": [other_client["id"]]}
    invalid = client.post("/api/v1/projects/wizard", headers=admin_headers, json={
        **wizard_payload, "contract_assignments": [{**assignment, "contract_id": additional_contract.id}],
    })
    assert invalid.status_code == 404, invalid.text
    duplicate = client.post("/api/v1/projects/wizard", headers=admin_headers, json={
        **wizard_payload, "contract_assignments": [assignment, assignment],
    })
    assert duplicate.status_code == 409, duplicate.text
    draft = client.post(
        "/api/v1/projects/wizard", headers=admin_headers,
        json={**wizard_payload, "contract_assignments": [
            assignment, {"client_id": other_client["id"], "contract_id": additional_contract.id},
        ]},
    )
    assert draft.status_code == 201, draft.text
    assert draft.json()["status"] == "DRAFT"
    assert draft.json()["assignment_request_id"] is None
    scope_url = f"/api/v1/projects/{draft.json()['project_id']}/delivery-scopes"
    scopes = client.get(scope_url, headers=admin_headers)
    assert scopes.status_code == 200
    assert {row["client_id"] for row in scopes.json()} == {payload["client_id"], other_client["id"]}
    assert len(scopes.json()) == 3
    assigned = {row["contract_id"]: row for row in scopes.json()}
    assert assigned[primary_contract.id]["branch_id"] == branch.id
    assert assigned[primary_contract.id]["product_module_id"] == module.id
    assert assigned[additional_contract.id]["client_id"] == other_client["id"]

    draft_terms = {
        "contract_number": "WIZ-NEW-COVERAGE",
        "name": "Branch warranty",
        "contract_type_id": database.scalar(select(ContractType.id).where(ContractType.code == "WARRANTY")),
        "calendar_id": calendar_id,
        "start_date": date.today().isoformat(),
        "end_date": (date.today() + timedelta(days=30)).isoformat(),
    }
    draft_assignment = {**assignment, "contract_id": None, "draft": draft_terms}
    mixed_payload = {
        **wizard_payload, "project_number": "WIZ-MIXED", "contract_assignments": [
            draft_assignment,
            {"client_id": other_client["id"], "draft": {**draft_terms, "contract_number": additional_contract.contract_number}},
        ],
    }
    failure = client.post("/api/v1/projects/wizard", headers=admin_headers, json=mixed_payload)
    assert failure.status_code == 409, failure.text
    assert database.scalar(select(CompanyProject.id).where(CompanyProject.project_number == "WIZ-MIXED")) is None
    assert database.scalar(select(Contract.id).where(Contract.contract_number == "WIZ-NEW-COVERAGE")) is None

    mixed_payload["contract_assignments"][1] = {"client_id": other_client["id"], "contract_id": additional_contract.id}
    mixed = client.post("/api/v1/projects/wizard", headers=admin_headers, json=mixed_payload)
    assert mixed.status_code == 201, mixed.text
    new_contract = database.scalar(select(Contract).where(Contract.contract_number == "WIZ-NEW-COVERAGE"))
    assert new_contract.status == "DRAFT"
    coverage = database.scalar(select(ContractCoverage).where(ContractCoverage.contract_id == new_contract.id))
    assert (coverage.branch_id, coverage.product_id, coverage.product_module_id) == (branch.id, product.id, module.id)
    mixed_scopes = client.get(
        f"/api/v1/projects/{mixed.json()['project_id']}/delivery-scopes", headers=admin_headers,
    )
    assert mixed_scopes.status_code == 200, mixed_scopes.text
    assert {new_contract.id, additional_contract.id}.issubset({row["contract_id"] for row in mixed_scopes.json()})

    internal = client.post(
        "/api/v1/projects/wizard", headers=admin_headers,
        json={
            **payload, "project_number": "WIZ-INTERNAL", "kind": "INTERNAL",
            "account_id": None, "organization_id": None, "client_id": None, "branch_ids": [],
        },
    )
    assert internal.status_code == 201, internal.text
    internal_scopes = client.get(
        f"/api/v1/projects/{internal.json()['project_id']}/delivery-scopes", headers=admin_headers
    )
    assert internal_scopes.status_code == 200
    assert [scope["kind"] for scope in internal_scopes.json()] == ["INTERNAL"]

    queue = client.post("/api/v1/projects/wizard", headers=admin_headers, json={
        **payload, "project_number": "WIZ-QUEUE", "publish": True,
        "requested_team_id": None, "intake_owner_user_id": None,
    })
    assert queue.status_code == 201, queue.text
    queue_request = database.get(ProjectAssignmentRequest, queue.json()["assignment_request_id"])
    assert queue_request.requested_department_id == implementation.id
    assert queue_request.requested_team_id is None
    assert database.get(CompanyProject, queue.json()["project_id"]).intake_owner_user_id is None

    monkeypatch.setattr("app.modules.projects.routes.server_today", lambda: date(2030, 12, 31))
    phase_payload = payload["phases"][0]
    base_task = phase_payload["tasks"][0]
    automatic = {
        **payload, "project_number": "",
        "phases": [{**phase_payload, "tasks": [
            {**base_task, "task_number": ""},
            {**base_task, "task_number": ""},
            {**base_task, "task_number": "2030-0001-001"},
        ]}],
    }
    for expected in ("2030-0001", "2030-0002", "2031-0001"):
        if expected.startswith("2031"):
            monkeypatch.setattr("app.modules.projects.routes.server_today", lambda: date(2031, 1, 1))
        response = client.post("/api/v1/projects/wizard", headers=admin_headers, json=automatic)
        assert response.status_code == 201, response.text
        created_project = database.get(CompanyProject, response.json()["project_id"])
        assert created_project.project_number == expected
        task_numbers = list(database.scalars(select(ProjectTask.task_number).where(
            ProjectTask.project_id == created_project.id
        ).order_by(ProjectTask.id)))
        suffixes = ("002", "003") if expected == "2030-0001" else ("001", "002")
        assert task_numbers == [*(f"{expected}-{suffix}" for suffix in suffixes), "2030-0001-001"]

    missing_team_owner = client.post("/api/v1/projects/wizard", headers=admin_headers, json={
        **payload, "project_number": "WIZ-NO-OWNER", "intake_owner_user_id": None,
    })
    assert missing_team_owner.status_code == 409, missing_team_owner.text

    checkpoint_url = "/api/v1/projects/wizard-draft"
    checkpoint = client.put(checkpoint_url, headers=admin_headers, json={
        "expected_version": 0, "checkpoint": {"step": 6},
    })
    assert checkpoint.status_code == 200, checkpoint.text
    published_payload = {
        **payload, "project_number": "WIZ-002", "publish": True,
        "checkpoint_version": checkpoint.json()["version"],
    }
    published = client.post(
        "/api/v1/projects/wizard", headers=admin_headers, json=published_payload
    )
    assert published.status_code == 201, published.text
    assert client.get(checkpoint_url, headers=admin_headers).json() is None
    result = published.json()
    assert result["status"] == "AWAITING_IMPLEMENTATION_ACCEPTANCE"
    assert result["phase_count"] == result["task_count"] == 1
    assert result["assignment_request_id"] is not None
    project = database.get(CompanyProject, result["project_id"])
    assert project.published_at is not None
    assert database.scalar(
        select(ProjectAssignmentRequest).where(ProjectAssignmentRequest.project_id == project.id)
    )
    assert database.scalar(
        select(ProjectProductScope).where(ProjectProductScope.project_id == project.id)
    )
    assert database.scalar(
        select(ProjectModuleScope).where(ProjectModuleScope.project_id == project.id)
    )
    phase = database.scalar(select(ProjectPhase).where(ProjectPhase.project_id == project.id))
    assert database.scalar(
        select(ProjectPhaseModuleScope).where(ProjectPhaseModuleScope.phase_id == phase.id)
    )
    task = database.scalar(select(ProjectTask).where(ProjectTask.project_id == project.id))
    assert task.product_id == product.id and task.product_module_id == module.id
    assert database.scalar(select(ProjectEvidence).where(ProjectEvidence.project_id == project.id))

    original = result["assignment_request_id"]
    original_decision = f"/api/v1/projects/assignment-requests/{original}/respond"
    proposed = client.post(original_decision, headers=admin_headers, json={
        "decision": "PROPOSED", "expected_version": 1, "response_notes": "Move to the next delivery window.",
    })
    assert proposed.status_code == 200, proposed.text
    project_url = f"/api/v1/projects/{result['project_id']}"
    revision = {
        "expected_version": client.get(project_url, headers=admin_headers).json()["row_version"],
        "requested_start_date": "2026-12-01", "requested_end_date": "2026-12-05",
        "notes": "Revised delivery window confirmed.",
    }
    resubmit_url = f"{project_url}/assignment-requests/{original}/resubmit"
    replacement = client.post(resubmit_url, headers=admin_headers, json=revision)
    assert replacement.status_code == 201, replacement.text
    assert replacement.json()["status"] == "PENDING"
    assert client.post(resubmit_url, headers=admin_headers, json=revision).status_code == 409
    assert client.post(original_decision, headers=admin_headers, json={
        "decision": "ACCEPTED", "expected_version": proposed.json()["row_version"],
    }).status_code == 409
    decision = client.post(
        f"/api/v1/projects/assignment-requests/{replacement.json()['id']}/respond",
        headers=admin_headers, json={"decision": "ACCEPTED", "expected_version": 1},
    )
    assert decision.status_code == 200, decision.text
    assert client.get(project_url, headers=admin_headers).json()["status"] == "READY_FOR_EXECUTION"
    baseline = client.get(f"{project_url}/schedule-baseline", headers=admin_headers).json()
    agreement = baseline["items"]["Agreement"]
    assert agreement["request_id"] == replacement.json()["id"]
    assert agreement["start_date"] == "2026-12-01"
    assert agreement["end_date"] == "2026-12-05"
    assert agreement["product_ids"] == [product.id]
    assert agreement["module_ids"] == [module.id]
    assert len(baseline["items"]["Task"]) == 1
    delivery_url = "/api/v1/project-tasks/team-delivery"
    delivery_user, delivery_manager = _scoped_user_headers(
        database, implementation, "project.assignment.respond", "implementation.task.assign",
    )
    delivery = client.get(delivery_url, headers=delivery_manager)
    assert delivery.status_code == 200, delivery.text
    [accepted] = delivery.json()
    assert accepted["project_id"] == result["project_id"]
    assert accepted["end_date"] == "2026-12-05"
    unrelated = Department(code="OTHER_DELIVERY", name="Outside delivery", is_active=True)
    database.add(unrelated)
    database.flush()
    _, outside = _scoped_user_headers(database, unrelated, "project.assignment.respond")
    assert client.get(delivery_url, headers=outside).json() == []
    owner_url = f"/api/v1/project-tasks/{task.id}/owner"
    change_owner = {"expected_owner_user_id": task.owner_user_id, "owner_user_id": delivery_user.id}
    assert client.put(owner_url, headers=delivery_manager, json=change_owner).status_code == 404
    database.add(SupportTeamMember(team_id=team.id, user_id=delivery_user.id))
    database.commit()
    reassigned = client.put(owner_url, headers=delivery_manager, json=change_owner)
    assert reassigned.status_code == 200, reassigned.text
    assert reassigned.json()["owner_user_id"] == delivery_user.id
    assert client.put(owner_url, headers=delivery_manager, json=change_owner).status_code == 409


def test_project_rejects_mixed_customer_hierarchy(client, admin_headers, database):
    first_account, first_org, _ = _scope(client, admin_headers, database)
    second_account = client.post(
        "/api/v1/accounts", headers=admin_headers, json={"code": "MKS", "name": "Millensys KSA"}
    ).json()
    second_org = client.post(
        "/api/v1/organizations",
        headers=admin_headers,
        json={"account_id": second_account["id"], "code": "KSA", "name": "KSA"},
    ).json()
    status_id = database.scalar(select(ClientStatus.id))
    other_client = client.post(
        "/api/v1/clients",
        headers=admin_headers,
        json={"name": "Other", "status_id": status_id, "organization_id": second_org["id"]},
    ).json()
    owner = Department(code="PMO", name="Project Management", is_active=True)
    database.add(owner)
    database.commit()
    database.refresh(owner)
    department_id = owner.id
    manager_id = database.scalar(select(User.id).where(User.username == "admin"))
    response = client.post(
        "/api/v1/projects",
        headers=admin_headers,
        json={
            "project_number": "BAD-1",
            "name": "Invalid",
            "account_id": first_account["id"],
            "organization_id": first_org["id"],
            "client_id": other_client["id"],
            "owning_department_id": department_id,
            "project_manager_user_id": manager_id,
        },
    )
    assert response.status_code == 409


def test_assigned_project_manager_can_create_a_department_owned_client(
    client, admin_headers, database
):
    _, organization, _ = _scope(client, admin_headers, database)
    department = Department(code="PM_CLIENT", name="Project Management", is_active=True)
    other = Department(code="OTHER_CLIENT", name="Other department", is_active=True)
    database.add_all([department, other])
    database.commit()
    _, headers = _scoped_user_headers(
        database, department, "project.manage.assigned", "project.create", "client.view"
    )
    payload = {
        "name": "Project customer",
        "status_id": database.scalar(select(ClientStatus.id)),
        "organization_id": organization["id"],
    }
    assert client.post("/api/v1/clients", headers=headers, json={
        **payload, "owner_department_id": other.id,
    }).status_code == 403
    assert client.post("/api/v1/clients", headers=headers, json={
        **payload, "shared_department_ids": [other.id],
    }).status_code == 403
    created = client.post("/api/v1/clients", headers=headers, json=payload)
    assert created.status_code == 201, created.text
    assert created.json()["owner_department_id"] == department.id
    branch_path = f"/api/v1/clients/{created.json()['id']}/branches"
    branch = client.post(branch_path, headers=headers, json={"name": "Main branch"})
    assert branch.status_code == 201, branch.text
    assert [item["id"] for item in client.get(branch_path, headers=headers).json()] == [
        branch.json()["id"]
    ]
    other_client = client.post("/api/v1/clients", headers=admin_headers, json={
        **payload, "name": "Other customer", "owner_department_id": other.id,
    })
    assert other_client.status_code == 201, other_client.text
    assert client.post(
        f"/api/v1/clients/{other_client.json()['id']}/branches",
        headers=headers,
        json={"name": "Main branch"},
    ).status_code == 403
    assert client.patch(
        f"/api/v1/clients/{created.json()['id']}", headers=headers, json={"name": "Renamed"}
    ).status_code == 403


def test_project_detail_and_summary_use_the_same_department_scope(
    client, admin_headers, database, monkeypatch
):
    account, organization, customer = _scope(client, admin_headers, database)
    implementation = Department(code="IMP", name="Implementation", is_active=True)
    unrelated = Department(code="OTH", name="Other Delivery", is_active=True)
    database.add_all([implementation, unrelated])
    database.commit()
    admin_id = database.scalar(select(User.id).where(User.username == "admin"))

    def create(number: str, department_id: int) -> dict:
        response = client.post(
            "/api/v1/projects",
            headers=admin_headers,
            json={
                "project_number": number,
                "name": number,
                "account_id": account["id"],
                "organization_id": organization["id"],
                "client_id": customer["id"],
                "owning_department_id": department_id,
                "project_manager_user_id": admin_id,
            },
        )
        assert response.status_code == 201
        return response.json()

    visible = create("SCOPE-VISIBLE", implementation.id)
    hidden = create("SCOPE-HIDDEN", unrelated.id)
    product = Product(code="TIMELINE-PRODUCT", name="Timeline product", is_active=True)
    database.add(product)
    database.flush()
    database.add_all([
        ProjectProductScope(project_id=visible["id"], product_id=product.id),
        ProjectProductScope(project_id=hidden["id"], product_id=product.id),
    ])
    database.commit()
    scoped_user, scoped_headers = _scoped_user_headers(
        database, implementation, "project.portfolio.view", "project.manage.assigned",
        "project.assignment.request",
    )

    portfolio = client.get("/api/v1/projects", headers=scoped_headers)
    assert [item["id"] for item in portfolio.json()] == [visible["id"]]
    timeline = client.get("/api/v1/projects/portfolio-products", headers=scoped_headers)
    assert timeline.status_code == 200, timeline.text
    assert timeline.json() == [
        {"project_id": visible["id"], "product_id": product.id, "name": product.name},
    ]
    summary = client.get("/api/v1/projects/portfolio-summary", headers=scoped_headers)
    assert summary.status_code == 200
    assert summary.json()["total"] == 1
    assert client.get(
        f"/api/v1/projects/{visible['id']}", headers=scoped_headers
    ).status_code == 200
    assert client.get(
        f"/api/v1/projects/{hidden['id']}", headers=scoped_headers
    ).status_code == 404
    assert client.get(
        f"/api/v1/projects/{hidden['id']}/plan", headers=scoped_headers
    ).status_code == 404
    visible_url = f"/api/v1/projects/{visible['id']}"
    changed = client.patch(visible_url, headers=admin_headers, json={
        "name": "Edited project", "planned_end_date": "2027-01-31",
        "expected_version": visible["row_version"],
    })
    assert changed.status_code == 200, changed.text
    assert changed.json()["name"] == "Edited project"
    assert changed.json()["row_version"] == visible["row_version"] + 1
    stale = client.patch(visible_url, headers=admin_headers, json={
        "name": "Stale edit", "expected_version": visible["row_version"],
    })
    assert stale.status_code == 409, stale.text
    invalid = client.patch(visible_url, headers=admin_headers, json={"planned_start_date": "2027-02-01"})
    assert invalid.status_code == 409, invalid.text
    request_body = {"requested_department_id": implementation.id}
    assert client.post(
        f"{visible_url}/request-implementation", headers=scoped_headers, json=request_body,
    ).status_code == 404
    assert client.patch(
        visible_url, headers=scoped_headers, json={"name": "Unauthorized edit"}
    ).status_code == 404
    managed_project = database.get(CompanyProject, visible["id"])
    managed_project.project_manager_user_id = scoped_user.id
    database.commit()
    edited = client.patch(visible_url, headers=scoped_headers, json={"name": "Managed Project"})
    assert edited.status_code == 200, edited.text
    assert edited.json()["name"] == "Managed Project"
    assert client.post(
        f"{visible_url}/request-implementation", headers=scoped_headers, json=request_body,
    ).status_code == 201

    managed_project.status = "DRAFT"
    database.commit()
    milestone = client.post(
        f"{visible_url}/milestones", headers=scoped_headers, json={"name": "Delivery gate"}
    )
    assert milestone.status_code == 201, milestone.text
    schedule_url = f"{visible_url}/milestones/{milestone.json()['id']}/schedule"
    version = client.get(visible_url, headers=scoped_headers).json()["row_version"]
    saved = client.patch(
        schedule_url, headers=scoped_headers,
        json={"expected_version": version, "due_date": "2026-12-01"},
    )
    assert saved.status_code == 200, saved.text
    assert saved.json()["due_date"] == "2026-12-01"
    baseline_url = f"{visible_url}/schedule-baseline"
    assert client.post(baseline_url, headers=scoped_headers).status_code == 201
    baseline = client.get(baseline_url, headers=scoped_headers)
    assert baseline.status_code == 200
    assert baseline.json()["items"]["Milestone"][str(milestone.json()["id"])]["end"] == "2026-12-01"
    assert "Task" not in baseline.json()["items"]
    stale = client.patch(
        schedule_url, headers=scoped_headers,
        json={"expected_version": version, "due_date": None},
    )
    assert stale.status_code == 409
    rescheduled = client.patch(
        schedule_url, headers=scoped_headers,
        json={"expected_version": version + 1, "due_date": "2026-12-02"},
    )
    assert rescheduled.status_code == 200, rescheduled.text
    assert client.get(baseline_url, headers=scoped_headers).json() == baseline.json()
    database.expire_all()
    managed_project.status = "READY_FOR_EXECUTION"
    database.commit()
    published_version = client.get(visible_url, headers=scoped_headers).json()["row_version"]
    revisions_url = f"{visible_url}/milestone-revisions"
    proposal = client.post(
        f"{visible_url}/milestones/{milestone.json()['id']}/revisions",
        headers=scoped_headers,
        json={"expected_version": published_version, "due_date": "2026-12-03", "reason": "Delivery window changed"},
    )
    assert proposal.status_code == 201, proposal.text
    [revision] = client.get(revisions_url, headers=scoped_headers).json()
    assert revision["status"] == "PENDING"
    pending_url = "/api/v1/projects/my-work/pending-schedule-decisions"
    assert client.get(pending_url, headers=scoped_headers).json() == {str(visible["id"]): 1}
    assert client.get(pending_url, headers=admin_headers).json() == {}
    decision_url = f"{revisions_url}/{revision['id']}/decision"
    approval = {"expected_version": published_version, "decision": "APPROVED"}
    assert client.post(decision_url, headers=scoped_headers, json=approval).status_code == 403
    approved = client.post(decision_url, headers=admin_headers, json=approval)
    assert approved.status_code == 200, approved.text
    monkeypatch.setattr("app.modules.projects.routes.server_today", lambda: date(2026, 12, 4))
    exceptions = client.get("/api/v1/projects/my-work/delivery-exceptions", headers=scoped_headers)
    assert exceptions.status_code == 200, exceptions.text
    assert exceptions.json() == [{
        "kind": "milestone", "id": milestone.json()["id"], "project_id": visible["id"],
        "title": "Delivery gate", "due_date": "2026-12-03", "owner_user_id": scoped_user.id,
    }]
    assert client.get(pending_url, headers=scoped_headers).json() == {}
    stale_approval = client.post(decision_url, headers=admin_headers, json=approval)
    assert stale_approval.status_code == 409
    assert stale_approval.json()["error"]["code"] == "PROJECT_VERSION_CONFLICT"
    duplicate = client.post(
        decision_url, headers=admin_headers,
        json={"expected_version": published_version + 1, "decision": "APPROVED"},
    )
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "REVISION_ALREADY_DECIDED"
    assert client.get(revisions_url, headers=scoped_headers).json()[0]["status"] == "APPROVED"
    assert client.get(f"{visible_url}/plan", headers=scoped_headers).json()["milestones"][0]["due_date"] == "2026-12-03"
    assert client.get(baseline_url, headers=scoped_headers).json() == baseline.json()
    register = f"{visible_url}/register"
    added = client.post(register, headers=scoped_headers, json={
        "kind": "CHANGE", "title": "Delivery window", "impact": "Moves verification",
        "due_date": "2026-12-03",
    })
    assert added.status_code == 201, added.text
    [entry] = client.get(register, headers=scoped_headers).json()
    assert entry["owner_user_id"] == scoped_user.id
    assert client.get(f"/api/v1/projects/{hidden['id']}/register", headers=scoped_headers).status_code == 404
    register_decision = f"{register}/{entry['id']}/decision"
    body = {
        "expected_version": published_version + 1, "status": "APPROVED",
        "reason": "Customer confirmed the new window", "revision_id": revision["id"],
    }
    assert client.post(register_decision, headers=scoped_headers, json=body).status_code == 403
    assert client.post(register_decision, headers=admin_headers, json=body).status_code == 200
    assert client.post(register_decision, headers=admin_headers, json=body).status_code == 409
    [entry] = client.get(register, headers=scoped_headers).json()
    assert entry["status"] == "APPROVED" and entry["revision_id"] == revision["id"]


def test_assignment_response_is_hidden_from_other_departments(
    client, admin_headers, database
):
    account, organization, customer = _scope(client, admin_headers, database)
    implementation = Department(code="IMP", name="Implementation", is_active=True)
    unrelated = Department(code="OTH", name="Other Delivery", is_active=True)
    database.add_all([implementation, unrelated])
    database.commit()
    admin_id = database.scalar(select(User.id).where(User.username == "admin"))
    project = client.post(
        "/api/v1/projects",
        headers=admin_headers,
        json={
            "project_number": "RESP-SCOPE",
            "name": "Response scope",
            "account_id": account["id"],
            "organization_id": organization["id"],
            "client_id": customer["id"],
            "owning_department_id": unrelated.id,
            "project_manager_user_id": admin_id,
        },
    ).json()
    request = client.post(
        f"/api/v1/projects/{project['id']}/request-implementation",
        headers=admin_headers,
        json={"requested_department_id": implementation.id},
    ).json()
    _, unrelated_headers = _scoped_user_headers(
        database,
        unrelated,
        "project.portfolio.view",
        "project.assignment.respond",
    )
    _, implementation_headers = _scoped_user_headers(
        database,
        implementation,
        "project.portfolio.view",
        "project.assignment.respond",
    )
    implementation_inbox = client.get(
        "/api/v1/projects/assignment-requests/inbox", headers=implementation_headers
    )
    assert implementation_inbox.status_code == 200
    assert [item["id"] for item in implementation_inbox.json()] == [request["id"]]
    unrelated_inbox = client.get(
        "/api/v1/projects/assignment-requests/inbox", headers=unrelated_headers
    )
    assert unrelated_inbox.status_code == 200
    assert unrelated_inbox.json() == []
    denied = client.post(
        f"/api/v1/projects/assignment-requests/{request['id']}/respond",
        headers=unrelated_headers,
        json={"decision": "ACCEPTED", "expected_version": request["row_version"]},
    )
    assert denied.status_code == 404
    database.refresh(database.get(ProjectAssignmentRequest, request["id"]))
    assert database.get(ProjectAssignmentRequest, request["id"]).status == "PENDING"
