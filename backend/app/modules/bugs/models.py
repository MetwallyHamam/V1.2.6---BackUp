from datetime import datetime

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
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, utc_now

Id = BigInteger().with_variant(Integer, "sqlite")


class Bug(Base):
    __tablename__ = "bugs"
    __table_args__ = (Index("ix_bugs_client_status", "client_id", "status"),)

    id: Mapped[int] = mapped_column(Id, primary_key=True, autoincrement=True)
    client_id: Mapped[int | None] = mapped_column(ForeignKey("clients.id"))
    branch_id: Mapped[int | None] = mapped_column(ForeignKey("branches.id"))
    product_id: Mapped[int | None] = mapped_column(ForeignKey("products.id"))
    product_module_id: Mapped[int | None] = mapped_column(ForeignKey("product_modules.id"))
    change_request_id: Mapped[int | None] = mapped_column(
        ForeignKey("tickets.id", ondelete="SET NULL")
    )
    reporter_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    assignee_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    title: Mapped[str] = mapped_column(Unicode(250))
    observed: Mapped[str] = mapped_column(UnicodeText)
    expected: Mapped[str] = mapped_column(UnicodeText)
    status: Mapped[str] = mapped_column(String(24), default="REPORTED")
    priority: Mapped[str] = mapped_column(String(2), default="P3")
    blocks_release: Mapped[bool] = mapped_column(Boolean, default=False)
    public_summary: Mapped[str | None] = mapped_column(Unicode(500))
    version: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now
    )


class BugTicket(Base):
    __tablename__ = "bug_tickets"

    ticket_id: Mapped[int] = mapped_column(
        ForeignKey("tickets.id", ondelete="CASCADE"), primary_key=True, autoincrement=False
    )
    bug_id: Mapped[int] = mapped_column(ForeignKey("bugs.id"), index=True)


class BugEvent(Base):
    __tablename__ = "bug_events"

    id: Mapped[int] = mapped_column(Id, primary_key=True, autoincrement=True)
    bug_id: Mapped[int] = mapped_column(ForeignKey("bugs.id"), index=True)
    actor_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    status: Mapped[str] = mapped_column(String(24))
    note: Mapped[str | None] = mapped_column(UnicodeText)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class PortalBugReport(Base):
    __tablename__ = "portal_bug_reports"
    __table_args__ = (Index("ix_portal_bug_reports_status", "status", "ticket_id"),)

    ticket_id: Mapped[int] = mapped_column(
        ForeignKey("tickets.id", ondelete="CASCADE"), primary_key=True, autoincrement=False
    )
    expected: Mapped[str] = mapped_column(UnicodeText)
    status: Mapped[str] = mapped_column(String(24), default="PENDING")
    review_note: Mapped[str | None] = mapped_column(UnicodeText)
    reviewer_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
