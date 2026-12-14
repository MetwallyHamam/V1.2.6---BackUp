"""Replace Other root causes using evidence in ticket resolution summaries."""
import argparse
import csv
import os
import re
from collections import Counter
from pathlib import Path
from uuid import uuid4
from xml.etree import ElementTree

from sqlalchemy import delete, select, update

from app.modules.tickets.models import RootCause, Ticket, TicketRootCause

PATTERNS = {
    "001": r"\b(?:software bug|confirmed bug|known bug|code defect)\b",
    "002": r"\b(?:hardware (?:issue|failure|fault)|faulty (?:ram|power supply|cable)|failed (?:hard drive|disk|ssd))\b",
    "003": r"\b(?:network (?:issue|outage|failure|disconnection)|connection (?:was )?down|connectivity issue|packet loss|(?:vpn|internet) (?:was )?down)\b",
    "004": r"\b(?:user (?:misunderstood|misunderstanding|misunderstand)|user training issue)\b",
    "005": r"\b(?:configuration issue|misconfigur\w+|incorrect (?:configuration|settings?|ip address|port)|wrong (?:configuration|settings?|ip address|port)|adjust(?:ed)? the internet option)\b",
    "006": r"\b(?:data entry (?:issue|error)|entered (?:an? )?(?:incorrect|wrong)|incorrectly entered|duplicate data entry)\b",
    "008": r"\b(?:service (?:was |is )?(?:stopped|disabled|not running)|(?:stopped|disabled) (?:windows|pacs) service|windows service issue)\b",
    "RCA-000009": r"\b(?:migration (?:issue|failure|failed|error)|(?:caused by|due to) (?:the )?migration)\b",
    "STORAGE_DISK": r"\b(?:disk (?:space )?(?:was |is )?full|(?:low|insufficient|not enough|out of) (?:free )?(?:disk space|storage)|(?:storage|drive) (?:was |is )?full|full storage|ran out of (?:disk space|storage))\b",
    "INTEGRATION_HL7": r"\b(?:integration (?:issue|failure|error)|(?:missing|invalid|duplicate|rejected) hl7|not received hl7|hl7 (?:message )?(?:failed|error|not received)|delay in orders from his)\b",
    "DICOM_PACS": r"\b(?:(?:dicom|pacs) (?:issue|failure|association rejected)|(?:cases|studies) (?:were )?sent to nexta|zero images|0 images?|cases (?:didn't|did not|weren't) (?:get )?sent from the local hospital)\b",
    "DATABASE_SQL": r"\b(?:database (?:issue|error|connection failure|was offline)|sql (?:issue|error|timeout|deadlock)|transaction log (?:was |is )?full)\b",
    "IIS_WEB": r"\b(?:iis (?:issue|error|was down)|application pool (?:was |is )?(?:stopped|crashed)|http (?:error )?50[023])\b",
    "PERMISSION_ACCESS": r"\b(?:permission (?:issue|denied)|access denied|insufficient permissions|missing (?:access rights|permissions)|user (?:has|had) no (?:rights|permission|access))\b",
    "DATA_CORRUPTION": r"\b(?:data corruption|file corruption|corrupt(?:ed)? (?:file|database|data|images?))\b",
    "LICENSE": r"\b(?:li[cs]en[cs]e (?:(?:has |was |is )?expired|issue|error)|expired li[cs]en[cs]e|invalid li[cs]en[cs]e)\b",
    "PERFORMANCE_RESOURCE": r"\b(?:high (?:cpu|memory) usage|(?:cpu|memory) exhaustion|out of memory|resource exhaustion|performance issue)\b",
    "SERVER_AVAILABILITY": r"\b(?:power (?:outage|failure|cut)|server (?:was |is )?(?:down|offline|unreachable)|unexpected server shutdown)\b",
    "APPLICATION_CLIENT": r"\b(?:client application (?:crashed|issue|failure)|application client issue|replace milauncher and workspace\.exe)\b",
}
CAUSE = re.compile(r"(?:^|\n)\s*(?:root\s*cause|cause|reason)\s*[:=\-]\s*([^\n]+)", re.I)
NEGATIVE = re.compile(r"\b(?:no (?:issue|problem|errors?) (?:found|detected)|working normally|false alarm)\b", re.I)


def classify(summary, catalog):
    text = (summary or "").strip()
    sections = CAUSE.findall(text)
    evidence = " ".join(sections) if sections else text
    evidence = re.sub(r"[\u2018\u2019]", "'", evidence)
    if NEGATIVE.search(evidence):
        return None, "Summary reports no issue"
    matches = {
        code for code, expression in PATTERNS.items() if re.search(expression, evidence, re.I)
    }
    normalized = " ".join(evidence.casefold().split()).strip(" .")
    matches.update(code for code, cause in catalog.items()
                   if normalized and normalized in {cause.name.casefold(), (cause.name_ar or "").casefold()})
    if len(matches) == 1:
        return next(iter(matches)), "Explicit cause" if sections else "Specific summary evidence"
    return None, "Conflicting clues" if matches else "No specific cause in summary"


def migrate(db, output, apply):
    catalog = {cause.code: cause for cause in db.scalars(
        select(RootCause).where(RootCause.is_active.in_([True]), RootCause.code != "OTHER")
    )}
    other_id = db.scalar(select(RootCause.id).where(RootCause.code == "OTHER"))
    if other_id is None:
        raise RuntimeError("Could not find the Other root cause.")
    tickets = db.execute(
        select(Ticket.id, Ticket.ticket_number, Ticket.resolution_summary,
               TicketRootCause.created_by_user_id, TicketRootCause.created_at)
        .join(TicketRootCause, TicketRootCause.ticket_id == Ticket.id)
        .where(TicketRootCause.root_cause_id == other_id, Ticket.archived_at.is_(None))
        .order_by(Ticket.id)
    ).all()
    counts = Counter()
    changes = []
    with output.open("x", newline="", encoding="utf-8-sig") as file:
        writer = csv.writer(file)
        writer.writerow(("ticket_id", "ticket_number", "old_cause_id", "old_link_creator",
                         "old_link_created_at", "new_cause_id", "proposed_cause",
                         "replacement_already_linked", "reason"))
        for ticket in tickets:
            code, reason = classify(ticket.resolution_summary, catalog)
            cause = catalog.get(code)
            already_linked = False
            if cause and (cause.requires_resolution_outcome or cause.requires_permanent_fix):
                cause = None
                reason = "Cause requires additional resolution fields"
            if cause:
                already_linked = db.get(TicketRootCause, (ticket.id, cause.id)) is not None
                changes.append((ticket, cause.id, already_linked))
                counts[cause.name] += 1
            else:
                counts[reason] += 1
            writer.writerow((ticket.id, ticket.ticket_number, other_id, ticket.created_by_user_id,
                             ticket.created_at, cause.id if cause else None,
                             cause.name if cause else None, already_linked, reason))
        file.flush()
        os.fsync(file.fileno())

    print(f"Candidates: {len(tickets)}. Eligible updates: {len(changes)}.")
    for label, count in counts.most_common():
        print(f"{label}: {count}")
    print(f"Report: {output.resolve()}", flush=True)
    if not apply:
        return

    for ticket, cause_id, already_linked in changes:
        statement = delete(TicketRootCause) if already_linked else update(TicketRootCause).values(root_cause_id=cause_id)
        result = db.execute(statement.where(
            TicketRootCause.ticket_id == ticket.id, TicketRootCause.root_cause_id == other_id,
            select(Ticket.id).where(
                Ticket.id == ticket.id, Ticket.archived_at.is_(None),
                Ticket.resolution_summary == ticket.resolution_summary,
            ).exists(),
        ).execution_options(synchronize_session=False))
        if result.rowcount != 1:
            raise RuntimeError(f"Ticket {ticket.id} changed during migration.")
    db.commit()
    for ticket, cause_id, _ in changes:
        if db.get(TicketRootCause, (ticket.id, other_id)) or not db.get(TicketRootCause, (ticket.id, cause_id)):
            raise RuntimeError(f"Post-commit verification failed for ticket {ticket.id}.")
    print(f"Verified {len(changes)} committed updates.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", required=True, type=Path)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    node = ElementTree.parse(args.config).find(".//environmentVariable[@name='DATABASE_URL']")
    if node is None or not node.get("value"):
        parser.error("The IIS configuration has no DATABASE_URL value.")
    os.environ["DATABASE_URL"] = node.attrib["value"]
    os.environ["DATABASE_READ_UNCOMMITTED"] = "false"
    from app.db.session import SessionLocal

    mode = "applied" if args.apply else "preview"
    output = Path("backups") / f"ticket-root-cause-{mode}-{uuid4().hex[:10]}.csv"
    with SessionLocal() as db:
        migrate(db, output, args.apply)


if __name__ == "__main__":
    main()
