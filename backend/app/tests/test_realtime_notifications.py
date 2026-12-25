import asyncio
from unittest.mock import AsyncMock, Mock

from fastapi.testclient import TestClient

from app.modules.notifications import routes
from app.modules.notifications.realtime import RealtimeTicketStore


def test_authenticated_realtime_notification_snapshot(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    response = client.post(
        "/api/v1/notifications/realtime-ticket",
        headers=admin_headers,
    )
    assert response.status_code == 200
    assert response.json()["expires_in"] == 30

    ticket = response.json()["ticket"]
    with client.websocket_connect(
        f"/api/v1/notifications/ws?ticket={ticket}"
    ) as websocket:
        message = websocket.receive_json()
        assert message["type"] == "notifications.changed"
        assert message["unread_count"] >= 0
        assert message["latest_id"] >= 0
    summary = client.get("/api/v1/notifications/summary", headers=admin_headers)
    assert summary.status_code == 200
    assert summary.json() == {
        "unread_count": message["unread_count"],
        "latest_id": message["latest_id"],
    }


def test_realtime_ticket_is_signed_and_valid_across_store_instances() -> None:
    ticket = RealtimeTicketStore().issue(42)

    assert RealtimeTicketStore().consume(ticket) == 42
    assert RealtimeTicketStore().consume(f"{ticket}invalid") is None


def test_ticket_grid_subscription_shares_notification_socket(client, admin_headers, monkeypatch) -> None:
    grid = Mock(return_value="revision-one")
    monkeypatch.setattr(routes, "employee_grid_revision", grid)
    response = client.post("/api/v1/notifications/realtime-ticket", headers=admin_headers)
    with client.websocket_connect(f"/api/v1/notifications/ws?ticket={response.json()['ticket']}") as socket:
        assert socket.receive_json()["type"] == "notifications.changed"
        grid.assert_not_called()
        socket.send_text("tickets.subscribe")
        assert socket.receive_json() == {"type": "tickets.changed", "revision": "revision-one"}
        socket.send_text("tickets.unsubscribe")
    grid.assert_called_once()


def test_notification_preferences_are_persisted_per_user(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    initial = client.get(
        "/api/v1/notification-preferences/me", headers=admin_headers
    )
    assert initial.status_code == 200
    assert initial.json()["sound_enabled"] is True
    updated = client.put(
        "/api/v1/notification-preferences/me",
        headers=admin_headers,
        json={"sound_enabled": False, "desktop_enabled": False},
    )
    assert updated.status_code == 200
    assert updated.json()["sound_enabled"] is False
    assert client.get(
        "/api/v1/notification-preferences/me", headers=admin_headers
    ).json()["sound_enabled"] is False

def test_idle_notification_socket_stops_when_client_disconnects(monkeypatch) -> None:
    snapshot = Mock(return_value={"unread_count": 0, "latest_id": 0})
    monkeypatch.setattr(routes, "notification_snapshot", snapshot)
    socket = AsyncMock()
    socket.receive.return_value = {"type": "websocket.disconnect"}

    async def connect() -> None:
        await asyncio.wait_for(routes.notification_socket(socket, realtime_ticket), timeout=1)

    realtime_ticket = routes.realtime_tickets.issue(42)
    asyncio.run(connect())
    snapshot.assert_called_once_with(42)
    socket.receive.assert_awaited_once()
