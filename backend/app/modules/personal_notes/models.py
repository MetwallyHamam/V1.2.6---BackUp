from datetime import datetime
from uuid import uuid4

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Unicode,
    UnicodeText,
    UniqueConstraint,
)
from sqlalchemy.dialects.mssql import NVARCHAR
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, utc_now

IdType = BigInteger().with_variant(Integer, "sqlite")


class PersonalNote(Base):
    __tablename__ = "personal_notes"
    __table_args__ = (
        Index("ix_personal_notes_owner_view", "owner_id", "archived_at", "pinned", "updated_at", "id"),
        UniqueConstraint("owner_id", "request_key", name="uq_personal_notes_owner_request"),
    )

    id: Mapped[int] = mapped_column(IdType, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(IdType, ForeignKey("users.id", ondelete="CASCADE"))
    request_key: Mapped[str] = mapped_column(String(36), default=lambda: str(uuid4()))
    title: Mapped[str] = mapped_column(Unicode(120), default="")
    body: Mapped[str] = mapped_column(UnicodeText().with_variant(NVARCHAR(), "mssql"), default="")
    color: Mapped[str] = mapped_column(String(12), default="neutral", server_default="neutral")
    priority: Mapped[str] = mapped_column(String(12), default="normal", server_default="normal")
    related_type: Mapped[str | None] = mapped_column(String(10))
    related_id: Mapped[int | None] = mapped_column(IdType)
    pinned: Mapped[bool] = mapped_column(Boolean, default=False)
    archived_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)
    version: Mapped[int] = mapped_column(Integer, default=1)

    __mapper_args__ = {"version_id_col": version}
