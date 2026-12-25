from hashlib import sha256
from threading import Lock
from time import monotonic

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.tickets.models import Ticket

_lock = Lock()
_cached_revision: str | None = None
_expires_at = 0.0


def read_grid_revision(db: Session) -> str:
    rows = db.execute(
        select(Ticket.id, Ticket.updated_at, Ticket.version)
        .order_by(Ticket.updated_at.desc(), Ticket.id.desc())
        .limit(32)
    )
    # A short tail also catches nearly simultaneous writes that commit out of timestamp order.
    tail = tuple(tuple(row) for row in rows)
    return sha256(repr(tail).encode()).hexdigest()


def cached_grid_revision(db: Session) -> str:
    global _cached_revision, _expires_at
    # Share the indexed read across active viewers in this worker.
    with _lock:
        if _cached_revision is None or monotonic() >= _expires_at:
            _cached_revision = read_grid_revision(db)
            _expires_at = monotonic() + 5
        return _cached_revision
