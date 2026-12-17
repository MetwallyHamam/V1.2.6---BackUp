from datetime import datetime
from typing import Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_serializer, model_validator

from app.core.clock import as_server_time
from app.core.personal_card import CardColor, CardPriority


class NoteWrite(BaseModel):
    title: str = Field(default="", max_length=120)
    body: str = Field(default="", max_length=8000)
    color: CardColor = "neutral"
    priority: CardPriority = "normal"
    related_type: Literal["TICKET", "CLIENT"] | None = None
    related_id: int | None = Field(default=None, gt=0, le=9_007_199_254_740_991)

    @model_validator(mode="after")
    def validate_content(self) -> Self:
        if not self.title.strip() and not self.body.strip():
            raise ValueError("Enter a title or some note text.")
        if (self.related_type is None) != (self.related_id is None):
            raise ValueError("Specify both a link type and record ID.")
        return self


class NoteCreate(NoteWrite):
    request_key: UUID | None = None


class NoteEdit(NoteWrite):
    version: int = Field(ge=1)


class NoteState(BaseModel):
    version: int = Field(ge=1)
    action: Literal["pin", "unpin", "archive", "restore"]


class NoteRead(NoteWrite):
    model_config = ConfigDict(from_attributes=True)

    id: int
    pinned: bool
    archived_at: datetime | None
    updated_at: datetime
    version: int

    @field_serializer("archived_at", "updated_at")
    def serialize_server_datetime(self, value: datetime | None) -> str | None:
        return as_server_time(value).isoformat() if value else None
