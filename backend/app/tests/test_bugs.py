from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modules.clients.models import Branch, Product, ProductModule
from app.modules.iam.models import User, UserBranchScope
from app.modules.tickets.models import TicketType
from app.tests.test_client_portal import create_client_record, create_portal_user


def test_bug_from_ticket_is_idempotent_and_requires_verification(
    client: TestClient, admin_headers, database: Session
):
    client_id = create_client_record(client, admin_headers, database, "BUGCLIENT")
    incident = database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT"))
    ticket_response = client.post(
        "/api/v1/tickets",
        headers=admin_headers,
        json={
            "ticket_type_id": incident,
            "client_id": client_id,
            "impact": "LOW",
            "urgency": "LOW",
            "subject": "Saving fails",
            "description": "The save action returns an error.",
        },
    )
    assert ticket_response.status_code == 201, ticket_response.text
    ticket_id = ticket_response.json()["id"]
    payload = {
        "ticket_id": ticket_id,
        "title": "Saving fails",
        "observed": "It shows an error",
        "expected": "The item is saved",
    }
    created = client.post("/api/v1/bugs", headers=admin_headers, json=payload)
    assert created.status_code == 200, created.text
    assert client.post("/api/v1/bugs", headers=admin_headers, json=payload).json() == created.json()
    bug_id = created.json()["id"]
    url = f"/api/v1/bugs/{bug_id}"
    assert (
        client.get(f"/api/v1/bugs/by-ticket/{ticket_id}", headers=admin_headers).json()["bug_id"]
        == bug_id
    )
    filtered = client.get("/api/v1/tickets", headers=admin_headers, params={"bug_only": True})
    assert [(row["id"], row["bug_id"]) for row in filtered.json()] == [(ticket_id, bug_id)]

    def transition(status, note=None):
        row = client.get(url, headers=admin_headers).json()
        return client.post(
            f"{url}/transition",
            headers=admin_headers,
            json={"version": row["version"], "status": status, "note": note},
        )

    assert transition("IN_PROGRESS").status_code == 409
    admin_id = database.scalar(select(User.id).where(User.username == "admin"))
    assert (
        client.put(
            url,
            headers=admin_headers,
            json={
                "version": 1,
                "assignee_id": admin_id,
                "priority": "P2",
                "blocks_release": False,
                "public_summary": None,
                "change_request_id": None,
            },
        ).status_code
        == 200
    )
    assert transition("IN_PROGRESS").status_code == 200
    assert transition("READY_TO_VERIFY").status_code == 409
    assert (
        transition("READY_TO_VERIFY", "Fixed the save action. Retest on staging.").status_code
        == 200
    )
    assert transition("IN_PROGRESS", "Retest still fails.").status_code == 200
    assert transition("READY_TO_VERIFY", "Corrected the remaining case.").status_code == 200
    assert transition("CLOSED", "Verified the correction.").status_code == 200
    assert client.get(url, headers=admin_headers).json()["status"] == "CLOSED"


def test_portal_only_lists_published_scoped_bugs_without_internal_data(
    client: TestClient, admin_headers, database: Session
):
    client_id = create_client_record(client, admin_headers, database, "BUGPORTAL")
    other_id = create_client_record(client, admin_headers, database, "BUGOTHER")
    allowed = Branch(client_id=client_id, name="Allowed", code="ALLOWED")
    denied = Branch(client_id=client_id, name="Denied", code="DENIED")
    product = Product(name="Product", code="BUGPRODUCT")
    database.add_all([allowed, denied, product])
    database.flush()
    module = ProductModule(product_id=product.id, name="Module", code="BUGMODULE")
    database.add(module)
    database.commit()
    portal_user = create_portal_user(database, client_id)
    database.add(UserBranchScope(user_id=portal_user.id, branch_id=allowed.id))
    database.commit()

    def new_bug(scope, summary):
        created = client.post(
            "/api/v1/bugs",
            headers=admin_headers,
            json={
                **scope,
                "title": "Internal investigation",
                "observed": "Internal notes",
                "expected": "Internal expectation",
            },
        )
        assert created.status_code == 200, created.text
        bug_id = created.json()["id"]
        if summary:
            result = client.put(
                f"/api/v1/bugs/{bug_id}",
                headers=admin_headers,
                json={
                    "version": 1,
                    "assignee_id": None,
                    "priority": "P3",
                    "blocks_release": False,
                    "public_summary": summary,
                    "change_request_id": None,
                },
            )
            assert result.status_code == 200, result.text
        return bug_id

    published = new_bug(
        {
            "client_id": client_id,
            "branch_id": allowed.id,
            "product_id": product.id,
            "product_module_id": module.id,
        },
        "Customer-facing summary",
    )
    new_bug({"client_id": client_id, "branch_id": denied.id}, "Other branch summary")
    new_bug({"client_id": other_id}, "Other client summary")
    new_bug({"client_id": client_id}, None)
    shared_id = new_bug(
        {"product_id": product.id, "product_module_id": module.id}, "Shared product summary"
    )
    product_results = client.get(
        "/api/v1/bugs", headers=admin_headers, params={"product_id": product.id}
    )
    assert {row["id"] for row in product_results.json()["items"]} == {published, shared_id}
    incident = database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT"))
    ticket = client.post(
        "/api/v1/tickets",
        headers=admin_headers,
        json={
            "ticket_type_id": incident,
            "client_id": client_id,
            "branch_id": allowed.id,
            "product_id": product.id,
            "product_module_id": module.id,
            "impact": "LOW",
            "urgency": "LOW",
            "subject": "Product report",
            "description": "A linked report for the shared product bug.",
        },
    )
    assert ticket.status_code == 201, ticket.text
    linked = client.post(
        f"/api/v1/bugs/{shared_id}/tickets",
        headers=admin_headers,
        json={"ticket": ticket.json()["ticket_number"]},
    )
    assert linked.status_code == 200, linked.text
    login = client.post(
        "/api/v1/auth/login", json={"login": "portal", "password": "PortalPassword!123"}
    )
    assert login.status_code == 200, login.text
    portal_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    result = client.get("/api/v1/portal/bugs", headers=portal_headers)
    assert result.status_code == 200, result.text
    rows = result.json()["items"]
    assert {(row["id"], row["title"], row["product_module_name"]) for row in rows} == {
        (published, "Customer-facing summary", "Module"),
        (shared_id, "Shared product summary", "Module"),
    }
    for row in rows:
        assert not {"observed", "expected", "history", "assignee_id", "reporter_id"} & row.keys()
    assert client.get(f"/api/v1/bugs/{published}", headers=portal_headers).status_code == 403


def test_portal_bug_report_approval_and_reclassification_keep_the_same_ticket(
    client, admin_headers, database
):
    client_id = create_client_record(client, admin_headers, database, "BUGREVIEW")
    create_portal_user(database, client_id)
    login = client.post(
        "/api/v1/auth/login", json={"login": "portal", "password": "PortalPassword!123"}
    )
    portal = {"Authorization": f"Bearer {login.json()['access_token']}"}
    incident = database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT"))
    payload = {
        "ticket_type_id": incident,
        "client_id": client_id,
        "impact": "LOW",
        "urgency": "LOW",
        "priority": "P4",
        "subject": "Portal save error",
        "description": "Saving the client entry returns an error.",
        "bug_expected": "The form saves the client entry.",
        "creation_idempotency_key": "portal-review-test-1",
    }
    created = client.post("/api/v1/portal/tickets", headers=portal, json=payload)
    assert created.status_code == 201, created.text
    ticket_id = created.json()["id"]
    replay = client.post("/api/v1/portal/tickets", headers=portal, json=payload)
    assert replay.status_code == 201, replay.text
    assert replay.json()["id"] == ticket_id
    queue = client.get("/api/v1/bugs/review", headers=admin_headers).json()
    assert [(row["ticket_id"], row["status"]) for row in queue["items"]] == [(ticket_id, "PENDING")]
    assert client.get("/api/v1/bugs", headers=admin_headers).json()["items"] == []
    url = f"/api/v1/bugs/review/{ticket_id}"
    assert client.post(url, headers=portal, json={"status": "APPROVED"}).status_code == 403
    assert client.post(url, headers=admin_headers, json={"status": "APPROVED"}).status_code == 200
    bugs = client.get("/api/v1/bugs", headers=admin_headers).json()["items"]
    assert len(bugs) == 1
    assert client.get("/api/v1/portal/bugs", headers=portal).json()["items"] == []
    assert client.post(url, headers=admin_headers, json={"status": "NOT_A_BUG"}).status_code == 409
    result = client.post(
        url,
        headers=admin_headers,
        json={"status": "NOT_A_BUG", "note": "Expected configuration behavior."},
    )
    assert result.status_code == 200, result.text
    assert client.get("/api/v1/bugs", headers=admin_headers).json()["items"] == []
    ticket = client.get(f"/api/v1/portal/tickets/{ticket_id}", headers=portal)
    assert ticket.status_code == 200 and ticket.json()["id"] == ticket_id
    report = client.get("/api/v1/portal/bug-reports", headers=portal).json()[0]
    assert report["status"] == "NOT_A_BUG" and "review_note" not in report
