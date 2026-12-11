"""Fill missing contact fields and insert unmatched people from a local export."""

import argparse
import csv
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

from openpyxl import load_workbook
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.db.session import engine
from app.modules.clients.models import Client, Contact, ContactClientLink


def clean(value):
    return "" if value is None else str(value).strip()


def key(value):
    return " ".join(unicodedata.normalize("NFKC", clean(value)).casefold().split())


def phone_key(value):
    digits = "".join(re.findall(r"\d", clean(value)))
    return digits if len(digits) >= 7 else ""


def identities(name, email, phone):
    return {(field, value) for field, value in (
        ("name", key(name)), ("email", key(email)), ("phone", phone_key(phone))
    ) if value}


def run(path, report, apply, selected_rows=None):
    url = engine.url
    if url.host not in {"localhost", "127.0.0.1", "::1"} or url.database != "MillensysSupportHub":
        raise RuntimeError("Expected the local MillensysSupportHub database.")
    workbook = load_workbook(path, read_only=True)
    rows = workbook["Sheet1"].values
    headers = next(rows)
    with Session(engine.execution_options(isolation_level="SERIALIZABLE")) as db:
        unique_email_enforced = db.execute(text("""
            SELECT COUNT(*) FROM sys.indexes
            WHERE object_id = OBJECT_ID('dbo.contacts')
              AND is_unique_constraint = 1 AND is_disabled = 0
        """)).scalar_one() > 0
        clients = list(db.scalars(select(Client)))
        names = defaultdict(set)
        codes = {key(client.code): client.id for client in clients}
        for client in clients:
            names[key(client.name)].add(client.id)
        contacts = {contact.id: contact for contact in db.scalars(select(Contact))}
        index = defaultdict(set)
        scopes = defaultdict(set)
        for contact in contacts.values():
            scopes[contact.id].add(contact.client_id)
        for contact_id, client_id in db.execute(select(ContactClientLink.contact_id, ContactClientLink.client_id)):
            scopes[contact_id].add(client_id)
        for contact in contacts.values():
            for client_id in scopes[contact.id]:
                for identity in identities(contact.full_name, contact.email, contact.phone_number):
                    index[client_id, identity].add(contact.id)

        pending = []
        outcomes = []
        source_counts = Counter()
        for line, values in enumerate(rows, 2):
            row = dict(zip(headers, values))
            org = clean(row["Organization->Name"])
            name = clean(row["Full name"])
            if not any(value is not None for value in values):
                continue
            if key(row["Obsolete"]) in {"yes", "true", "1", "obsolete"} or key(row["Status"]) in {"inactive", "obsolete", "disabled"}:
                outcomes.append((line, "inactive_source", "", ""))
                continue
            matches = names[key(org)]
            code_match = codes.get(key(row["Organization->Code"]))
            if len(matches) != 1 or (code_match and code_match not in matches):
                outcomes.append((line, "unresolved_client", "", ""))
                continue
            client_id = next(iter(matches))
            email = clean(row["Email"])
            phone, mobile = (clean(row[field]) for field in ("Phone", "Mobile phone"))
            numbers = [value for value in (mobile, phone) if phone_key(value)]
            fields = {
                "email": email if len(email) <= 320 and re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email) else "",
                "phone_number": (numbers[0] if numbers and len(numbers[0]) <= 50 else ""),
                "job_title": clean(row["Function"])[:150],
            }
            if not name or len(name) > 200:
                outcomes.append((line, "invalid_name", "", ""))
                continue
            keys = identities(name, fields["email"], numbers[0] if numbers else "")
            if len(numbers) > 1:
                keys.add(("phone", phone_key(numbers[1])))
            for identity in keys:
                source_counts[client_id, identity] += 1
            pending.append((line, client_id, name, fields, keys))

        plan = []
        matched_rows = Counter()
        for line, client_id, name, fields, keys in pending:
            candidates = set().union(*(index[client_id, identity] for identity in keys))
            if len(candidates) > 1 or any(source_counts[client_id, identity] > 1 for identity in keys):
                outcomes.append((line, "ambiguous_identity", "", ""))
                continue
            contact_id = next(iter(candidates), None)
            if contact_id is not None:
                matched_rows[contact_id] += 1
            plan.append((line, client_id, name, fields, contact_id))

        null_email_clients = {contact.client_id for contact in contacts.values() if contact.email is None}
        expected = []
        for line, client_id, name, fields, contact_id in plan:
            if selected_rows and line not in selected_rows:
                continue
            contact = contacts.get(contact_id)
            if contact is not None:
                if matched_rows[contact_id] > 1 or key(contact.full_name) != key(name) or not contact.is_active:
                    outcomes.append((line, "review_existing_match", contact_id, ""))
                    continue
                if fields["email"] and contact.email and key(fields["email"]) != key(contact.email):
                    outcomes.append((line, "review_conflicting_email", contact_id, ""))
                    continue
                changes = {field: value for field, value in fields.items() if value and not clean(getattr(contact, field))}
                if changes.get("email") and index[contact.client_id, ("email", key(changes["email"]))] - {contact_id}:
                    outcomes.append((line, "review_email_collision", contact_id, ""))
                    continue
                had_null_email = contact.email is None
                if apply:
                    for field, value in changes.items():
                        setattr(contact, field, value)
                    if changes:
                        expected.append((contact, changes))
                if changes.get("email"):
                    if had_null_email:
                        null_email_clients.discard(contact.client_id)
                    index[contact.client_id, ("email", key(changes["email"]))].add(contact.id)
                outcomes.append((line, "update" if changes else "unchanged", contact_id, ",".join(changes)))
            else:
                if unique_email_enforced and not fields["email"] and client_id in null_email_clients:
                    outcomes.append((line, "review_null_email_constraint", "", ""))
                    continue
                if not fields["email"]:
                    null_email_clients.add(client_id)
                if apply:
                    contact = Contact(client_id=client_id, full_name=name, **{
                        field: value or None for field, value in fields.items()
                    })
                    db.add(contact)
                    db.flush()
                    contact.code = f"CON-{contact.id:06d}"
                    expected.append((contact, {"full_name": name, **{field: value or None for field, value in fields.items()}}))
                outcomes.append((line, "insert", contact.id if contact is not None else "", ""))
        if apply:
            db.flush()
            for contact, values in expected:
                db.refresh(contact, attribute_names=list(values))
                if any(getattr(contact, field) != value for field, value in values.items()):
                    raise RuntimeError(f"Stored contact values did not round-trip for contact {contact.id}.")
        with report.open("x", newline="", encoding="utf-8") as output:
            writer = csv.writer(output)
            writer.writerow(("excel_row", "result", "contact_id", "filled_fields"))
            writer.writerows(sorted(row for row in outcomes if not selected_rows or row[0] in selected_rows))
        if apply:
            db.commit()
        print(dict(Counter(row[1] for row in outcomes if not selected_rows or row[0] in selected_rows)))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("workbook", type=Path)
    parser.add_argument("report", type=Path)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--row", type=int, action="append")
    args = parser.parse_args()
    run(args.workbook, args.report, args.apply, args.row)
