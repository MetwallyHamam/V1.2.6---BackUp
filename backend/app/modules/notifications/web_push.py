import json
import os
from base64 import b64decode
from datetime import timedelta
from hashlib import sha256
from urllib.parse import urlsplit

import requests
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import current_user
from app.core.clock import server_now
from app.core.exceptions import AuthorizationError
from app.db.session import get_db
from app.modules.clients.models import SupportTeam, SupportTeamMember
from app.modules.configuration.models import SiteSetting
from app.modules.iam.models import User
from app.modules.notifications.models import EventOutbox
from app.modules.tickets.models import Ticket

EVENT = "NEW_TICKET_WEB_PUSH"
PREFIX = "web_push_device:"
PUSH_HOSTS = {
    "fcm.googleapis.com", "updates.push.services.mozilla.com",
    "web.push.apple.com", "notify.windows.com",
}


def public_key() -> str | None:
    if os.getenv("WEB_PUSH_PRIVATE_KEY") and os.getenv("WEB_PUSH_CONTACT"):
        return os.getenv("WEB_PUSH_PUBLIC_KEY")
    return None


def allowed_endpoint(endpoint: str) -> bool:
    if "\\" in endpoint or any(ord(char) <= 32 for char in endpoint):
        return False
    try:
        url = urlsplit(endpoint)
        host = url.hostname or ""
        return (
            url.scheme == "https" and url.port in {None, 443}
            and not url.username and not url.password and not url.fragment
            and bool(url.path)
            and (host in PUSH_HOSTS or host.endswith((".push.apple.com", ".notify.windows.com")))
        )
    except ValueError:
        return False


class Device(BaseModel):
    endpoint: str = Field(max_length=2048)


class Subscription(Device):
    keys: dict[str, str] = Field(max_length=2)


def valid_keys(keys: dict[str, str]) -> bool:
    def decode(value: str) -> bytes:
        return b64decode(value + "=" * (-len(value) % 4), altchars=b"-_", validate=True)

    try:
        auth, point = keys.get("auth", ""), keys.get("p256dh", "")
        if len(auth) > 24 or len(point) > 88 or len(decode(auth)) != 16:
            return False
        decoded_point = decode(point)
        if len(decoded_point) != 65:
            return False
        ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), decoded_point)
        return True
    except ValueError:
        return False


def device_key(endpoint: str) -> str:
    return PREFIX + sha256(endpoint.encode()).hexdigest()


def register_device(
    subscription: Subscription,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
) -> dict[str, bool]:
    if not public_key() or user.user_type != "EMPLOYEE":
        raise HTTPException(403, "Ticket push notifications are unavailable.")
    if not allowed_endpoint(subscription.endpoint) or not valid_keys(subscription.keys):
        raise HTTPException(422, "Invalid push subscription.")
    key = device_key(subscription.endpoint)
    row = db.get(SiteSetting, key) or SiteSetting(key=key)
    row.value = json.dumps({"user_id": user.id, "device": subscription.model_dump()})
    db.add(row)
    db.commit()
    return {"enabled": True}


def remove_device(
    subscription: Device,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
) -> dict[str, bool]:
    row = db.get(SiteSetting, device_key(subscription.endpoint))
    if row and json.loads(row.value)["user_id"] == user.id:
        db.delete(row)
        db.commit()
    return {"enabled": False}


def queue_ticket_push(db: Session, ticket: Ticket) -> None:
    if public_key():
        db.add(EventOutbox(
            event_type=EVENT, aggregate_type="Ticket", aggregate_id=str(ticket.id),
            payload_json="{}",
        ))


class PushSession(requests.Session):
    def post(self, url, *args, **kwargs):
        if not allowed_endpoint(url):
            raise requests.RequestException("Unrecognized push provider.")
        kwargs["allow_redirects"] = False
        return super().post(url, *args, **kwargs)


def process_ticket_push(db: Session) -> None:
    if not public_key():
        return
    from pywebpush import WebPushException, webpush

    from app.modules.tickets.service import ensure_ticket_access

    now = server_now()
    queued = list(db.scalars(select(EventOutbox).where(
        EventOutbox.event_type == EVENT,
        EventOutbox.status.in_(["PENDING", "RETRY"]),
        or_(EventOutbox.next_attempt_at.is_(None), EventOutbox.next_attempt_at <= now),
    ).order_by(EventOutbox.id).limit(10)))
    if not queued:
        return
    devices = {
        row.key: (row, json.loads(row.value))
        for row in db.scalars(select(SiteSetting).where(SiteSetting.key.startswith(PREFIX, autoescape=True)))
    }
    for event in queued:
        ticket = db.get(Ticket, int(event.aggregate_id))
        recipients = recipient_ids(db, ticket) if ticket else set()
        remaining = json.loads(event.payload_json).get("remaining", list(devices))
        retry = []
        for key in remaining:
            if not ticket or key not in devices:
                continue
            row, saved = devices[key]
            user = db.get(User, saved["user_id"])
            if not user or user.id not in recipients or not user.is_active or user.user_type != "EMPLOYEE":
                continue
            try:
                ensure_ticket_access(db, user, ticket)
            except AuthorizationError:
                continue
            try:
                with PushSession() as session:
                    response = webpush(
                        subscription_info=saved["device"],
                        data=json.dumps({"id": ticket.id, "number": ticket.ticket_number}),
                        vapid_private_key=os.environ["WEB_PUSH_PRIVATE_KEY"],
                        vapid_claims={"sub": os.environ["WEB_PUSH_CONTACT"]},
                        ttl=300, timeout=5, requests_session=session,
                    )
                if not 200 <= response.status_code < 300:
                    retry.append(key)
            except WebPushException as exc:
                if exc.response is not None and exc.response.status_code in {404, 410}:
                    db.delete(row)
                    del devices[key]
                else:
                    retry.append(key)
            except (requests.RequestException, ValueError):
                retry.append(key)
        event.attempt_count += 1
        event.payload_json = json.dumps({"remaining": retry})
        event.status = ("RETRY" if event.attempt_count < 3 else "DEAD") if retry else "SENT"
        event.next_attempt_at = now + timedelta(minutes=2) if event.status == "RETRY" else None
        db.commit()


def recipient_ids(db: Session, ticket: Ticket) -> set[int]:
    if ticket.assigned_user_id is not None:
        return {ticket.assigned_user_id}
    if ticket.routed_team_id or ticket.assigned_team:
        identity = (
            SupportTeam.id == ticket.routed_team_id if ticket.routed_team_id
            else SupportTeam.name == ticket.assigned_team
        )
        team = db.scalar(select(SupportTeam).where(identity, SupportTeam.is_active.in_([True])))
        if team:
            users = set(db.scalars(select(SupportTeamMember.user_id).where(SupportTeamMember.team_id == team.id)))
            if team.leader_user_id is not None:
                users.add(team.leader_user_id)
            return users
    if ticket.routed_department_id:
        return set(db.scalars(select(User.id).where(User.department_id == ticket.routed_department_id)))
    return set()
