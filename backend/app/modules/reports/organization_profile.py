from collections import Counter, defaultdict
from datetime import date, datetime, time, timedelta
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from typing import Literal
import os
import re
from xml.sax.saxutils import escape

from docx import Document
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import LongTable, Paragraph, SimpleDocTemplate, Spacer, TableStyle
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import require_permission
from app.core.clock import server_timezone, server_today
from app.core.exceptions import AuthorizationError, ConflictError, NotFoundError
from app.db.session import get_db
from app.modules.clients.models import Client, Organization
from app.modules.clients.working_hours import working_hours_for_period
from app.modules.contracts.models import Contract, ContractClientLink, ContractType
from app.modules.iam.models import AuditLog, User
from app.modules.iam.service import effective_permissions
from app.modules.project_handovers.models import HandoverProduct, ProjectHandover
from app.modules.sla.service import resolution_sla_results
from app.modules.tickets.models import Ticket, TicketStatus, TicketType
from app.modules.service_management.models import ChangeRequestDetail
from app.modules.uat.models import DeploymentPlan, UatCycle
from app.modules.client_portal.routes import CHANGE_DEVELOPMENT_SOURCE
from app.modules.reports.spreadsheet import XLSX_MEDIA_TYPE, spreadsheet

router = APIRouter(prefix="/reports/organization-profile", tags=["reports"])


class OrganizationReportRequest(BaseModel):
    organization_id: int
    date_from: date
    date_to: date
    selection: Literal["all", "include", "exclude"] = "all"
    client_ids: list[int] = Field(default_factory=list, max_length=1500)
    include_inactive: bool = False
    detail: Literal["summary", "detailed"] = "summary"
    format: Literal["docx", "xlsx", "pdf"] = "docx"


def client_scope(db: Session, actor: User):
    access = effective_permissions(db, actor)
    if actor.user_type != "EMPLOYEE" or access.branch_scope_ids:
        raise AuthorizationError("Organization reporting requires access to whole clients.")
    statement = select(Client)
    if access.client_scope_ids:
        statement = statement.where(Client.id.in_(access.client_scope_ids))
    return statement


def brief(client: Client) -> dict:
    return {"id": client.id, "code": client.code, "name": client.name, "active": client.is_active}


@router.get("/organizations")
def organizations(db: Session = Depends(get_db), actor: User = Depends(require_permission("client.profile.view"))):
    scope = client_scope(db, actor).with_only_columns(Client.organization_id)
    return [
        {"id": row.id, "code": row.code, "name": row.name}
        for row in db.scalars(select(Organization).where(Organization.id.in_(scope)).order_by(Organization.name))
    ]


def organization_members(db: Session, actor: User, organization_id: int):
    members = list(db.scalars(client_scope(db, actor).where(
        Client.organization_id == organization_id
    ).order_by(Client.name, Client.id)))
    if not members:
        raise NotFoundError("Organization has no accessible clients.")
    return members


@router.get("/clients")
def organization_clients(organization_id: int, db: Session = Depends(get_db),
                         actor: User = Depends(require_permission("client.profile.view"))):
    return [brief(client) for client in organization_members(db, actor, organization_id)]


def delivery_date(value, notes: str | None):
    if value:
        return value
    for marker in ("Original delivery date", "Source spreadsheet created date"):
        matches = re.search(rf"^{marker}: (\d{{4}}-\d{{2}}-\d{{2}})\r?$", notes or "", re.MULTILINE)
        if matches:
            try:
                return date.fromisoformat(matches[1])
            except ValueError:
                continue
    return None


def period_report(db: Session, actor: User, request: OrganizationReportRequest, *, evidence: bool = False) -> dict:
    if request.date_from.year < 1900 or request.date_to.year > 9998 or request.date_to < request.date_from:
        raise ConflictError("INVALID_REPORT_PERIOD", "Enter a valid start and end date.")
    members = organization_members(db, actor, request.organization_id)
    eligible = {client.id for client in members if request.include_inactive or client.is_active}
    chosen = set(request.client_ids)
    if request.selection != "all" and chosen - eligible:
        raise ConflictError("INVALID_CLIENT_SELECTION", "One or more selected clients are outside the reporting scope.")
    selected = eligible
    if request.selection == "include":
        selected = eligible & chosen
    if request.selection == "exclude":
        selected = eligible - chosen
    if not selected:
        raise ConflictError("EMPTY_CLIENT_SELECTION", "Select at least one client.")
    organization = db.get(Organization, request.organization_id)
    # Organization membership and access are evaluated before loading any report evidence.
    selection = sorted(selected)
    if len(selection) > 900:
        raise ConflictError("REPORT_SCOPE_TOO_LARGE", "Select up to 900 clients per report.")
    start = datetime.combine(request.date_from, time.min, server_timezone())
    end = datetime.combine(request.date_to + timedelta(days=1), time.min, server_timezone())
    today = server_today()
    statuses = {item.id: item for item in db.scalars(select(TicketStatus))}
    change_type = db.scalar(select(TicketType.id).where(TicketType.code == "CHANGE_REQUEST"))
    tickets = list(db.scalars(select(Ticket).where(
        Ticket.client_id.in_(selection), Ticket.source_channel != CHANGE_DEVELOPMENT_SOURCE,
        Ticket.created_at >= start, Ticket.created_at < end,
    )))
    closed_for_sla = [
        ticket for ticket in tickets
        if ticket.status_id in statuses and statuses[ticket.status_id].code in {"RESOLVED", "CLOSED"}
        and (ticket.resolved_at or ticket.closed_at)
    ]
    results = resolution_sla_results(db, closed_for_sla)
    ticket_counts: dict[int, Counter] = defaultdict(Counter)
    breaches = defaultdict(list)
    for ticket in tickets:
        count = ticket_counts[ticket.client_id]
        count["tickets"] += 1
        status = statuses.get(ticket.status_id)
        if status is not None and status.is_closed_state:
            count["closed"] += 1
        if result := results.get(ticket.id):
            count["sla_eligible"] += 1
            count["sla_met"] += int(result.met)
            count["sla_breaches"] += int(not result.met)
            count["sla_target_minutes"] += result.target_minutes
            count["sla_used_minutes"] += result.accountable_minutes
            if evidence and not result.met:
                breaches[ticket.client_id].append({
                    "number": ticket.ticket_number or str(ticket.id),
                    "subject": ticket.subject, "target_minutes": result.target_minutes,
                    "used_minutes": result.accountable_minutes,
                })
    lifecycle: dict[int, Counter] = defaultdict(Counter)
    for model, label in ((UatCycle, "uat"), (DeploymentPlan, "deployments")):
        for client_id, count in db.execute(select(model.client_id, func.count()).where(
            model.client_id.in_(selection), model.created_at >= start, model.created_at < end
        ).group_by(model.client_id)):
            lifecycle[client_id][label] = count
    if change_type:
        for client_id, count in db.execute(select(Ticket.client_id, func.count()).join(
            ChangeRequestDetail, ChangeRequestDetail.ticket_id == Ticket.id
        ).where(
            Ticket.client_id.in_(selection), Ticket.ticket_type_id == change_type, Ticket.created_at < end,
            Ticket.status_id.in_([status.id for status in statuses.values() if not status.is_closed_state]),
        ).group_by(Ticket.client_id)):
            lifecycle[client_id]["open_changes"] = count

    latest_delivery = select(
        HandoverProduct.handover_id, func.max(HandoverProduct.delivery_date).label("delivery_date")
    ).where(HandoverProduct.delivery_status == "DELIVERED").group_by(HandoverProduct.handover_id).subquery()
    projects = defaultdict(list)
    for handover, product_date in db.execute(select(ProjectHandover, latest_delivery.c.delivery_date).outerjoin(
        latest_delivery, latest_delivery.c.handover_id == ProjectHandover.id
    ).where(ProjectHandover.client_id.in_(selection), ProjectHandover.current_status.in_(["DELIVERED", "ACCEPTED"]))):
        delivered = delivery_date(product_date, handover.notes)
        if delivered and request.date_from <= delivered <= request.date_to:
            projects[handover.client_id].append({
                "number": handover.project_number, "name": handover.project_name, "delivery_date": delivered,
            })

    # Covering contracts are current as of today, matching the Client Profile.
    contracts = db.execute(select(Contract, ContractType.code).outerjoin(
        ContractType, ContractType.id == Contract.contract_type_id
    ).where(
        Contract.is_active.in_([True]), Contract.status == "ACTIVE",
        Contract.start_date <= today, Contract.end_date >= today,
        or_(Contract.applies_to_all_clients.in_([True]), Contract.client_id.in_(selection),
            Contract.client_links.any(ContractClientLink.client_id.in_(selection))),
    ).order_by(Contract.end_date, Contract.id)).all()
    links = defaultdict(set)
    if contracts:
        active_contract_ids = {contract.id for contract, _ in contracts}
        for contract_id, client_id in db.execute(select(
            ContractClientLink.contract_id, ContractClientLink.client_id
        ).where(ContractClientLink.client_id.in_(selection))):
            if contract_id in active_contract_ids:
                links[contract_id].add(client_id)
    by_client = defaultdict(list)
    contract_details = []
    for contract, type_code in contracts:
        covered = selected if contract.applies_to_all_clients else (links[contract.id] | {contract.client_id}) & selected
        item = {
            "id": contract.id, "number": contract.contract_number, "name": contract.name, "type": type_code,
            "end_date": contract.end_date, "client_ids": sorted(covered),
            "warranty_due": type_code == "WARRANTY" and contract.end_date <= today + timedelta(days=30),
        }
        contract_details.append(item)
        for client_id in covered:
            by_client[client_id].append(item)
    fields = ("tickets", "closed", "sla_eligible", "sla_met", "sla_breaches", "sla_target_minutes", "sla_used_minutes")
    totals: Counter = Counter(dict.fromkeys(fields, 0))
    hours_total = Counter()
    details = []
    for client in members:
        if client.id not in selected:
            continue
        effort = working_hours_for_period(db, client.id, request.date_from.year, request.date_from, request.date_to)
        counts = {key: ticket_counts[client.id][key] for key in fields}
        totals.update(counts)
        hours_total.update(effort["categories"])
        details.append({
            **brief(client), **counts, "hours": effort["categories"], "minutes": effort["total_minutes"],
            "estimated": effort["estimated"], "sla_percent": percentage(counts),
            "uat": lifecycle[client.id]["uat"], "deployments": lifecycle[client.id]["deployments"],
            "open_changes": lifecycle[client.id]["open_changes"], "deliveries": len(projects[client.id]),
            "contracts": len(by_client[client.id]),
            **({"projects": projects[client.id], "contract_rows": by_client[client.id],
                "breach_rows": breaches[client.id]} if evidence else {}),
        })
    return {
        "organization": {"id": organization.id, "code": organization.code, "name": organization.name},
        "date_from": request.date_from, "date_to": request.date_to, "contract_as_of": today,
        "clients": details, "excluded": [brief(client) for client in members if client.id not in selected],
        "contracts": contract_details,
        "summary": {**totals, "sla_percent": percentage(totals), "hours": dict(hours_total),
                    "minutes": sum(hours_total.values()), "estimated": any(client["estimated"] for client in details),
                    "contracts": len(contract_details), "warranties_due": sum(item["warranty_due"] for item in contract_details),
                    **{key: sum(client[key] for client in details)
                       for key in ("deliveries", "uat", "deployments", "open_changes")}},
    }


def percentage(metrics) -> float | None:
    return round(100 * metrics["sla_met"] / metrics["sla_eligible"], 1) if metrics["sla_eligible"] else None


def word_report(data: dict, detailed: bool) -> BytesIO:
    doc = Document()
    doc.add_heading(f"{data['organization']['name']} Organization Profile", 0)
    doc.add_paragraph(f"Reporting period {data['date_from']} to {data['date_to']}")
    doc.add_paragraph(f"Contract and warranty status as of {data['contract_as_of']}")

    def table(headers, rows):
        grid = doc.add_table(rows=1, cols=len(headers))
        grid.style = "Light Shading Accent 1"
        for cell, header in zip(grid.rows[0].cells, headers, strict=True):
            cell.text = header
        for values in rows:
            for cell, value in zip(grid.add_row().cells, values, strict=True):
                cell.text = str(value)

    def hours(minutes):
        return f"{minutes / 60:,.1f} h"

    def sla(row):
        return "—" if row["sla_percent"] is None else f"{row['sla_percent']}%"

    summary = data["summary"]
    doc.add_heading("Organization summary", level=1)
    table(("Measure", "Total"), (
        ("Clients included", len(data["clients"])), ("Tickets", summary["tickets"]),
        ("Working hours", hours(summary["minutes"])), ("SLA compliance", sla(summary)),
        ("SLA eligible / breached", f"{summary['sla_eligible']} / {summary['sla_breaches']}"),
        ("SLA target / used", f"{hours(summary['sla_target_minutes'])} / {hours(summary['sla_used_minutes'])}"),
        ("Project deliveries", summary["deliveries"]), ("UAT / deployments", f"{summary['uat']} / {summary['deployments']}"),
        ("Open change requests", summary["open_changes"]), ("Current contracts", summary["contracts"]),
        ("Warranties expiring within 30 days", summary["warranties_due"]),
    ))
    doc.add_paragraph("SLA compliance uses all eligible tickets. Shared contracts count once.")
    if summary["estimated"]:
        doc.add_paragraph("Working hours include historical estimates.")
    doc.add_heading("Working hours by activity", level=2)
    table(("Activity", "Hours"), ((key.title(), hours(value)) for key, value in summary["hours"].items()))
    doc.add_heading("Reporting scope", level=1)
    for title, clients in (("Included clients", data["clients"]), ("Excluded clients", data["excluded"])):
        doc.add_heading(title, level=2)
        doc.add_paragraph(", ".join(f"{client['name']} ({client['code']})" for client in clients) or "None")
    if detailed:
        for client in data["clients"]:
            doc.add_heading(f"{client['name']} ({client['code']})", level=1)
            table(("Tickets", "Working hours", "SLA", "Breaches", "Deliveries", "Open changes"),
                  [(client["tickets"], hours(client["minutes"]), sla(client), client["sla_breaches"],
                    client["deliveries"], client["open_changes"])])
            table(("Activity", "Hours"), ((key.title(), hours(value)) for key, value in client["hours"].items()))
            if client["projects"]:
                doc.add_heading("Delivered projects", level=2)
                table(("Number", "Project", "Delivery"), ((item["number"], item["name"], item["delivery_date"])
                      for item in client["projects"]))
            if client["contract_rows"]:
                doc.add_heading("Contracts and warranties", level=2)
                table(("Number", "Name", "Type", "Expiry"),
                      ((item["number"], item["name"], item["type"] or "—", item["end_date"])
                       for item in client["contract_rows"]))
            if client["breach_rows"]:
                doc.add_heading("SLA breaches", level=2)
                table(("Ticket", "Subject", "Target", "Used"),
                      ((item["number"], item["subject"], hours(item["target_minutes"]), hours(item["used_minutes"]))
                       for item in client["breach_rows"]))
    output = BytesIO()
    doc.save(output)
    output.seek(0)
    return output


def report_sections(data: dict, detailed: bool):
    summary = data["summary"]
    fields = ("tickets", "closed", "sla_eligible", "sla_breaches", "sla_percent", "minutes",
              "sla_target_minutes", "sla_used_minutes", "deliveries", "open_changes", "uat", "deployments",
              "contracts", "warranties_due")
    labels = ("Tickets", "Closed tickets", "SLA eligible", "SLA breaches", "SLA compliance (%)", "Working hours",
              "SLA target hours", "SLA used hours", "Delivered projects", "Open change requests",
              "UAT cycles", "Deployments", "Current contracts", "Warranties expiring within 30 days")
    totals = [(label, round(summary[key] / 60, 2) if key.endswith("minutes") else summary[key])
              for key, label in zip(fields, labels, strict=True)]
    yield "Summary", ("Measure", "Value"), [
        ("Organization", data["organization"]["name"]), ("From", data["date_from"]), ("To", data["date_to"]),
        ("Contracts as of", data["contract_as_of"]), ("Included clients", len(data["clients"])),
        ("Excluded clients", len(data["excluded"])),
        ("Historical estimates included", "Yes" if summary["estimated"] else "No"), *totals,
    ]
    yield "Working hours", ("Activity", "Hours"), [
        (activity.replace("_", " ").title(), round(minutes / 60, 2)) for activity, minutes in summary["hours"].items()
    ]
    yield "Reporting scope", ("Client code", "Client name", "Included", "Account status"), [
        (client["code"], client["name"], label, "Active" if client["active"] else "Inactive")
        for label, clients in (("Yes", data["clients"]), ("No", data["excluded"])) for client in clients
    ]
    if not detailed:
        return
    clients = data["clients"]
    yield "Client details", ("Client code", "Client", "Hours", "Tickets", "SLA (%)", "Breaches", "Deliveries", "Open changes"), [
        (client["code"], client["name"], round(client["minutes"] / 60, 2), client["tickets"],
         client["sla_percent"], client["sla_breaches"], client["deliveries"], client["open_changes"]) for client in clients
    ]
    yield "Client activity", ("Client code", "Client", "Activity", "Hours"), [
        (client["code"], client["name"], activity.replace("_", " ").title(), round(minutes / 60, 2))
        for client in clients for activity, minutes in client["hours"].items()
    ]
    codes = {client["id"]: client["code"] for client in clients}
    yield "Contracts and warranties", ("Contract", "Name", "Type", "Expiry", "Included client codes"), [
        (contract["number"], contract["name"], contract["type"], contract["end_date"],
         ", ".join(codes[client_id] for client_id in contract["client_ids"])) for contract in data["contracts"]
    ]
    yield "Delivered projects", ("Client code", "Project number", "Project", "Delivery date"), [
        (client["code"], item["number"], item["name"], item["delivery_date"])
        for client in clients for item in client["projects"]
    ]
    yield "SLA breaches", ("Client code", "Ticket number", "Subject", "Target minutes", "Used minutes"), [
        (client["code"], item["number"], item["subject"], item["target_minutes"], item["used_minutes"])
        for client in clients for item in client["breach_rows"]
    ]


@lru_cache(maxsize=1)
def report_pdf_font() -> str:
    windows_fonts = Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts"
    for font in (windows_fonts / "arial.ttf", Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")):
        if font.is_file():
            pdfmetrics.registerFont(TTFont("OrganizationReport", str(font)))
            return "OrganizationReport"
    return "Helvetica"


def pdf_report(data: dict, detailed: bool) -> BytesIO:
    return sections_pdf(f"{data['organization']['name']} Organization Profile", report_sections(data, detailed))


def sections_pdf(title: str, sections) -> BytesIO:
    output = BytesIO()
    styles = getSampleStyleSheet()
    for style in ("Title", "Heading2", "BodyText"):
        styles[style].fontName = report_pdf_font()
    document = SimpleDocTemplate(output, pagesize=landscape(A4), leftMargin=32, rightMargin=32)
    story = [Paragraph(escape(title), styles["Title"])]
    for heading, headers, rows in sections:
        story.append(Paragraph(escape(heading), styles["Heading2"]))
        if not rows:
            story.append(Paragraph("No records", styles["BodyText"]))
            continue
        cells = [[Paragraph(escape(str(value)) if value is not None else "—", styles["BodyText"])
                  for value in row] for row in [headers, *rows]]
        grid = LongTable(cells, colWidths=[document.width / len(headers)] * len(headers), repeatRows=1, splitInRow=1)
        grid.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#DCEAF2")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F2F7FA")]),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]))
        story.extend([grid, Spacer(1, 12)])
    document.build(story)
    output.seek(0)
    return output


@router.post("")
def preview(request: OrganizationReportRequest, db: Session = Depends(get_db),
            actor: User = Depends(require_permission("client.profile.view"))):
    return period_report(db, actor, request)


@router.post("/export")
def export(request: OrganizationReportRequest, db: Session = Depends(get_db),
           actor: User = Depends(require_permission("client.profile.view"))):
    if "report.export" not in effective_permissions(db, actor).permissions:
        raise AuthorizationError()
    detailed = request.detail == "detailed"
    data = period_report(db, actor, request, evidence=detailed)
    if request.format == "xlsx":
        output = spreadsheet(report_sections(data, detailed))
        media_type = XLSX_MEDIA_TYPE
    elif request.format == "pdf":
        output = pdf_report(data, detailed)
        media_type = "application/pdf"
    else:
        output = word_report(data, detailed)
        media_type = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    db.add(AuditLog(
        actor_user_id=actor.id, entity_type="Organization", entity_id=str(request.organization_id),
        action="organization.profile_report.exported", new_values_json=request.model_dump_json(),
    ))
    db.commit()
    filename = f"Organization-{request.organization_id}-{request.date_from}-{request.date_to}-{request.detail}.{request.format}"
    return StreamingResponse(output, media_type=media_type,
                             headers={"Content-Disposition": f'attachment; filename="{filename}"'})
