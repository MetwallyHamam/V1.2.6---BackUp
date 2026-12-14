"""Assign products to unclassified tickets using recognizable names in their titles."""
import argparse
import csv
import os
import re
import unicodedata
from collections import Counter
from pathlib import Path
from uuid import uuid4
from xml.etree import ElementTree

from sqlalchemy import select, update

from app.modules.clients.models import Product
from app.modules.tickets.models import Ticket

# Catalog product codes and recognizable names found in production ticket titles.
ALIASES = {
    "1000": (
        "workspacevna", "workspace vna", "workspace", "workspavevna", "worksoacevna",
        "workspacsvna", "pacs", "mipacs", "vna", "miviewer", "autoroute", "auto route",
        "mireport", "unfound studies", "missing studies", "unfound study", "missing study",
    ),
    "2000": (
        "workstation", "workstations", "vision tools", "vtools", "miprint", "mipublisher",
        "cathview", "cath view", "mammoview", "radview", "sonopro",
    ),
    "3000": ("miclinic", "mi clinic", "milcinic", "miris", "ris", "modality worklist", "mpps"),
    "4000": ("miadmin", "mi admin"),
    "5000": ("integration", "hl7", "mibroker", "mi broker", "mirth"),
    "6000": ("his", "hospital information system"),
    "7000": ("erp", "general ledger", "fixed assets", "payroll"),
    "8000": ("mobile app", "mobile application"),
    "9000": ("mianalytics", "mi analytics"),
    "PRD-000010": ("global system",),
}


def normalize(value):
    value = unicodedata.normalize("NFKC", value or "").casefold()
    return " ".join(re.findall(r"[^\W_]+", value))


def match_title(title, aliases):
    prefix, separator, _ = title.partition("|")
    if separator:
        exact = aliases.get(normalize(prefix), set())
        if len(exact) == 1:
            return next(iter(exact)), "Explicit title prefix"
    normalized = f" {normalize(title)} "
    matches = {
        code for name, codes in aliases.items() if f" {name} " in normalized for code in codes
    }
    if matches == {"6000"} and " to his " in normalized:
        return None, "HIS mentioned as a destination"
    if len(matches) == 1:
        return next(iter(matches)), "Recognizable title phrase"
    return None, "Conflicting product clues" if matches else "No specific product clue"


def migrate(db, output, apply):
    products = {p.code: p for p in db.scalars(select(Product).where(Product.is_active.in_([True])))}
    aliases = {}
    for code, product in products.items():
        for name in (*ALIASES.get(code, ()), product.name, product.name_ar):
            if normalized := normalize(name):
                aliases.setdefault(normalized, set()).add(code)

    tickets = db.execute(
        select(Ticket.id, Ticket.ticket_number, Ticket.subject, Ticket.product_module_id)
        .where(Ticket.product_id.is_(None), Ticket.archived_at.is_(None))
        .order_by(Ticket.id)
    ).all()
    counts = Counter()
    updates = []
    with output.open("x", newline="", encoding="utf-8-sig") as file:
        writer = csv.writer(file)
        writer.writerow(("ticket_id", "ticket_number", "title", "old_product_id", "new_product_id", "proposed_product", "reason"))
        for ticket in tickets:
            code, reason = match_title(ticket.subject, aliases)
            product = products.get(code)
            if ticket.product_module_id is not None:
                product = None
                reason = "Existing module needs review"
            if product:
                updates.append((ticket, product.id))
                counts[product.name] += 1
            else:
                counts[reason] += 1
            writer.writerow((ticket.id, ticket.ticket_number, ticket.subject, None,
                             product.id if product else None, product.name if product else None, reason))
        file.flush()
        os.fsync(file.fileno())

    print(f"Candidates: {len(tickets)}. Eligible updates: {len(updates)}.")
    for label, count in counts.most_common():
        print(f"{label}: {count}")
    print(f"Report: {output.resolve()}", flush=True)
    if not apply:
        return
    for ticket, product_id in updates:
        result = db.execute(
            update(Ticket).where(
                Ticket.id == ticket.id, Ticket.product_id.is_(None),
                Ticket.product_module_id.is_(None), Ticket.archived_at.is_(None),
                Ticket.subject == ticket.subject,
            ).values(product_id=product_id, updated_at=Ticket.updated_at)
        )
        if result.rowcount != 1:
            raise RuntimeError(f"Ticket {ticket.id} changed after selection. The transaction was rolled back.")
    db.commit()
    for ticket, product_id in updates:
        if db.scalar(select(Ticket.product_id).where(Ticket.id == ticket.id)) != product_id:
            raise RuntimeError(f"Post-commit verification failed for ticket {ticket.id}.")
    print(f"Verified {len(updates)} committed updates.")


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
    output = Path("backups") / f"ticket-product-{mode}-{uuid4().hex[:10]}.csv"
    with SessionLocal() as db:
        migrate(db, output, args.apply)


if __name__ == "__main__":
    main()
