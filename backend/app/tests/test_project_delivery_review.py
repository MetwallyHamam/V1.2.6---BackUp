from sqlalchemy import select

from app.modules.clients.models import Client, ClientStatus, Product
from app.modules.iam.models import AuditLog, Profile, User, UserProfile
from app.modules.iam.security import hash_password


def test_engineer_submits_and_separate_reviewer_returns_then_confirms(client, database, admin_headers):
    def login(code, username):
        password = "Test-Delivery-Password!123"
        user = User(full_name=username, username=username, username_normalized=username,
                    email=f"{username}@example.com", email_normalized=f"{username}@example.com",
                    password_hash=hash_password(password))
        database.add(user)
        database.flush()
        profile = database.scalar(select(Profile).where(Profile.code == code))
        database.add(UserProfile(user_id=user.id, profile_id=profile.id))
        database.commit()
        response = client.post("/api/v1/auth/login", json={"login": username, "password": password})
        assert response.status_code == 200, response.text
        return {"Authorization": f"Bearer {response.json()['access_token']}"}, user.id

    engineer, engineer_id = login("IMPLEMENTATION_ENGINEER", "delivery-engineer")
    reviewer, reviewer_id = login("SUPPORT_HANDOVER_REVIEWER", "delivery-reviewer")
    status = database.scalar(select(ClientStatus.id).limit(1))
    customer = Client(code="REVIEW-CLIENT", name="Delivery Customer", status_id=status)
    product = Product(code="REVIEW-PRODUCT", name="Delivery Product")
    database.add_all([customer, product])
    database.commit()
    base = "/api/v1/project-handovers"
    assert client.get(f"{base}/options/clients", headers=engineer).status_code == 200
    payload = {"client_id": customer.id, "project_name": "Review Required",
               "products": [{"product_id": product.id, "delivery_status": "DELIVERED"}]}
    assert client.post(base, headers=engineer, json={**payload, "current_status": "DELIVERED"}).status_code == 409
    created = client.post(base, headers=engineer, json=payload)
    assert created.status_code == 201, created.text
    handover = created.json()
    assert handover["current_status"] == "READY" and not handover["can_review"]
    path = f"{base}/{handover['id']}"

    reviewable = client.get(path, headers=reviewer).json()
    assert reviewable["can_review"] is True
    line = reviewable["products"][0]["id"]
    decision = {"revision": reviewable["review_revision"], "decision": "CONFIRM",
                "products": [{"product_line_id": line, "status": "DELIVERED"}]}
    assert client.post(f"{path}/review", headers=engineer, json=decision).status_code == 403
    assert client.post(f"{path}/review", headers=reviewer, json={**decision, "products": []}).status_code == 409
    returned = client.post(f"{path}/review", headers=reviewer, json={
        **decision, "decision": "RETURN", "notes": "Verify the installation evidence.",
        "products": [{"product_line_id": line, "status": "PENDING"}],
    })
    assert returned.status_code == 200, returned.text
    assert returned.json()["current_status"] == "ON_HOLD"
    assert returned.json()["comments"][0]["body"] == "Verify the installation evidence."
    resumed = client.patch(path, headers=engineer, json={**payload, "current_status": "READY"})
    assert resumed.status_code == 200, resumed.text
    assert client.post(f"{path}/review", headers=reviewer, json=decision).status_code == 409
    latest = client.get(path, headers=reviewer).json()
    confirmed = client.post(f"{path}/review", headers=reviewer, json={
        **decision, "revision": latest["review_revision"],
        "products": [{"product_line_id": latest["products"][0]["id"], "status": "DELIVERED"}],
    })
    assert confirmed.status_code == 200, confirmed.text
    assert confirmed.json()["current_status"] == "DELIVERED"
    assert confirmed.json()["products"][0]["delivery_date"]
    modified = client.patch(path, headers=admin_headers, json={**payload, "products": []})
    assert modified.status_code == 409
    assert modified.json()["error"]["code"] == "HANDOVER_SCOPE_CONFIRMED"
    events = database.execute(select(AuditLog.actor_user_id, AuditLog.action).where(
        AuditLog.entity_type == "ProjectHandover", AuditLog.entity_id == str(handover["id"])
    )).all()
    assert (engineer_id, "project_handover.submitted") in events
    assert (reviewer_id, "project_handover.confirmed") in events
