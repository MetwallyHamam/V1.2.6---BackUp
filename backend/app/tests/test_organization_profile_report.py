from datetime import timedelta
from io import BytesIO
from zipfile import ZipFile
from openpyxl import load_workbook

from sqlalchemy import select

from app.core.clock import server_today
from app.modules.clients.models import Account, Branch, Client, ClientLocation, ClientStatus, Country, Organization
from app.modules.contracts.models import BusinessCalendar, Contract, ContractClientLink, ContractType


def test_organization_report_respects_selection_and_counts_shared_warranty_once(client, database, admin_headers):
    account = Account(code="ORG-REPORT", name="Report account")
    database.add(account)
    database.flush()
    organization = Organization(account_id=account.id, code="REPORT", name="Support Reporting")
    other = Organization(account_id=account.id, code="OTHER", name="Separate Organization")
    database.add_all([organization, other])
    database.flush()
    status = database.scalar(select(ClientStatus.id).limit(1))
    first = Client(code="ORG-FIRST", name="North Clinic", status_id=status, organization_id=organization.id)
    second = Client(code="ORG-SECOND", name="South Clinic", status_id=status, organization_id=organization.id)
    inactive = Client(code="ORG-OLD", name="Retired Clinic", status_id=status, organization_id=organization.id, is_active=False)
    outsider = Client(code="ORG-OTHER", name="Outside Clinic", status_id=status, organization_id=other.id)
    database.add_all([first, second, inactive, outsider])
    database.flush()
    country = database.scalar(select(Country).limit(1))
    if country is None:
        country = Country(iso_alpha2="EG", iso_alpha3="EGY", name="Egypt")
        database.add(country)
        database.flush()
    location = ClientLocation(client_id=first.id, country_id=country.id, code="HQ", name="Main location")
    database.add(location)
    database.flush()
    database.add(Branch(client_id=first.id, code="NORTH", name="North Branch", location_id=location.id))
    today = server_today()
    warranty_type = database.scalar(select(ContractType.id).where(ContractType.code == "WARRANTY"))
    calendar = database.scalar(select(BusinessCalendar.id).limit(1))
    if calendar is None:
        calendar_row = BusinessCalendar(code="ORG-REPORT-CAL", name="Reporting calendar", timezone="Africa/Cairo")
        database.add(calendar_row)
        database.flush()
        calendar = calendar_row.id
    warranty = Contract(
        client_id=first.id, contract_number="ORG-WARRANTY", name="Shared warranty",
        contract_type_id=warranty_type, calendar_id=calendar,
        start_date=today - timedelta(days=20), end_date=today + timedelta(days=5),
    )
    database.add(warranty)
    database.flush()
    database.add(ContractClientLink(contract_id=warranty.id, client_id=second.id))
    database.commit()

    path = "/api/v1/reports/organization-profile"
    request = {"organization_id": organization.id, "date_from": today.isoformat(), "date_to": today.isoformat()}
    report = client.post(path, json=request, headers=admin_headers)
    assert report.status_code == 200, report.text
    data = report.json()
    assert {row["id"] for row in data["clients"]} == {first.id, second.id}
    assert {row["id"] for row in data["excluded"]} == {inactive.id}
    assert data["summary"]["contracts"] == data["summary"]["warranties_due"] == 1
    assert data["contracts"][0]["client_ids"] == sorted([first.id, second.id])
    assert data["summary"]["sla_percent"] is None

    response = client.post(f"{path}/export", json={
        **request, "selection": "exclude", "client_ids": [second.id], "detail": "detailed",
    }, headers=admin_headers)
    assert response.status_code == 200, response.text
    with ZipFile(BytesIO(response.content)) as document:
        xml = document.read("word/document.xml")
        assert b"Excluded clients" in xml and b"South Clinic" in xml
        assert b"North Clinic" in xml and b"ORG-WARRANTY" in xml
    invalid = client.post(path, json={**request, "selection": "include", "client_ids": [outsider.id]}, headers=admin_headers)
    assert invalid.status_code == 409

    xlsx = client.post(f"{path}/export", json={**request, "format": "xlsx", "detail": "detailed"}, headers=admin_headers)
    assert xlsx.status_code == 200
    workbook = load_workbook(BytesIO(xlsx.content), read_only=True)
    assert "Client details" in workbook.sheetnames and "Contracts and warranties" in workbook.sheetnames
    assert workbook["Contracts and warranties"]["A2"].value == "ORG-WARRANTY"
    pdf = client.post(f"{path}/export", json={**request, "format": "pdf"}, headers=admin_headers)
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF-")

    directory = client.post("/api/v1/clients/export.xlsx", json={
        "filters": {"account_status": "ACTIVE"}, "client_ids": [first.id, inactive.id],
    }, headers=admin_headers)
    assert directory.status_code == 200, directory.text
    workbook = load_workbook(BytesIO(directory.content), read_only=True)
    assert workbook.sheetnames == ["Clients", "Branches", "Locations"]
    assert list(workbook["Clients"].values)[1][1] == "ORG-FIRST"
    assert len(list(workbook["Clients"].values)) == 2
    assert workbook["Branches"]["C2"].value == "NORTH"
    assert workbook["Locations"]["C2"].value == "HQ"
