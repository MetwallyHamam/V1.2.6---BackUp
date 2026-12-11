"""Allocate the confirmed Alfa Scan hours to reporting months as estimates."""

from argparse import ArgumentParser
from calendar import monthrange
from datetime import date, datetime, time
import json

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.clock import as_server_time, server_now, server_timezone
from app.db.session import engine
from app.modules.clients.models import Client, ClientWorkActivity
from app.modules.clients.working_hours import MONTHLY_ALLOCATION_PREFIX
from app.modules.projects.numbering import lock_number_allocation
from app.modules.iam.models import User
from app.modules.work_assignments.models import WorkAssignment, WorkAssignmentClient
from scripts.import_alfa_scan_2026_hours import HOURS, SOURCE, YEAR

# Support, Meetings, Customization, Implementation.
MONTHLY_HOURS = (
    (2, 0, 0, 0), (3, 0, 0, 0), (4, 0, 0, 0), (6, 0, 0, 0),
    (13, 1, 1, 1), (14, 1, 1, 1), (15, 0, 1, 1), (15, 1, 1, 1),
    (15, 0, 1, 1), (16, 1, 0, 1), (17, 1, 1, 1), (5, 0, 0, 2),
)


def main() -> None:
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--actor-id", type=int, help="Existing employee who records the maintenance backfill.")
    args = parser.parse_args()
    if args.apply and args.actor_id is None:
        parser.error("--apply requires --actor-id for maintenance task attribution.")
    if engine.url.host not in {"localhost", "127.0.0.1", "::1"} or engine.url.database != "MillensysSupportHub":
        raise RuntimeError("Expected the local SupportHub SQL Server database.")
    with Session(engine) as db, db.begin():
        if db.scalar(text("SELECT version_num FROM alembic_version")) != "0308_client_working_hours":
            raise RuntimeError("Expected the working-hours database revision.")
        if args.apply:
            lock_number_allocation(db, "SupportHub.ClientWorkActivities.Schema")
        client = db.execute(select(Client.id, Client.code, Client.name).where(Client.id == 17)).one()
        if client.code != "129" or "".join(client.name.casefold().split()) != "alfascan":
            raise RuntimeError("Client 17 must be Alfa Scan.")
        table = ClientWorkActivity.__table__
        rows = db.execute(select(table).where(table.c.client_id == client.id, table.c.year == YEAR)).all()
        confirmed = {row.category: row for row in rows if row.source_key.startswith(SOURCE) and row.work_date is None}
        expected = {category: value[0] * 60 for category, value in HOURS.items()}
        if {key: row.minutes for key, row in confirmed.items()} != expected:
            raise RuntimeError("The confirmed hours differ from the expected historical totals.")
        cutoff = max(as_server_time(row.created_at).date() for row in confirmed.values())
        if cutoff.year != YEAR or cutoff.month != len(MONTHLY_HOURS):
            raise RuntimeError("The allocation schedule must end in the confirmed import month.")
        allocated = {key: sum(month[index] for month in MONTHLY_HOURS) * 60 for index, key in enumerate(HOURS)}
        if allocated != expected:
            raise RuntimeError("Monthly allocations must equal each confirmed category total.")
        existing = {row.source_key: (row.work_date, row.category, row.minutes) for row in rows
                    if row.source_key.startswith(MONTHLY_ALLOCATION_PREFIX)}
        planned = {}
        for month, hours in enumerate(MONTHLY_HOURS, 1):
            day = min(cutoff, date(YEAR, month, monthrange(YEAR, month)[1]))
            print(f"{day:%B}: {sum(hours)}h")
            for category, value in zip(HOURS, hours, strict=True):
                if value:
                    planned[f"{MONTHLY_ALLOCATION_PREFIX}alfa-scan-2026:{month:02}:{category.lower()}"] = (
                        day, category, value * 60,
                    )
        if any(planned.get(key) != value for key, value in existing.items()):
            raise RuntimeError("Existing allocations differ from the planned values.")
        if args.apply:
            actor = db.execute(select(User.id).where(
                User.id == args.actor_id, User.user_type == "EMPLOYEE", User.is_active.in_([True]),
            )).scalar_one()
            for key, (day, category, minutes) in planned.items():
                if key not in existing:
                    db.execute(table.insert().values(
                        client_id=client.id, year=YEAR, work_date=day, category=category, minutes=minutes,
                        description=f"Estimated monthly allocation of confirmed {YEAR} hours. {HOURS[category][1]}",
                        source_key=key, created_at=server_now(),
                    ))
            # Use client work assignments for maintenance records. System Maintenance runs
            # are reserved for executed infrastructure jobs such as database backups.
            for month in range(1, 5):
                key = f"{MONTHLY_ALLOCATION_PREFIX}alfa-scan-2026:{month:02}:support"
                day, _, minutes = planned[key]
                title = f"Alfa Scan historical maintenance hours — {day:%B %Y}"
                if db.scalar(select(WorkAssignment.id).join(WorkAssignmentClient).where(
                    WorkAssignmentClient.client_id == client.id, WorkAssignment.title == title,
                )) is not None:
                    continue
                task = WorkAssignment(
                    title=title, created_by_user_id=actor, assignment_type="INTERNAL_OPERATION",
                    context_json=json.dumps({"operation_type": "Maintenance", "hours_source": key}),
                    description="Historical maintenance reporting record. Hours are an estimated monthly allocation.",
                    status="COMPLETED", progress_percent=100, estimated_minutes=minutes,
                    completion_summary="Historical hours allocated for reporting.",
                    planned_start_at=datetime.combine(day, time.min, server_timezone()),
                    due_at=datetime.combine(day, time.max, server_timezone()),
                    completed_at=server_now(),
                )
                db.add(task)
                db.flush()
                db.add(WorkAssignmentClient(assignment_id=task.id, client_id=client.id, status="COMPLETED"))
    print(f"{'Saved' if args.apply else 'Previewed'} 145h, including 130h from May through {cutoff}.")


if __name__ == "__main__":
    main()
