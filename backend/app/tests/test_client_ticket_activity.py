from datetime import date, datetime
from io import BytesIO

from docx import Document
from openpyxl import load_workbook
from sqlalchemy import select

from app.modules.clients.models import Branch, Client, ClientStatus
from app.modules.contracts.models import BusinessCalendar, Contract
from app.modules.iam.models import User, UserClientScope
from app.modules.tickets.models import Ticket, TicketStatus, TicketType


def test_client_activity_scope_labels_and_exports(client, admin_headers, database):
    status = database.scalar(select(ClientStatus.id).where(ClientStatus.code == "ACTIVE"))
    parent = Client(code="REPORT-PARENT", name="Parent Client", status_id=status)
    other = Client(code="REPORT-OTHER", name="Other Client", status_id=status)
    database.add_all([parent, other])
    database.flush()
    child = Client(code="REPORT-CHILD", name="Subsidiary", status_id=status, parent_client_id=parent.id)
    database.add(child)
    database.flush()
    main = Branch(client_id=parent.id, name="Main Site", code="MAIN")
    remote = Branch(client_id=child.id, name="Remote Site", code="REMOTE")
    database.add_all([main, remote])
    calendar_id = database.scalar(select(BusinessCalendar.id).limit(1))
    contract = Contract(client_id=parent.id, contract_number="SVC-2026", name="Support Agreement",
                        start_date=date(2026, 1, 1), end_date=date(2026, 12, 31), calendar_id=calendar_id)
    database.add(contract)
    database.flush()
    engineer = database.scalar(select(User.id).where(User.username == "admin"))
    incident = database.scalar(select(TicketType.id).where(TicketType.code == "INCIDENT"))
    new = database.scalar(select(TicketStatus.id).where(TicketStatus.code == "NEW"))
    closed = database.scalar(select(TicketStatus.id).where(TicketStatus.code == "CLOSED"))
    opened_ticket = Ticket(
        ticket_number="ACTIVITY-1", client_id=parent.id, branch_id=main.id, contract_id=contract.id,
        status_id=new, created_at=datetime(2026, 2, 1, 12), subject="Parent request",
        ticket_type_id=incident, created_by_user_id=engineer, description="Parent request",
        impact="LOW", urgency="LOW", priority="P4",
    )
    closed_ticket = Ticket(
        ticket_number="ACTIVITY-2", client_id=child.id, branch_id=remote.id,
        status_id=closed, created_at=datetime(2026, 1, 30, 12), resolved_at=datetime(2026, 2, 2, 12),
        closed_at=datetime(2026, 2, 3, 12), resolution_summary="Service restored. " + ("Resolution details. " * 440),
        subject="Earlier subsidiary request", ticket_type_id=incident, created_by_user_id=engineer,
        description="Earlier subsidiary request", impact="LOW", urgency="LOW", priority="P4",
    )
    database.add_all([opened_ticket, closed_ticket, Ticket(
        ticket_number="ACTIVITY-3", client_id=other.id, status_id=new, created_at=datetime(2026, 2, 1, 12),
        subject="Unrelated request", ticket_type_id=incident, created_by_user_id=engineer,
        description="Unrelated request", impact="LOW", urgency="LOW", priority="P4",
    )])
    database.commit()

    url = "/api/v1/reports/client-ticket-activity"
    period = {"client_id": parent.id, "date_from": "2026-02-01", "date_to": "2026-02-03"}
    own = client.get(url, headers=admin_headers, params=period)
    assert own.status_code == 200, own.text
    assert own.json()["totals"] == {"tickets": 1, "opened": 1, "resolved": 0, "closed": 0}
    assert own.json()["tickets"][0]["contract_number"] == "SVC-2026"

    full = {**period, "include_sub_clients": True}
    response = client.get(url, headers=admin_headers, params=full)
    assert response.status_code == 200, response.text
    report = response.json()
    assert report["totals"] == {"tickets": 2, "opened": 1, "resolved": 1, "closed": 1}
    assert [(row["name"], row["tickets"]) for row in report["clients"]] == [("Parent Client", 1), ("Subsidiary", 1)]
    assert {row["name"] for row in report["branches"]} == {"Main Site", "Remote Site"}
    assert report["tickets"][1]["resolution"].startswith("Service restored.")
    paged = client.get(url, headers=admin_headers, params={**full, "offset": 1, "limit": 1}).json()
    assert paged["totals"]["tickets"] == 2 and [row["number"] for row in paged["tickets"]] == ["ACTIVITY-2"]
    filtered = client.get(url, headers=admin_headers, params={**full, "branch_id": remote.id}).json()
    assert [row["number"] for row in filtered["tickets"]] == ["ACTIVITY-2"]
    assert client.get(url, headers=admin_headers, params={**period, "branch_id": remote.id}).status_code == 404
    assert client.get(url, headers=admin_headers, params={**period, "date_to": "2026-01-01"}).status_code == 409

    listed = client.get("/api/v1/tickets", headers=admin_headers, params={"ticket_number": "ACTIVITY-1"})
    assert listed.status_code == 200, listed.text
    row = listed.json()[0]
    assert (row["branch_name"], row["contract_name"], row["contract_number"]) == ("Main Site", "Support Agreement", "SVC-2026")

    reports = {}
    for extension in ("xlsx", "pdf", "docx"):
        exported = client.get(f"{url}/export/{extension}", headers=admin_headers, params=full)
        assert exported.status_code == 200, exported.text
        assert f".{extension}" in exported.headers["content-disposition"]
        reports[extension] = exported.content
    book = load_workbook(BytesIO(reports["xlsx"]), read_only=True)
    assert [row[0] for row in list(book["Tickets"].values)[1:]] == ["ACTIVITY-1", "ACTIVITY-2"]
    doc = Document(BytesIO(reports["docx"]))
    assert any(cell.text.startswith("Service restored.") for table in doc.tables for row in table.rows for cell in row.cells)
    assert reports["pdf"].startswith(b"%PDF")

    database.add(UserClientScope(user_id=engineer, client_id=parent.id))
    database.commit()
    limited = client.get(url, headers=admin_headers, params=full)
    assert limited.status_code == 200, limited.text
    assert {row["client"] for row in limited.json()["tickets"]} == {"Parent Client"}
