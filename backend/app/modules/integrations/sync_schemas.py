"""Contracts for scoped client and ticket synchronization."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

Operation = Literal["client.create", "client.update", "ticket.create", "ticket.update"]
OPERATIONS: tuple[Operation, ...] = ("client.create", "client.update", "ticket.create", "ticket.update")

ExternalId = Annotated[str, Field(min_length=1, max_length=150)]
Severity = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ClientFields(StrictModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    status_code: str | None = Field(default=None, min_length=1, max_length=50)
    is_active: bool | None = None
    phone_number: str | None = Field(default=None, max_length=50)
    email: EmailStr | None = None
    address: str | None = Field(default=None, max_length=1000)
    country: str | None = Field(default=None, max_length=100)
    zone: str | None = Field(default=None, max_length=100)
    timezone: str | None = Field(default=None, max_length=100)
    notes: str | None = Field(default=None, max_length=4000)

    @model_validator(mode="after")
    def check_required_values(self):
        for key in ("name", "status_code", "is_active", "timezone"):
            if key in self.model_fields_set and getattr(self, key) is None:
                raise ValueError(f"{key} cannot be null")
        return self


class ClientCreateFields(ClientFields):
    name: str = Field(min_length=2, max_length=200)
    status_code: str = Field(default="ACTIVE", min_length=1, max_length=50)
    code: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_-]+$", min_length=2, max_length=50)


class TicketCreateFields(StrictModel):
    client_id: int | None = Field(default=None, ge=1)
    client_external_id: ExternalId | None = None
    ticket_type_code: str = Field(default="INCIDENT", min_length=1, max_length=30)
    subject: str = Field(min_length=5, max_length=300)
    description: str = Field(min_length=10, max_length=20000)
    impact: Severity = "MEDIUM"
    urgency: Severity = "MEDIUM"
    priority: Literal["P1", "P2", "P3", "P4"] | None = None
    product_id: int | None = Field(default=None, ge=1)
    service_id: int | None = Field(default=None, ge=1)
    requester_contact_id: int | None = Field(default=None, ge=1)
    request_entitlement_approval: bool = False
    entitlement_approval_justification: str | None = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def check_client(self):
        if (self.client_id is None) == (self.client_external_id is None):
            raise ValueError("Specify either client_id or client_external_id")
        return self


class TicketUpdateFields(StrictModel):
    version: int = Field(ge=1)
    reason: str = Field(min_length=5, max_length=500)
    subject: str | None = Field(default=None, min_length=5, max_length=300)
    description: str | None = Field(default=None, min_length=10, max_length=10000)
    priority: Literal["P1", "P2", "P3", "P4"] | None = None
    impact: Severity | None = None
    urgency: Severity | None = None
    status_code: str | None = Field(default=None, min_length=1, max_length=50)
    resolution_summary: str | None = Field(default=None, min_length=5, max_length=10000)
    root_cause_summary: str | None = Field(default=None, min_length=5, max_length=10000)
    sla_reevaluation_reason: str | None = Field(default=None, min_length=5, max_length=500)

    @model_validator(mode="after")
    def check_update(self):
        for key in ("subject", "description", "priority", "impact", "urgency", "status_code"):
            if key in self.model_fields_set and getattr(self, key) is None:
                raise ValueError(f"{key} cannot be null")
        changed = self.model_fields_set.intersection({"subject", "description", "priority", "impact", "urgency", "status_code"})
        if not changed:
            raise ValueError("Specify at least one ticket change")
        return self


class Event(StrictModel):
    event_id: ExternalId
    external_id: ExternalId


class ClientCreateEvent(Event):
    data: ClientCreateFields


class ClientUpdateEvent(Event):
    data: ClientFields


class TicketCreateEvent(Event):
    data: TicketCreateFields


class TicketUpdateEvent(Event):
    data: TicketUpdateFields


EVENT_MODELS = {
    "client.create": ClientCreateEvent,
    "client.update": ClientUpdateEvent,
    "ticket.create": TicketCreateEvent,
    "ticket.update": TicketUpdateEvent,
}


class ConnectorWrite(StrictModel):
    name: str = Field(min_length=2, max_length=150)
    actor_user_id: int | None = Field(default=None, ge=1)
    client_id: int | None = Field(default=None, ge=1)
    operations: list[Operation] = Field(min_length=1, max_length=4)
    mappings: dict[Operation, dict[str, str]] = Field(default_factory=dict)

    @model_validator(mode="after")
    def check_configuration(self):
        if len(set(self.operations)) != len(self.operations):
            raise ValueError("Operations must be unique")
        if self.client_id and "client.create" in self.operations:
            raise ValueError("A single-client connector cannot create new clients")
        for operation, mapping in self.mappings.items():
            model = EVENT_MODELS[operation]
            data_model = model.model_fields["data"].annotation
            allowed = {"event_id", "external_id"} | {f"data.{key}" for key in data_model.model_fields}
            if operation not in self.operations or not set(mapping).issubset(allowed):
                raise ValueError("Mapping must use fields from an enabled operation")
            for path in mapping.values():
                if len(path) > 200 or any(not segment or segment in {"__proto__", "prototype", "constructor"} for segment in path.split(".")):
                    raise ValueError("Invalid JSON field path")
        return self


class ConnectorRead(ConnectorWrite):
    id: int
    key_prefix: str
    is_active: bool
    last_used_at: str | None = None


class ConnectorCreated(ConnectorRead):
    api_key: str


class LinkWrite(StrictModel):
    entity: Literal["client", "ticket"]
    external_id: ExternalId
    record_id: int = Field(ge=1)


class SyncResult(StrictModel):
    external_id: str
    entity: Literal["client", "ticket"]
    record_id: int
    record_number: str
    status_code: str
    version: int | None = None
    duplicate: bool = False
    data: dict[str, object] | None = None


class PullRequest(StrictModel):
    target: str = Field(min_length=1, max_length=80)
    operation: Operation
    items_path: str = Field(default="", max_length=200)
    query: dict[str, str] = Field(default_factory=dict, max_length=30)
    body: dict[str, object] | None = None
    apply: bool = False
    upsert_clients: bool = False
