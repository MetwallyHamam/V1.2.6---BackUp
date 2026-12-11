import sys
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))

from alembic import command
from alembic.config import Config
from sqlalchemy import text

from app.db.session import engine
from app.modules.clients.working_hours import client_working_hours
from scripts.backup_local_test_database import main as backup

source = "0305_handover_customizations"
target = "0308_client_working_hours"
previous = "0307_delivery_coverage_requests"
config = Config("alembic.ini")
if engine.url.host not in ("localhost", "127.0.0.1", "::1") or engine.url.database != "MillensysSupportHub":
    raise RuntimeError("Expected the local MillensysSupportHub database.")

operation, backup_path = sys.argv[1:]
with engine.connect() as connection:
    revision = connection.scalar(text("SELECT version_num FROM alembic_version"))
    categories = dict(connection.execute(text(
        "SELECT category, SUM(minutes) FROM client_work_activities WHERE client_id=17 AND year=2026 GROUP BY category"
    )).all())
expected = {"SUPPORT": 7500, "MEETINGS": 300, "CUSTOMIZATION": 360, "IMPLEMENTATION": 540}
if categories != expected:
    raise RuntimeError("The pre-staged Alfa Scan hours do not match the confirmed totals.")
if operation in ("backup", "upgrade") and revision != source:
    raise RuntimeError("Unexpected database source revision.")
if operation == "backup":
    sys.argv[1:] = [backup_path]
    backup()
elif operation == "upgrade":
    command.upgrade(config, target)
    from sqlalchemy.orm import Session

    with Session(engine) as db:
        summary = client_working_hours(db, 17, 2026)
        if summary["total_minutes"] != 8700 or summary["categories"] != expected:
            raise RuntimeError("Alfa Scan working-hours verification failed.")
    print("Verified Alfa Scan 2026 working hours from the deployed data model: 145h.")
elif operation == "rollback" and revision != source:
    if revision == target:
        # Preserve the table that was already staged at the original revision.
        with engine.begin() as connection:
            for table, column in (("ticket_worklogs", "work_category"), ("uat_test_attempts", "work_minutes")):
                if connection.scalar(text(f"SELECT COUNT(*) FROM {table} WHERE {column} IS NOT NULL")):
                    raise RuntimeError("New effort records exist. Preserve them and roll forward.")
                connection.execute(text(f"ALTER TABLE {table} DROP COLUMN {column}"))
            connection.execute(text("UPDATE alembic_version SET version_num=:revision"), {"revision": previous})
        revision = previous
    if revision not in ("0306_delivery_scope_contracts", previous):
        raise RuntimeError("Unexpected rollback revision.")
    command.downgrade(config, source)
elif operation != "rollback":
    raise RuntimeError("Unexpected database operation.")
