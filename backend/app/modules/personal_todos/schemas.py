from datetime import datetime
from typing import Annotated, Literal, Self

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    field_serializer,
    model_validator,
)

from app.core.clock import as_server_time
from app.core.personal_card import CardColor, CardPriority


class TodoWrite(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    due_at: datetime | None = None
    reminder_at: datetime | None = None
    email_reminder: bool = False
    color: CardColor = "neutral"
    priority: CardPriority = "normal"
    related_type: Literal["TICKET", "CLIENT"] | None = None
    related_id: int | None = Field(default=None, gt=0, le=9_007_199_254_740_991)

    @model_validator(mode="after")
    def validate_options(self) -> Self:
        if (self.related_type is None) != (self.related_id is None):
            raise ValueError("Specify both a link type and record ID.")
        if self.email_reminder and self.reminder_at is None:
            raise ValueError("Choose a reminder time for email delivery.")
        return self


class TodoEdit(TodoWrite):
    version: int = Field(ge=1)


class TodoRead(TodoWrite):
    model_config = ConfigDict(from_attributes=True)

    id: int
    completed_at: datetime | None
    reminder_queued_at: datetime | None
    version: int

    @field_serializer("due_at", "reminder_at", "completed_at", "reminder_queued_at")
    def serialize_server_datetime(self, value: datetime | None) -> str | None:
        return as_server_time(value).isoformat() if value else None


class TodoAction(BaseModel):
    version: int = Field(ge=1)


class TodoSnooze(TodoAction):
    minutes: Literal[15, 60, 1440]
