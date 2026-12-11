import sys
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))
from supporthub_runtime import load_web_config_environment

load_web_config_environment(Path(r"D:\SupportHub\Release\backend"))

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect, text

from app.db.session import engine
from scripts.backup_local_test_database import main as backup

source = "0301_visit_assignment_grants"
target = "0305_handover_customizations"
if engine.url.host not in ("localhost", "127.0.0.1", "::1") or engine.url.database != "MillensysSupportHub":
    raise RuntimeError("Expected the local MillensysSupportHub database.")
operation, backup_path = sys.argv[1:]
with engine.connect() as connection:
    revision = connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one()

if operation in ("backup", "upgrade") and revision != source:
    raise RuntimeError("Unexpected database source revision.")
if operation == "backup":
    sys.argv[1:] = [backup_path]
    backup()
elif operation == "upgrade":
    command.upgrade(Config("alembic.ini"), target)
    columns = inspect(engine).get_columns("project_handovers")
    if "customizations_json" not in {column["name"] for column in columns}:
        raise RuntimeError("Handover customization column is missing.")
elif operation == "rollback" and revision != source:
    if revision not in ("0302_page_access_permissions", "0303_call_center_assistant", "0304_call_center_tab_permissions", target):
        raise RuntimeError("Unexpected rollback revision.")
    command.downgrade(Config("alembic.ini"), source)
elif operation != "rollback":
    raise RuntimeError("Unexpected database operation.")
