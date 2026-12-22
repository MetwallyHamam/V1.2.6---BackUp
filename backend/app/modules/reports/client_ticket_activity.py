from collections import defaultdict
from datetime import date, datetime, time, timedelta
from io import BytesIO
from typing import Literal

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.oxml import OxmlElement
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.orm import Session

from app.api.dependencies import require_permission
from app.core.clock import as_server_time, server_timezone
from app.core.exceptions import AuthorizationError, ConflictError, NotFoundError
from app.db.session import get_db
from app.modules.clients.hierarchy import get_descendants
from app.modules.clients.models import Branch, Client
from app.modules.contracts.models import Contract
from app.modules.iam.models import AuditLog, User
from app.modules.iam.service import effective_permissions
from app.modules.reports.organization_profile import sections_pdf
from app.modules.reports.spreadsheet import XLSX_MEDIA_TYPE, spreadsheet
from app.modules.tickets.models import Ticket, TicketStatus
from app.modules.tickets.service import CHANGE_DEVELOPMENT_SOURCE, visible_ticket_query

router = APIRouter(prefix="/reports/client-ticket-activity", tags=["reports"])
COUNT_FIELDS = ("tickets", "opened", "resolved", "closed")
DOCX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


def report_data(
    db: Session, actor: User, client_id: int, date_from: date, date_to: date,
    include_sub_clients: bool, branch_id: int | None, offset: int = 0, limit: int | None = None,
) -> dict:
    if date_from.year < 1900 or date_to.year > 9998 or date_to < date_from:
        raise ConflictError("INVALID_REPORT_PERIOD", "Enter a valid start and end date.")
    access = effective_permissions(db, actor)
    if actor.user_type != "EMPLOYEE":
        raise AuthorizationError()
    root = db.get(Client, client_id)
    if root is None or (access.client_scope_ids and root.id not in access.client_scope_ids):
        raise NotFoundError("Client does not exist.")

    members = [root]
    if include_sub_clients:
        members.extend(
            child for child in get_descendants(db, client_id)
            if not access.client_scope_ids or child.id in access.client_scope_ids
        )
    client_ids = [member.id for member in members]
    if len(client_ids) > 900:
        raise ConflictError("REPORT_SCOPE_TOO_LARGE", "Select a smaller client hierarchy for this report.")
    branches = select(Branch).where(Branch.client_id.in_(client_ids))
    if access.branch_scope_ids:
        branches = branches.where(Branch.id.in_(access.branch_scope_ids))
    branch_options = list(db.scalars(branches.order_by(Branch.name, Branch.id)))
    branch_by_id = {branch.id: branch for branch in branch_options}
    if branch_id is not None and branch_id not in branch_by_id:
        raise NotFoundError("Branch is outside the selected client scope.")
    visible_branches = [branch_by_id[branch_id]] if branch_id is not None else branch_options

    start = datetime.combine(date_from, time.min, server_timezone())
    end = datetime.combine(date_to + timedelta(days=1), time.min, server_timezone())
    opened = and_(Ticket.created_at >= start, Ticket.created_at < end)
    resolved = and_(Ticket.resolved_at >= start, Ticket.resolved_at < end)
    closed = and_(Ticket.closed_at >= start, Ticket.closed_at < end)
    matching = visible_ticket_query(db, actor).where(
        Ticket.client_id.in_(client_ids),
        Ticket.source_channel != CHANGE_DEVELOPMENT_SOURCE,
        or_(opened, resolved, closed),
    )
    if branch_id is not None:
        matching = matching.where(Ticket.branch_id == branch_id)
    elif access.branch_scope_ids:
        matching = matching.where(Ticket.branch_id.in_(access.branch_scope_ids))

    counts = matching.with_only_columns(
        Ticket.client_id, Ticket.branch_id,
        func.count().label("tickets"),
        func.sum(case((opened, 1), else_=0)).label("opened"),
        func.sum(case((resolved, 1), else_=0)).label("resolved"),
        func.sum(case((closed, 1), else_=0)).label("closed"),
    ).group_by(Ticket.client_id, Ticket.branch_id)
    blank = dict.fromkeys(COUNT_FIELDS, 0)
    totals = blank.copy()
    client_counts = defaultdict(lambda: blank.copy())
    branch_counts = {}
    for row in db.execute(counts).mappings():
        branch_counts[row["client_id"], row["branch_id"]] = {key: row[key] for key in COUNT_FIELDS}
        for key in COUNT_FIELDS:
            totals[key] += row[key]
            client_counts[row["client_id"]][key] += row[key]

    names = {member.id: member.name for member in members}
    display_members = (
        [member for member in members if member.id == branch_by_id[branch_id].client_id]
        if branch_id is not None else members
    )
    by_client = [
        {"id": member.id, "name": member.name, **client_counts[member.id]}
        for member in display_members
    ]
    by_branch = [
        {"id": branch.id, "client_id": branch.client_id, "client": names[branch.client_id], "name": branch.name,
         **branch_counts.get((branch.client_id, branch.id), blank)}
        for branch in visible_branches
    ]
    by_branch.extend(
        {"id": None, "client_id": owner_id, "client": names[owner_id], "name": None, **values}
        for (owner_id, row_branch_id), values in branch_counts.items() if row_branch_id is None
    )

    details = matching.with_only_columns(
        Ticket.id, Ticket.ticket_number.label("number"), Ticket.subject, Ticket.client_id,
        Ticket.branch_id, Contract.name.label("contract_name"), Contract.contract_number,
        Ticket.priority, TicketStatus.name.label("status"), Ticket.created_at, Ticket.resolved_at,
        Ticket.closed_at, Ticket.resolution_summary.label("resolution"),
    ).outerjoin(Contract, Contract.id == Ticket.contract_id).outerjoin(
        TicketStatus, TicketStatus.id == Ticket.status_id
    ).order_by(Ticket.created_at.desc(), Ticket.id.desc())
    if limit is not None:
        details = details.offset(offset).limit(limit)
    tickets = []
    for row in db.execute(details).mappings():
        item = dict(row)
        item["client"] = names[item.pop("client_id")]
        branch = branch_by_id.get(item.pop("branch_id"))
        item["branch"] = branch.name if branch else None
        for field in ("created_at", "resolved_at", "closed_at"):
            item[field] = as_server_time(item[field]).date().isoformat() if item[field] else None
        if not item["resolved_at"] or not date_from.isoformat() <= item["resolved_at"] <= date_to.isoformat():
            item["resolution"] = None
        tickets.append(item)

    return {
        "client": root.name, "date_from": date_from, "date_to": date_to,
        "include_sub_clients": include_sub_clients, "selected_branch": branch_by_id[branch_id].name if branch_id else None,
        "totals": totals, "clients": by_client, "branches": by_branch, "tickets": tickets,
        "branch_options": [{"id": branch.id, "name": branch.name, "client": names[branch.client_id]} for branch in branch_options],
    }


def sections(data: dict):
    yield "Summary", ("Measure", "Value"), [
        ("Client", data["client"]), ("From", data["date_from"]), ("To", data["date_to"]),
        ("Scope", "Client and sub-clients" if data["include_sub_clients"] else "Client only"),
        ("Branch", data["selected_branch"] or "All branches"),
        ("Activity", "Tickets opened, resolved, or closed during the period"),
        ("Tickets with activity", data["totals"]["tickets"]), ("Opened", data["totals"]["opened"]),
        ("Resolved", data["totals"]["resolved"]), ("Closed", data["totals"]["closed"]),
    ]
    labels = ("Tickets with activity", "Opened", "Resolved", "Closed")
    yield "By client", ("Client", *labels), [
        (row["name"], *(row[key] for key in COUNT_FIELDS)) for row in data["clients"]
    ]
    yield "By branch", ("Client", "Branch", *labels), [
        (row["client"], row["name"] or "No branch", *(row[key] for key in COUNT_FIELDS))
        for row in data["branches"]
    ]
    yield "Tickets", ("Ticket", "Subject", "Client", "Branch", "Contract", "Priority", "Current status", "Opened", "Resolved", "Closed"), [
        (row["number"], row["subject"], row["client"], row["branch"],
         " / ".join(filter(None, (row["contract_name"], row["contract_number"]))),
         row["priority"], row["status"], row["created_at"], row["resolved_at"], row["closed_at"])
        for row in data["tickets"]
    ]
    yield "Resolutions", ("Ticket", "Client", "Branch", "Resolved", "Resolution"), [
        (row["number"], row["client"], row["branch"], row["resolved_at"], row["resolution"])
        for row in data["tickets"] if row["resolution"]
    ]


def word_report(title: str, tables) -> BytesIO:
    doc = Document()
    page = doc.sections[0]
    page.orientation = WD_ORIENT.LANDSCAPE
    page.page_width, page.page_height = page.page_height, page.page_width
    doc.add_heading(title, 0)
    doc.add_paragraph("The report includes tickets opened, resolved or closed during the selected dates. Status is current.")
    for heading, headers, rows in tables:
        doc.add_heading(heading, 1)
        if not rows:
            doc.add_paragraph("No records.")
            continue
        table = doc.add_table(rows=1, cols=len(headers))
        table.style = "Light Shading Accent 1"
        table.rows[0]._tr.get_or_add_trPr().append(OxmlElement("w:tblHeader"))
        for cell, label in zip(table.rows[0].cells, headers, strict=True):
            cell.text = label
        for row in rows:
            for cell, value in zip(table.add_row().cells, row, strict=True):
                cell.text = "" if value is None else ILLEGAL_CHARACTERS_RE.sub("", str(value))
    output = BytesIO()
    doc.save(output)
    output.seek(0)
    return output


@router.get("")
def preview(
    client_id: int, date_from: date, date_to: date, include_sub_clients: bool = False,
    branch_id: int | None = None, offset: int = Query(0, ge=0), limit: int = Query(25, ge=1, le=100),
    db: Session = Depends(get_db), actor: User = Depends(require_permission("client.profile.view")),
) -> dict:
    return report_data(db, actor, client_id, date_from, date_to, include_sub_clients, branch_id, offset, limit)


@router.get("/export/{format}")
def export(
    format: Literal["xlsx", "pdf", "docx"], client_id: int, date_from: date, date_to: date,
    include_sub_clients: bool = False, branch_id: int | None = None,
    db: Session = Depends(get_db), actor: User = Depends(require_permission("client.profile.view")),
) -> StreamingResponse:
    if "report.export" not in effective_permissions(db, actor).permissions:
        raise AuthorizationError()
    data = report_data(db, actor, client_id, date_from, date_to, include_sub_clients, branch_id)
    title = f"{data['client']} - Ticket activity"
    if format == "xlsx":
        output, media_type = spreadsheet(sections(data)), XLSX_MEDIA_TYPE
    elif format == "pdf":
        output, media_type = sections_pdf(title, sections(data)), "application/pdf"
    else:
        output, media_type = word_report(title, sections(data)), DOCX_MEDIA_TYPE
    db.add(AuditLog(
        actor_user_id=actor.id, entity_type="Client", entity_id=str(client_id),
        action="client.ticket_activity.exported",
        reason=f"{date_from} to {date_to}; include_sub_clients={include_sub_clients}; branch_id={branch_id}; format={format}",
    ))
    db.commit()
    filename = f"Client-{client_id}-Ticket-Activity-{date_from}-{date_to}.{format}"
    return StreamingResponse(output, media_type=media_type, headers={"Content-Disposition": f'attachment; filename="{filename}"'})
