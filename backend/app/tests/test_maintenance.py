import os
from datetime import time, timedelta
from pathlib import Path
from zipfile import ZipFile
from zoneinfo import ZoneInfo

from fastapi.testclient import TestClient
from pytest import MonkeyPatch
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.core.config import Settings, get_settings
from app.modules.maintenance import service
from app.modules.maintenance.models import MaintenanceRun, MaintenanceSchedule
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



def test_application_backup_uses_saved_folders_and_creates_one_zip(
    client: TestClient, admin_headers: dict[str, str], tmp_path: Path, monkeypatch: MonkeyPatch, database: Session,
) -> None:
    left = tmp_path / "first" / "files"
    right = tmp_path / "second" / "files"
    destination = tmp_path / "backups"
    outside = tmp_path / "outside"
    for folder in (left, right, destination, outside):
        folder.mkdir(parents=True)
    (left / "left.txt").write_text("first source", encoding="utf-8")
    (right / "right.txt").write_text("second source", encoding="utf-8")
    current_settings = client.app.dependency_overrides[get_settings]()
    settings = current_settings.model_copy(update={
        "maintenance_backup_path": str(destination),
        "maintenance_backup_source_roots": f"{left},{right}",
        "maintenance_application_paths": str(left),
        "maintenance_scheduler_enabled": True,
    })
    client.app.dependency_overrides[get_settings] = lambda: settings

    url = "/api/v1/maintenance/application-backup-settings"
    browse = "/api/v1/maintenance/application-backup-folders"
    roots = client.get(browse, headers=admin_headers)
    assert roots.status_code == 200, roots.text
    assert [row["path"] for row in roots.json()["folders"]] == [str(left), str(right)]
    nested = left / "nested"
    nested.mkdir()
    listing = client.get(browse, headers=admin_headers, params={"path": str(left)})
    assert listing.status_code == 200, listing.text
    assert listing.json() == {
        "path": str(left), "parent": None, "folders": [{"name": "nested", "path": str(nested)}],
    }
    child = client.get(browse, headers=admin_headers, params={"path": str(nested)})
    assert child.json()["parent"] == str(left)
    for forbidden in (outside, left / ".." / ".." / "outside"):
        denied = client.get(browse, headers=admin_headers, params={"path": str(forbidden)})
        assert denied.status_code == 409, denied.text

    initial = client.get(url, headers=admin_headers)
    assert initial.json()["destination"] == str(destination)
    assert initial.json()["source_folders"] == [str(left)]
    assert initial.json()["use_schedule_retention"] is True
    invalid = client.put(url, headers=admin_headers, json={"destination": str(destination), "source_folders": [str(outside)]})
    assert invalid.status_code == 409, invalid.text
    body = {
        "destination": str(destination), "source_folders": [str(left), str(right)],
        "use_schedule_retention": False, "retention_days": None, "keep_last": 1, "backup_retry_limit": 2,
    }
    saved = client.put(url, headers=admin_headers, json=body)
    assert saved.status_code == 200, saved.text
    assert client.get(url, headers=admin_headers).json() == body

    run = client.post(
        "/api/v1/maintenance/run", headers=admin_headers, json={"job_type": "APPLICATION_BACKUP"},
    )
    assert run.status_code == 200, run.text
    assert run.json()["status"] == "QUEUED"
    service.run_due_jobs(database, database.get_bind(), settings)
    completed = database.get(MaintenanceRun, run.json()["id"])
    assert completed is not None and completed.status == "SUCCEEDED"
    assert completed.artifact_path is not None
    artifact = Path(completed.artifact_path)
    assert artifact.parent == destination
    assert artifact.suffix == ".zip"
    with ZipFile(artifact) as backup:
        assert backup.read("files/left.txt") == b"first source"
        assert backup.read("files-2/right.txt") == b"second source"
    assert list(destination.glob("*.zip")) == [artifact]
    old = destination / "Example-20260101-123000.bak"
    old.write_bytes(b"older backup")
    os.utime(old, (1, 1))

    def verified_backup(_engine: object, backup_settings: Settings, *, on_target=None) -> dict[str, object]:
        assert Path(backup_settings.database_backup_path) == destination
        backup = destination / "Example-20261221-123000-123456.bak"
        if on_target:
            on_target(backup)
        backup.write_bytes(b"verified backup")
        return {"filename": backup.name, "size_bytes": backup.stat().st_size}

    monkeypatch.setattr(service, "create_verified_backup", verified_backup)
    database_run = client.post(
        "/api/v1/maintenance/run", headers=admin_headers, json={"job_type": "DATABASE_BACKUP"},
    )
    assert database_run.json()["status"] == "QUEUED", database_run.text
    service.run_due_jobs(database, database.get_bind(), settings)
    completed_database = database.get(MaintenanceRun, database_run.json()["id"])
    assert completed_database is not None and completed_database.status == "SUCCEEDED"
    assert not old.exists()
    assert artifact.exists()
    assert len(list(destination.glob("*.bak"))) == 1
    assert (destination / ".supporthub-database_backup-retention.json").exists()


def test_backup_age_keeps_recent_files_and_can_also_protect_a_minimum(tmp_path: Path) -> None:
    older = tmp_path / "older.bak"
    newer = tmp_path / "newer.bak"
    recent = tmp_path / "recent.bak"
    for path in (older, newer, recent):
        path.touch()
    os.utime(older, (100, 100))
    os.utime(newer, (200, 200))
    deleted, _ = service._remove_expired([older, newer, recent], retention_days=5, keep_last=2)
    assert deleted == 1 and not older.exists() and newer.exists() and recent.exists()
    deleted, _ = service._remove_expired([newer, recent], retention_days=5, keep_last=None)
    assert deleted == 1 and not newer.exists() and recent.exists()



def test_interruption_and_failure_use_the_same_retry_limit(database: Session, monkeypatch: MonkeyPatch) -> None:
    settings = Settings()
    run = service.queue_backup(database, settings, "APPLICATION_BACKUP", 30, 7)
    run.status = "RUNNING"
    run.attempt_count = 1
    database.commit()

    def fail(*_args, **_kwargs):
        raise OSError("Backup attempt failed")

    monkeypatch.setattr(service, "_application_backup", fail)
    assert service.run_due_jobs(database, database.get_bind(), settings) == 0
    assert run.status == "RETRYING"
    assert run.attempt_count == 1

    for expected_attempt in (2, 3):
        run.retry_at = server_now() - timedelta(seconds=1)
        database.commit()
        assert service.run_due_jobs(database, database.get_bind(), settings) == 1
        assert run.attempt_count == expected_attempt

    assert run.status == "FAILED"
    assert run.retry_at is None


def test_scheduled_backup_recovers_a_completed_archive_after_interruption(
    database: Session, tmp_path: Path,
) -> None:
    settings = Settings()
    schedule = MaintenanceSchedule(
        name="Daily application backup", job_type="APPLICATION_BACKUP", frequency="DAILY",
        run_time=time(2), is_enabled=True, created_by_user_id=1,
    )
    database.add(schedule)
    database.flush()
    run = service.queue_backup(database, settings, schedule.job_type, 30, 7, schedule=schedule)
    artifact = tmp_path / "supporthub-application-20261221-020000-123456.zip"
    with ZipFile(artifact, "x") as archive:
        archive.writestr("sample.txt", "backup")
    run.status = "RUNNING"
    run.attempt_count = 1
    run.pending_artifact_path = str(artifact)
    database.commit()

    assert service.run_due_jobs(database, database.get_bind(), settings) == 0
    assert run.status == "SUCCEEDED"
    assert run.artifact_path == str(artifact)
    assert run.artifact_size_bytes == artifact.stat().st_size
    assert schedule.last_status == "SUCCEEDED"
