"""Import Alfa Scan's confirmed 2026 hours into the configured database."""

import argparse
from pathlib import Path

from alembic.config import Config
from alembic.migration import MigrationContext
from alembic.operations import Operations
from alembic.script import ScriptDirectory
from sqlalchemy import inspect, select, text
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.db.session import engine
from app.modules.clients.models import Client, ClientWorkActivity
from app.modules.projects.numbering import lock_number_allocation

YEAR = 2026
SOURCE = "historical:alfa-scan-2026:"
HOURS = {
    "SUPPORT": (125, "Tickets, assigned tasks, deployments, and investigations."),
    "MEETINGS": (5, "Meetings."),
    "CUSTOMIZATION": (6, "Report modifications and Fawry single-invoice integration changes."),
    "IMPLEMENTATION": (9, "VIP Patient and Fawry Pay by Link implementation."),
}


def import_hours(client_id: int, apply: bool) -> None:
    config = Config()
    config.set_main_option("script_location", str(Path(__file__).resolve().parents[1] / "alembic"))
    migration = ScriptDirectory.from_config(config).get_revision("0308_client_working_hours").module
    with Session(engine) as db, db.begin():
        revision = db.scalar(text("SELECT version_num FROM alembic_version"))
        if revision not in {
            "0305_handover_customizations", "0306_delivery_scope_contracts",
            "0307_delivery_coverage_requests", "0308_client_working_hours",
        }:
            raise RuntimeError(f"Unexpected database revision {revision!r}.")
        client = db.execute(select(Client.id, Client.name, Client.code).where(Client.id == client_id)).one_or_none()
        if client is None or "".join(client.name.casefold().split()) != "alfascan" or client.code != "129":
            raise RuntimeError("The supplied client ID must identify Alfa Scan with customer code 129.")
        print(f"{client.name} ({client.code}, ID {client.id}) at schema revision {revision}")
        if not apply:
            print("Preview: Support 125h, Meetings 5h, Customization 6h, Implementation 9h. Total 145h.")
            return
        lock_number_allocation(db, "SupportHub.ClientWorkActivities.Schema")
        connection = db.connection()
        if not inspect(connection).has_table(ClientWorkActivity.__tablename__):
            with Operations.context(MigrationContext.configure(connection)):
                migration.create_activity_table()

        table = ClientWorkActivity.__table__
        recorded = dict(db.execute(select(table.c.source_key, table.c.minutes).where(
            table.c.client_id == client_id, table.c.year == YEAR, table.c.source_key.startswith(SOURCE),
        )).all())
        for category, (hours, description) in HOURS.items():
            source_key = SOURCE + category.lower()
            minutes = hours * 60
            if source_key in recorded:
                if recorded[source_key] != minutes:
                    raise RuntimeError(f"The imported {category} total differs from the confirmed total.")
                continue
            db.execute(table.insert().values(
                client_id=client_id, year=YEAR, category=category, minutes=minutes,
                description=description, source_key=source_key, created_at=server_now(),
            ))
    print("Confirmed 145h of 2026 activity records in the database.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--client-id", type=int, required=True)
    parser.add_argument("--apply", action="store_true", help="Write the confirmed records. Default is preview.")
    args = parser.parse_args()
    import_hours(args.client_id, args.apply)


if __name__ == "__main__":
    main()
