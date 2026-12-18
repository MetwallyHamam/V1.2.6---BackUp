"""Requests to explicitly configured third-party HTTPS endpoints."""

import http.client
import ipaddress
import json
import socket
import ssl
import time
from typing import Any, Literal
from urllib.parse import urlencode, urlsplit

from pydantic import Field, TypeAdapter, ValidationError, model_validator

from app.core.config import Settings
from app.core.exceptions import AppError
from app.modules.integrations.sync_schemas import StrictModel

MAX_RESPONSE = 1_000_000


class PullTarget(StrictModel):
    url: str = Field(max_length=1500)
    method: Literal["GET", "POST", "PATCH", "PUT"] = "GET"
    headers: dict[str, str] = Field(default_factory=dict, max_length=20)
    allow_private: bool = False

    @model_validator(mode="after")
    def validate_url(self):
        parts = urlsplit(self.url)
        if (parts.scheme != "https" or not parts.hostname or parts.username or parts.password or
                parts.query or parts.fragment or "\\" in self.url):
            raise ValueError("Use an explicit HTTPS URL without user credentials, query or fragment")
        if any(key.lower() in {"host", "connection", "content-length", "transfer-encoding",
                               "proxy-authorization", "cookie"} for key in self.headers):
            raise ValueError("Unsupported outbound header")
        return self


class OutboundRequest(StrictModel):
    target: str = Field(min_length=1, max_length=80)
    query: dict[str, str] = Field(default_factory=dict, max_length=30)
    body: dict[str, object] | None = None


def targets(settings: Settings) -> dict[str, PullTarget]:
    try:
        return TypeAdapter(dict[str, PullTarget]).validate_json(settings.integration_pull_targets_json)
    except ValidationError as exc:
        raise AppError("SYNC_TARGET_CONFIG_INVALID", "The server integration target configuration is invalid.", 503) from exc


def _approved_address(host: str, port: int, allow_private: bool) -> str:
    addresses = {
        str(info[4][0]) for info in socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    }
    private_ranges = tuple(map(ipaddress.ip_network, ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "fc00::/7")))
    for raw in addresses:
        address = ipaddress.ip_address(raw)
        if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped:
            address = address.ipv4_mapped
        private_allowed = allow_private and any(address in network for network in private_ranges if network.version == address.version)
        if not address.is_global and not private_allowed:
            raise AppError("SYNC_TARGET_ADDRESS_DENIED", "The integration target resolves to an unapproved address.", 400)
        if address.is_multicast or address.is_loopback or address.is_link_local:
            raise AppError("SYNC_TARGET_ADDRESS_DENIED", "The integration target address is not permitted.", 400)
    if not addresses:
        raise AppError("SYNC_TARGET_UNAVAILABLE", "The integration target could not be resolved.", 502)
    return sorted(addresses)[0]


class PinnedHTTPSConnection(http.client.HTTPSConnection):
    def __init__(self, hostname: str, port: int, address: str):
        super().__init__(hostname, port, timeout=10, context=ssl.create_default_context())
        self.address = address

    def connect(self) -> None:
        raw = socket.create_connection((self.address, self.port), self.timeout)
        try:
            self.sock = self._context.wrap_socket(raw, server_hostname=self.host)
        except BaseException:
            raw.close()
            raise


def execute(settings: Settings, request: OutboundRequest, *, pull: bool = False) -> Any:
    target = targets(settings).get(request.target)
    if target is None:
        raise AppError("SYNC_TARGET_NOT_CONFIGURED", "Choose a server-approved integration target.", 422)
    if pull and target.method != "GET":
        raise AppError("SYNC_PULL_REQUIRES_GET", "Pull synchronization requires a read-only GET target.", 422)
    if target.method == "GET" and request.body is not None:
        raise AppError("SYNC_GET_BODY", "A GET request cannot include a JSON body.", 422)
    parsed = urlsplit(target.url)
    host = parsed.hostname
    if host is None:
        raise AppError("SYNC_TARGET_INVALID", "The integration target has no hostname.", 422)
    try:
        port = parsed.port or 443
        address = _approved_address(host, port, target.allow_private)
    except (OSError, ValueError) as exc:
        raise AppError("SYNC_TARGET_UNAVAILABLE", "The integration target could not be resolved.", 502) from exc
    payload = json.dumps(request.body).encode() if request.body is not None else None
    if payload and len(payload) > MAX_RESPONSE:
        raise AppError("SYNC_REQUEST_TOO_LARGE", "The outbound request is too large.", 413)
    headers = {"Accept": "application/json", **target.headers}
    if payload is not None:
        headers["Content-Type"] = "application/json"
    path = parsed.path or "/"
    if request.query:
        path += "?" + urlencode(request.query)
    connection = PinnedHTTPSConnection(host, port, address)
    deadline = time.monotonic() + 15
    try:
        connection.request(target.method, path, body=payload, headers=headers)
        response = connection.getresponse()
        if not 200 <= response.status < 300:
            raise AppError("SYNC_TARGET_HTTP_ERROR", f"The integration target returned HTTP {response.status}.", 502)
        received = bytearray()
        while True:
            if time.monotonic() > deadline:
                raise AppError("SYNC_TARGET_TIMEOUT", "The integration target took too long.", 504)
            chunk = response.read1(min(65536, MAX_RESPONSE + 1 - len(received)))
            if not chunk:
                break
            received.extend(chunk)
            if len(received) > MAX_RESPONSE:
                raise AppError("SYNC_RESPONSE_TOO_LARGE", "The integration response is too large.", 502)
        if not received:
            return None
        return json.loads(received)
    except (OSError, http.client.HTTPException, ValueError) as exc:
        raise AppError("SYNC_TARGET_FAILED", "The integration request failed or returned invalid JSON.", 502) from exc
    finally:
        connection.close()
