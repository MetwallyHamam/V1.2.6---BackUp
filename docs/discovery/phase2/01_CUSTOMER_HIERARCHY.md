# Customer hierarchy and creation

Account groups organizations commercially. Organization groups clients administratively. Client is the service-facing customer record and can represent a hospital or diagnostic center. Branch is the physical site. A contract can name a primary client and cover other clients through the contract-client and coverage-client associations. Commercial ownership and service coverage must be read from the specific contract.

```mermaid
erDiagram
  accounts ||--o{ organizations : account_id
  organizations o|--o{ clients : organization_id
  clients ||--o{ branches : client_id
  clients ||--o{ client_installations : client_id
  branches o|--o{ client_installations : branch_id
  products ||--o{ product_modules : product_id
  products ||--o{ client_installations : product_id
  environments o|--o{ client_installations : environment_id
  client_installations ||--o{ installation_components : installation_id
  clients ||--o{ contact_client_links : client_id
  contacts ||--o{ contact_client_links : contact_id
  clients ||--o{ tickets : client_id
  clients ||--o{ company_projects : client_id
  clients ||--o{ uat_cycles : client_id
  clients ||--o{ deployment_plans : client_id
  clients ||--o{ project_handovers : client_id
  company_projects ||--o| project_support_handovers : project_id
  contracts ||--o{ contract_client_links : contract_id
  clients ||--o{ contract_client_links : client_id
  contracts ||--o{ contract_coverages : contract_id
```

A branch can carry several products through separate installation rows. The same catalog product can occur at many branches. An installation row belongs to one client. A shared environment reference alone does not establish that two installations share physical infrastructure, and it does not grant client access. Confirm actual infrastructure sharing with the business. Departments participate through organization, client, and branch assignments as well as project staffing. Identity comes from IAM users and departments. Tickets and UAT anchor to client, implementation tasks inherit customer context through project, and the two handover workflows have different anchors as shown above.

Start at Clients for customer records and Client Profile/Edit for operational details. The project wizard also offers scoped quick-create actions for organization, client, and branch; these make immediate API writes independently of project publication. Contract Workspace and catalog administration have separate jobs and permission checks. Entitlement decisions draw on coverage and approval records rather than a duplicate customer master. A fictional North Alder Health account can contain North Alder Hospitals organization, North Alder Medical Center client, and East, West, and Central branches. Each branch may have its own MiClinic, PACS and Patient Portal installation rows referring to the three shared catalog entries.

Sources: backend/app/modules/clients/{models,schemas,routes}.py, contracts/{models,schemas,routes}.py, entitlements/{models,decision_service,routes}.py; frontend/src/pages/{ClientsPage,EditClientPage,ClientProfilePage,ContractWorkspacePage}.tsx.

The schema excerpts below distinguish database model declarations from selected request schemas; database nullability and API-required fields can differ.

### Selected create and update request fields

```python
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class OrmModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ClientCreate(BaseModel):
    code: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_-]+$", min_length=2, max_length=50)
    name: str = Field(min_length=2, max_length=200)
    status_id: int
    owner_department_id: int | None = None
    shared_department_ids: list[int] = Field(default_factory=list)
    organization_id: int | None = None
    parent_client_id: int | None = None
    timezone: str = Field(default="Africa/Cairo", max_length=100)
    country: str | None = Field(default=None, max_length=100)
    zone: str | None = Field(default=None, max_length=100)
    country_id: int | None = None
    city_id: int | None = None
    primary_location_id: int | None = None
    phone_number: str | None = Field(default=None, max_length=50)
    email: EmailStr | None = None
    address: str | None = Field(default=None, max_length=1000)
    notes: str | None = Field(default=None, max_length=4000)
    is_active: bool = True


class ClientUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    status_id: int | None = None
    owner_department_id: int | None = None
    shared_department_ids: list[int] | None = None
    organization_id: int | None = None
    parent_client_id: int | None = None
    timezone: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    zone: str | None = Field(default=None, max_length=100)
    country_id: int | None = None
    city_id: int | None = None
    primary_location_id: int | None = None
    phone_number: str | None = Field(default=None, max_length=50)
    email: EmailStr | None = None
    address: str | None = Field(default=None, max_length=1000)
    notes: str | None = Field(default=None, max_length=4000)
    support_started_at: date | None = None
    is_active: bool | None = None


class BranchCreate(BaseModel):
    code: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_-]+$", min_length=2, max_length=50)
    name: str = Field(min_length=2, max_length=200)
    timezone: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    zone: str | None = Field(default=None, max_length=100)
    location_id: int | None = None
    phone_number: str | None = Field(default=None, max_length=50)
    email: EmailStr | None = None
    address: str | None = Field(default=None, max_length=1000)
    support_hours: str | None = Field(default=None, max_length=500)
    escalation_contact_id: int | None = None
    is_active: bool = True


class BranchRead(OrmModel):
    id: int
    client_id: int
    code: str
    name: str
    timezone: str | None
    country: str | None
    zone: str | None
    location_id: int | None
    phone_number: str | None
    email: str | None
    address: str | None
    support_hours: str | None
    escalation_contact_id: int | None
    is_active: bool


class BranchUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    timezone: str | None = Field(default=None, max_length=100)
    country: str | None = Field(default=None, max_length=100)
    zone: str | None = Field(default=None, max_length=100)
    location_id: int | None = None
    phone_number: str | None = Field(default=None, max_length=50)
    email: EmailStr | None = None
    address: str | None = Field(default=None, max_length=1000)
    support_hours: str | None = Field(default=None, max_length=500)
    escalation_contact_id: int | None = None
    is_active: bool | None = None
class InstallationCreate(BaseModel):
    client_id: int
    branch_id: int | None = None
    product_id: int
    product_module_id: int | None = None
    environment_id: int
    installation_name: str = Field(min_length=2, max_length=200)
    version: str | None = Field(default=None, max_length=100)
    server_name: str | None = Field(default=None, max_length=255)
    database_name: str | None = Field(default=None, max_length=255)
    support_owner: str | None = Field(default=None, max_length=200)
    is_active: bool = True
    components: list[InstallationComponentCreate] | None = None


class InstallationRead(OrmModel):
    id: int
    client_id: int
    branch_id: int | None
    product_id: int
    product_module_id: int | None
    environment_id: int
    installation_name: str
    version: str | None
    server_name: str | None
    database_name: str | None
    support_owner: str | None
    is_active: bool
    components: list[InstallationComponentRead] = Field(default_factory=list)


class InstallationUpdate(BaseModel):
    client_id: int | None = None
    branch_id: int | None = None
    product_id: int | None = None
    product_module_id: int | None = None
    environment_id: int | None = None
    installation_name: str | None = Field(default=None, min_length=2, max_length=200)
    version: str | None = Field(default=None, max_length=100)
    server_name: str | None = Field(default=None, max_length=255)
    database_name: str | None = Field(default=None, max_length=255)
    support_owner: str | None = Field(default=None, max_length=200)
    is_active: bool | None = None
    components: list[InstallationComponentCreate] | None = None

from datetime import date, datetime, time

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.modules.clients.schemas import ClientCreate


class ContractCreate(BaseModel):
    contract_number: str = Field(min_length=2, max_length=80)
    # Legacy callers may still supply a single client; new callers use linked_client_ids.
    client_id: int | None = None
    contract_type_id: int | None = None
    name: str = Field(min_length=2, max_length=200)
    status: str = Field(default="ACTIVE", pattern="^(DRAFT|ACTIVE|SUSPENDED|EXPIRED|TERMINATED)$")
    start_date: date
    end_date: date
    acceptance_date: date | None = None
    renewal_notice_date: date | None = None
    timezone: str = "Africa/Cairo"
    calendar_id: int
    support_summary: str | None = Field(default=None, max_length=4000)
    exclusions: str | None = Field(default=None, max_length=10000)
    included_request_limit: int | None = Field(default=None, ge=1)
    escalation_contact_id: int | None = None
    linked_client_ids: list[int] = Field(default_factory=list)
    is_shared_default: bool = False
    applies_to_all_clients: bool = False
    is_active: bool = True
    has_sla: bool | None = None
    ticket_catalog_visibility: str = Field(default="CONTRACT_ONLY", pattern="^(CONTRACT_ONLY|ALL_WITH_COVERAGE_STATUS)$")
    require_product_on_ticket: bool = True
    require_module_on_ticket: bool = False
    require_service_on_ticket: bool = False
    coverage_validation_level: str = Field(
        default="PRODUCT", pattern="^(CONTRACT|PRODUCT|PRODUCT_MODULE|FULL)$"
    )
    expiry_grace_days: int = Field(default=0, ge=0, le=3650)
    approval_group_id: int | None = None

    @model_validator(mode="after")
    def dates_are_valid(self) -> "ContractCreate":
        if self.end_date <= self.start_date:
            raise ValueError("Contract end date must be after start date.")
        return self
```

Verification basis: static source inspection. Signed-in behavior and live data remain unverified.

