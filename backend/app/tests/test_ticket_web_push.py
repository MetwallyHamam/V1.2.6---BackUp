from base64 import urlsafe_b64encode

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec

from app.modules.notifications.web_push import allowed_endpoint, valid_keys


def test_push_endpoint_allowlist() -> None:
    assert allowed_endpoint("https://fcm.googleapis.com/fcm/send/example")
    assert allowed_endpoint("https://web.push.apple.com/abc")
    assert not allowed_endpoint("https://web.push.apple.com.example.org/abc")
    assert not allowed_endpoint("https://web.push.apple.com:8443/abc")
    assert not allowed_endpoint("https://web.push.apple.com@127.0.0.1/abc")
    assert not allowed_endpoint("https://127.0.0.1/abc")


def test_push_keys_match_browser_subscription_format() -> None:
    public_key = ec.generate_private_key(ec.SECP256R1()).public_key()
    point = public_key.public_bytes(
        serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint
    )
    keys = {
        name: urlsafe_b64encode(value).decode().rstrip("=")
        for name, value in {"auth": bytes(16), "p256dh": point}.items()
    }
    assert valid_keys(keys)
    assert not valid_keys({**keys, "p256dh": "!" * 87})
