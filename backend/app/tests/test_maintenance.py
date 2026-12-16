import os
from datetime import time
from pathlib import Path
from zoneinfo import ZoneInfo

from pytest import MonkeyPatch

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.core.config import Settings
from app.modules.maintenance import service
from app.modules.maintenance.models import MaintenanceSchedule
from app.modules.maintenance.service import next_run


def test_daily_weekly_and_monthly_schedule_next_run(database: Session) -> None:
    daily = MaintenanceSchedule(name="Daily logs", job_type="LOG_CLEANUP", frequency="DAILY", run_time=time(2), retention_days=30, keep_last=7, is_enabled=True, created_by_user_id=1)
    weekly = MaintenanceSchedule(name="Weekly database", job_type="DATABASE_BACKUP", frequency="WEEKLY", run_time=time(3), weekday=6, retention_days=60, keep_last=4, is_enabled=True, created_by_user_id=1)
    monthly = MaintenanceSchedule(name="Monthly application", job_type="APPLICATION_BACKUP", frequency="MONTHLY", run_time=time(4), day_of_month=1, retention_days=180, keep_last=3, is_enabled=True, created_by_user_id=1)
    assert next_run(daily) is not None
    assert next_run(weekly) is not None
    assert next_run(monthly) is not None


def test_administrator_can_create_and_update_maintenance_schedule(client: TestClient, admin_headers: dict[str, str], database: Session) -> None:
    created = client.post("/api/v1/maintenance/schedules", headers=admin_headers, json={"name":"Nightly log retention","job_type":"LOG_CLEANUP","frequency":"DAILY","run_time":"02:30:00","retention_days":45,"keep_last":10,"is_enabled":True})
    assert created.status_code == 200, created.text
    row = created.json()
    assert row["next_run_at"] is not None
    updated = client.put(f"/api/v1/maintenance/schedules/{row['id']}", headers=admin_headers, json={"name":"Nightly log retention","job_type":"LOG_CLEANUP","frequency":"DAILY","run_time":"03:00:00","retention_days":60,"keep_last":14,"is_enabled":True,"expected_version":row["version"]})
    assert updated.status_code == 200, updated.text
    assert updated.json()["retention_days"] == 60
    stored = database.scalar(select(MaintenanceSchedule).where(MaintenanceSchedule.id == row["id"]))
    assert stored is not None


def test_log_cleanup_preserves_lock_and_active_log(tmp_path: Path) -> None:
    settings = Settings(error_log_path=str(tmp_path))
    active_date = server_now().astimezone(ZoneInfo(settings.error_log_timezone)).date()
    lock = tmp_path / ".support-hub-errors.lock"
    active_log = tmp_path / f"support-hub-errors-{active_date.isoformat()}.log"
    expired_log = tmp_path / "support-hub-errors-2020-01-01.log.gz"
    for path in (lock, active_log, expired_log):
        path.touch()
        os.utime(path, (1577836800, 1577836800))

    _, _, deleted, _ = service._cleanup_logs(settings, retention_days=30, keep_last=0)

    assert deleted == 1
    assert lock.exists()
    assert active_log.exists()
    assert not expired_log.exists()


def test_verified_database_backup_keeps_success_when_retention_is_denied(
    database: Session, tmp_path: Path, monkeypatch: MonkeyPatch,
) -> None:
    settings = Settings(database_backup_path=str(tmp_path))
    backup = tmp_path / "ClientDB-20261216-183707.bak"
    protected = tmp_path / "ClientDB-20200101-000000.bak"
    removable = tmp_path / "ClientDB-20200102-000000.bak"
    unrelated = tmp_path / "AnotherDB-20200101-000000.bak"
    for path in (protected, removable, unrelated):
        path.touch()
        os.utime(path, (1577836800, 1577836800))
    backup.write_bytes(b"verified")
    monkeypatch.setattr(service, "create_verified_backup", lambda *_: {
        "filename": backup.name, "size_bytes": backup.stat().st_size,
    })
    unlink = Path.unlink

    def deny_protected(path: Path, missing_ok: bool = False) -> None:
        if path == protected:
            raise PermissionError("Access denied")
        unlink(path, missing_ok=missing_ok)

    monkeypatch.setattr(Path, "unlink", deny_protected)

    run = service.execute_job(
        database, database.get_bind(), settings, "DATABASE_BACKUP", "MANUAL", 30, 1,
    )

    assert run.status == "SUCCEEDED"
    assert run.artifact_path == backup.name
    assert run.artifact_size_bytes == backup.stat().st_size
    assert run.deleted_items == 1
    assert run.summary and "Retention skipped 1" in run.summary
    assert protected.exists()
    assert unrelated.exists()
    assert not removable.exists()
