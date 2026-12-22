from unittest.mock import AsyncMock

from fastapi.testclient import TestClient
from pytest import MonkeyPatch

from app.modules.clients.models import Client
from app.modules.local_ai.routes import _client_candidates, _fallback_title, _match_client


def client(client_id: int, code: str, name: str) -> Client:
    return Client(id=client_id, status_id=1, code=code, name=name, is_active=True)


def test_client_detection_shortlist_and_catalog_mapping() -> None:
    alfa = client(1, "ALFA", "Alfa Scan Center")
    beta = client(2, "BETA", "Beta Hospital")

    candidates = _client_candidates(
        "Alfa Scan reports that PACS images are not reaching the workstation.",
        [beta, alfa],
        None,
    )

    assert candidates[0] is alfa
    assert _match_client("ALFA — Alfa Scan Center", candidates) is alfa
    assert _match_client("Beta Hospital", candidates) is beta
    assert _match_client("Invented Hospital", candidates) is None


def test_ticket_title_fallback_is_short_and_preserves_medical_terms() -> None:
    title = _fallback_title(
        "DICOM modality worklist is unavailable on CT. Additional diagnostic details follow."
    )

    assert title == "DICOM modality worklist is unavailable on CT"
    assert len(_fallback_title("x" * 500)) == 160


def test_arabic_client_name_is_shortlisted_and_mapped() -> None:
    techno = client(1, "TECHNO-MATROUH", "تكنو مطروح")
    other = client(2, "CAIRO", "مستشفى القاهرة")

    candidates = _client_candidates(
        "تكنو مطروح صور العادية ما بتوصلش من اللوكال للرئيسى",
        [other, techno],
        None,
    )

    assert candidates[0] is techno
    assert _match_client("TECHNO-MATROUH — تكنو مطروح", candidates) is techno
    assert _match_client("تكنو مطروح", candidates) is techno


def test_ticket_ai_integration_controls_gateway_calls(
    client: TestClient, admin_headers: dict[str, str], monkeypatch: MonkeyPatch
) -> None:
    from app.modules.local_ai import routes

    gateway = AsyncMock(return_value={"title": "Draft title"})
    monkeypatch.setattr(routes, "_post", gateway)
    status_path = "/api/v1/tickets/ai/status"
    setting_path = "/api/v1/system/configuration/local-ai/integration"
    intake_path = "/api/v1/tickets/ai/intake"
    intake = {"description": "PACS images are not loading for the client."}

    assert client.put(setting_path, headers=admin_headers, json={"enabled": False}).json() == {"enabled": False}
    assert client.get(status_path, headers=admin_headers).json() == {"enabled": False}
    for path, body in ((intake_path, intake), ("/api/v1/tickets/ai/123/resolution", {})):
        response = client.post(path, headers=admin_headers, json=body)
        assert response.status_code == 409, response.text
        assert response.json()["error"]["code"] == "LOCAL_AI_DISABLED"
    gateway.assert_not_awaited()

    assert client.put(setting_path, headers=admin_headers, json={"enabled": True}).json() == {"enabled": True}
    assert client.get(status_path, headers=admin_headers).json() == {"enabled": True}
    response = client.post(intake_path, headers=admin_headers, json=intake)
    assert response.status_code == 200, response.text
    assert response.json()["title"] == "Draft title"
    gateway.assert_awaited_once()
