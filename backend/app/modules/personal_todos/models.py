from datetime import datetime
from uuid import uuid4

from sqlalchemy import BigInteger, Boolean, DateTime, ForeignKey, Index, Integer, String, Unicode
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, utc_now

IdType = BigInteger().with_variant(Integer, "sqlite")


class PersonalTodo(Base):
    __tablename__ = "personal_todos"
    __table_args__ = (
        Index("ix_personal_todos_owner_completion", "owner_id", "completed_at", "id"),
        Index("ix_personal_todos_reminder", "reminder_queued_at", "completed_at", "reminder_at"),
    )

    id: Mapped[int] = mapped_column(IdType, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(IdType, ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str] = mapped_column(Unicode(200))
    due_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reminder_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    email_reminder: Mapped[bool] = mapped_column(Boolean, default=False)
    color: Mapped[str] = mapped_column(String(12), default="neutral", server_default="neutral")
    priority: Mapped[str] = mapped_column(String(12), default="normal", server_default="normal")
    related_type: Mapped[str | None] = mapped_column(String(10))
    related_id: Mapped[int | None] = mapped_column(IdType)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    reminder_key: Mapped[str] = mapped_column(String(32), default=lambda: uuid4().hex)
    reminder_queued_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    version: Mapped[int] = mapped_column(Integer, default=1)

    __mapper_args__ = {"version_id_col": version}
