from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class ProjectDeliveryScopeCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    client_id: int = Field(gt=0)
    branch_id: int | None = Field(default=None, gt=0)
    product_id: int | None = Field(default=None, gt=0)
    product_module_id: int | None = Field(default=None, gt=0)
    environment_id: int | None = Field(default=None, gt=0)
    installation_id: int | None = Field(default=None, gt=0)


class ProjectDeliveryScopeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    kind: str
    client_id: int | None
    branch_id: int | None
    product_id: int | None
    product_module_id: int | None
    environment_id: int | None
    installation_id: int | None
    contract_id: int | None = None
    contract_number: str | None = None
    contract_status: str | None = None
    contract_start_date: date | None = None
    contract_end_date: date | None = None
    client_name: str | None = None
    branch_name: str | None = None
    product_name: str | None = None
    product_module_name: str | None = None
    environment_name: str | None = None
    installation_name: str | None = None


class UnassignedDeliveryScopeRead(BaseModel):
    id: int
    project_id: int
    project_name: str
    client_name: str
    branch_name: str | None
    product_name: str | None
    module_name: str | None
    environment_name: str | None


class ProjectDeliveryContractWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")

    contract_id: int | None = Field(gt=0)
    expected_contract_id: int | None = Field(gt=0)


class DeliveryCoverageRequestWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    contract_id: int = Field(gt=0)
    effective_from: date
    reason: str = Field(min_length=5, max_length=1000)


class DeliveryCoverageDecision(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    decision: Literal["APPROVED", "REJECTED"]
    note: str = Field(min_length=5, max_length=1000)


class DeliveryCoverageRequestRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    scope_id: int
    contract_id: int
    requested_by_user_id: int
    requested_effective_from: date
    reason: str
    status: str
    created_at: datetime
    reviewed_at: datetime | None
    review_note: str | None
    applied_effective_from: date | None
    applied_coverage_id: int | None
    contract_number: str | None = None
    project_id: int | None = None
    project_name: str | None = None
    client_name: str | None = None
    branch_name: str | None = None
    product_name: str | None = None
    module_name: str | None = None
    environment_name: str | None = None


class ProjectDeliveryContractDraftTerms(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    contract_number: str = Field(min_length=2, max_length=80)
    name: str = Field(min_length=2, max_length=200)
    contract_type_id: int = Field(gt=0)
    calendar_id: int = Field(gt=0)
    start_date: date
    end_date: date
    sla_policy_id: int | None = Field(default=None, gt=0)
    renewal_owner_user_id: int | None = Field(default=None, gt=0)

    @model_validator(mode="after")
    def validate_dates(self) -> "ProjectDeliveryContractDraftTerms":
        if self.end_date <= self.start_date:
            raise ValueError("Contract end date must be after start date.")
        return self


class ProjectDeliveryContractDraft(ProjectDeliveryContractDraftTerms):
    expected_contract_id: int | None = Field(gt=0)


class ProjectCreate(BaseModel):
    project_number: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    description: str | None = None
    kind: Literal["CUSTOMER", "INTERNAL"] = "CUSTOMER"
    account_id: int | None = None
    organization_id: int | None = None
    client_id: int | None = None
    branch_ids: list[int] = []
    owning_department_id: int
    project_manager_user_id: int
    priority: str = "NORMAL"
    planned_start_date: date | None = None
    planned_end_date: date | None = None

    @model_validator(mode="after")
    def dates_are_ordered(self) -> "ProjectCreate":
        customer_ids = (self.account_id, self.organization_id, self.client_id)
        if self.kind == "CUSTOMER" and any(value is None for value in customer_ids):
            raise ValueError("Customer projects require an account, organization, and client.")
        if self.kind == "INTERNAL" and (
            any(value is not None for value in customer_ids) or self.branch_ids
        ):
            raise ValueError("Internal projects cannot include customer references.")
        if (
            self.planned_start_date
            and self.planned_end_date
            and self.planned_end_date < self.planned_start_date
        ):
            raise ValueError("Planned end date cannot precede planned start date.")
        return self


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int | None = Field(default=None, ge=1)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    priority: str | None = None
    health: str | None = None
    progress_percent: int | None = Field(default=None, ge=0, le=100)
    planned_start_date: date | None = None
    planned_end_date: date | None = None


class ProjectRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_number: str
    name: str
    description: str | None
    kind: Literal["CUSTOMER", "INTERNAL"]
    account_id: int | None
    organization_id: int | None
    client_id: int | None
    primary_branch_id: int | None
    owning_department_id: int
    project_manager_user_id: int
    status: str
    priority: str
    health: str
    progress_percent: int
    row_version: int
    planned_start_date: date | None
    planned_end_date: date | None
    actual_start_date: date | None
    actual_end_date: date | None
    created_at: datetime
    updated_at: datetime
    branch_ids: list[int] = []


class PhaseWrite(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    sequence: int = Field(ge=1)
    planned_start_date: date | None = None
    planned_end_date: date | None = None


class MilestoneWrite(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    phase_id: int | None = None
    due_date: date | None = None
    is_gate: bool = False


class MilestoneScheduleWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int = Field(ge=1)
    due_date: date | None


class TaskScheduleWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int = Field(ge=1)
    planned_start_date: date
    planned_end_date: date

    @model_validator(mode="after")
    def validate_order(self) -> "TaskScheduleWrite":
        if self.planned_end_date < self.planned_start_date:
            raise ValueError("Planned finish must be on or after the planned start.")
        return self


class MilestoneRevisionWrite(MilestoneScheduleWrite):
    reason: str = Field(min_length=1, max_length=500)


class TaskRevisionWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    reason: str = Field(min_length=1, max_length=500)
    schedule: TaskScheduleWrite | None = None
    dependencies: "TaskDependenciesWrite | None" = None

    @model_validator(mode="after")
    def validate_change(self) -> "TaskRevisionWrite":
        if (self.schedule is None) == (self.dependencies is None):
            raise ValueError("Propose either task dates or task predecessors.")
        return self


class MilestoneRevisionDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    decision: Literal["APPROVED", "REJECTED"]
    expected_version: int = Field(ge=1)


class ProjectRegisterWrite(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    kind: Literal["RISK", "CHANGE"]
    title: str = Field(min_length=1, max_length=200)
    impact: str = Field(min_length=1, max_length=2000)
    due_date: date


class ProjectRegisterDecision(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    status: Literal["MITIGATED", "APPROVED", "REJECTED"]
    expected_version: int = Field(ge=1)
    reason: str = Field(min_length=1, max_length=500)
    revision_id: int | None = Field(default=None, ge=1)


class TaskDependenciesWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int = Field(ge=1)
    predecessor_ids: list[int] = Field(max_length=200)


class AssignmentResubmitWrite(BaseModel):
    expected_version: int = Field(ge=1)
    requested_start_date: date
    requested_end_date: date
    notes: str = Field(min_length=1, max_length=500)


class AssignmentRequestWrite(BaseModel):
    requested_department_id: int
    requested_team_id: int | None = None
    requested_start_date: date | None = None
    requested_end_date: date | None = None
    capability_notes: str | None = Field(default=None, max_length=4000)


class AssignmentResponseWrite(BaseModel):
    decision: str
    expected_version: int = Field(ge=1)
    requested_team_id: int | None = None
    response_notes: str | None = Field(default=None, max_length=4000)


class ProjectTransitionWrite(BaseModel):
    target_status: str = Field(min_length=1, max_length=50)
    expected_version: int = Field(ge=1)
    reason: str | None = Field(default=None, max_length=4000)


class ProjectHoldWrite(BaseModel):
    expected_version: int = Field(ge=1)
    reason: str = Field(min_length=3, max_length=4000)


class ProjectResumeWrite(BaseModel):
    expected_version: int = Field(ge=1)


class ProjectWizardTaskWrite(BaseModel):
    task_number: str = Field(default="", max_length=50)
    title: str = Field(min_length=1, max_length=250)
    description: str | None = Field(default=None, max_length=4000)
    product_id: int
    product_module_id: int | None = None
    owner_user_id: int
    assignee_user_ids: list[int] = Field(default_factory=list, max_length=50)
    planned_start_at: datetime
    planned_end_at: datetime
    estimate_minutes: int = Field(default=0, ge=0)
    priority: str = Field(default="NORMAL", max_length=20)
    predecessor_numbers: list[str] = Field(default_factory=list, max_length=100)

    @model_validator(mode="after")
    def ordered_schedule(self) -> "ProjectWizardTaskWrite":
        if self.planned_end_at <= self.planned_start_at:
            raise ValueError("Task end must be after task start.")
        return self


class ProjectWizardPhaseWrite(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    planned_start_at: datetime
    planned_end_at: datetime
    product_ids: list[int] = Field(min_length=1, max_length=100)
    module_ids: list[int] = Field(default_factory=list, max_length=500)
    tasks: list[ProjectWizardTaskWrite] = Field(min_length=1, max_length=500)

    @model_validator(mode="after")
    def phase_schedule(self) -> "ProjectWizardPhaseWrite":
        if self.planned_end_at <= self.planned_start_at:
            raise ValueError("Phase end must be after phase start.")
        for task in self.tasks:
            if (
                task.planned_start_at < self.planned_start_at
                or task.planned_end_at > self.planned_end_at
            ):
                raise ValueError("Every task must be scheduled within its phase.")
        return self


class ProjectWizardDocumentWrite(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    document_type: str = Field(min_length=2, max_length=50)
    reference_url: str | None = Field(default=None, max_length=1000)
    notes: str | None = Field(default=None, max_length=4000)
    visibility: str = Field(default="PROJECT_PRIVATE", max_length=30)


class ProjectCoverageCheck(BaseModel):
    client_id: int = Field(gt=0)
    product_ids: list[int] = Field(max_length=100)
    module_ids: list[int] = Field(max_length=500)


class ProjectWizardCheckpointWrite(BaseModel):
    model_config = ConfigDict(extra="forbid")
    expected_version: int = Field(ge=0)
    checkpoint: dict[str, object]


class ProjectWizardContractAssignment(BaseModel):
    model_config = ConfigDict(extra="forbid")

    client_id: int = Field(gt=0)
    branch_id: int | None = Field(default=None, gt=0)
    product_id: int | None = Field(default=None, gt=0)
    product_module_id: int | None = Field(default=None, gt=0)
    contract_id: int | None = Field(default=None, gt=0)
    draft: ProjectDeliveryContractDraftTerms | None = None

    @model_validator(mode="after")
    def validate_assignment(self) -> "ProjectWizardContractAssignment":
        if (self.contract_id is None) == (self.draft is None):
            raise ValueError("Select an existing contract or provide draft terms.")
        return self


class ProjectWizardCreate(BaseModel):
    contract_assignments: list[ProjectWizardContractAssignment] = Field(default_factory=list, max_length=100)
    additional_client_ids: list[int] = Field(default_factory=list, max_length=50)
    checkpoint_version: int | None = Field(default=None, ge=1)
    source_template_version_id: int | None = Field(default=None, gt=0)
    project_number: str = Field(default="", max_length=50)
    name: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    kind: Literal["CUSTOMER", "INTERNAL"] = "CUSTOMER"
    account_id: int | None = None
    organization_id: int | None = None
    client_id: int | None = None
    branch_ids: list[int] = Field(default_factory=list, max_length=500)
    product_ids: list[int] = Field(min_length=1, max_length=100)
    module_ids: list[int] = Field(default_factory=list, max_length=500)
    owning_department_id: int
    requested_department_id: int
    requested_team_id: int | None = None
    project_manager_user_id: int
    intake_owner_user_id: int | None = None
    planned_start_date: date
    planned_end_date: date
    priority: str = Field(default="NORMAL", max_length=20)
    capability_notes: str | None = Field(default=None, max_length=4000)
    phases: list[ProjectWizardPhaseWrite] = Field(min_length=1, max_length=100)
    documents: list[ProjectWizardDocumentWrite] = Field(default_factory=list, max_length=100)
    publish: bool = False

    @model_validator(mode="after")
    def validate_wizard(self) -> "ProjectWizardCreate":
        customer_ids = (self.account_id, self.organization_id, self.client_id)
        if self.kind == "CUSTOMER" and any(value is None for value in customer_ids):
            raise ValueError("Customer projects require an account, organization, and client.")
        if self.kind == "INTERNAL" and (
            any(value is not None for value in customer_ids) or self.branch_ids
            or self.additional_client_ids or self.contract_assignments
        ):
            raise ValueError("Internal projects cannot include customer references.")
        if self.planned_end_date < self.planned_start_date:
            raise ValueError("Project end cannot precede project start.")
        product_ids = set(self.product_ids)
        module_ids = set(self.module_ids)
        tasks = {}
        all_tasks = []
        for phase in self.phases:
            if not set(phase.product_ids).issubset(product_ids) or not set(
                phase.module_ids
            ).issubset(module_ids):
                raise ValueError("Phase product and module scope must belong to the project scope.")
            for task in phase.tasks:
                number = task.task_number.strip().upper()
                if number:
                    if number in tasks:
                        raise ValueError("Manual task numbers must be unique.")
                    tasks[number] = task
                all_tasks.append(task)
                if task.product_id not in phase.product_ids:
                    raise ValueError("Task product must belong to its phase.")
                if (
                    task.product_module_id is not None
                    and task.product_module_id not in phase.module_ids
                ):
                    raise ValueError("Task module must belong to its phase.")
        for task in all_tasks:
            number = task.task_number.strip().upper() or task.title
            for predecessor in task.predecessor_numbers:
                previous = tasks.get(predecessor.strip().upper())
                if previous is None:
                    raise ValueError(f"Task {number} has an unknown predecessor.")
                if previous.planned_end_at > task.planned_start_at:
                    raise ValueError(f"Task {number} starts before its predecessor ends.")
        return self


class ProjectWizardResult(BaseModel):
    project_id: int
    status: str
    phase_count: int
    task_count: int
    assignment_request_id: int | None = None
