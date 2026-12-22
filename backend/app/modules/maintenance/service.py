import json
import logging
import os
import re
import stat
import threading
import zipfile
from collections.abc import Callable
from datetime import datetime, timedelta
from pathlib import Path
from time import perf_counter
from uuid import uuid4
from zoneinfo import ZoneInfo

from sqlalchemy import select, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.core.clock import server_now
from app.core.config import Settings
from app.core.exceptions import AppError, ConflictError
from app.modules.configuration.models import SiteSetting
from app.modules.configuration.service import create_verified_backup
from app.modules.maintenance.backup_settings import (
    APPLICATION_BACKUP_SETTING,
    application_backup_settings,
    database_backup_settings,
    validate_backup_paths,
)
from app.modules.maintenance.models import MaintenanceRun, MaintenanceSchedule
from app.modules.maintenance.schemas import ApplicationBackupSettings
from app.modules.projects.numbering import lock_number_allocation

logger = logging.getLogger(__name__)
execution_lock = threading.Lock()
BACKUP_JOB_TYPES = {"DATABASE_BACKUP", "APPLICATION_BACKUP"}
JOB_TYPES = BACKUP_JOB_TYPES | {"LOG_CLEANUP"}
RETRY_DELAY = timedelta(minutes=1)


def next_run(schedule: MaintenanceSchedule, after: datetime | None = None) -> datetime | None:
    if not schedule.is_enabled:
        return None
    current = after or server_now()
    candidate = current.replace(hour=schedule.run_time.hour, minute=schedule.run_time.minute, second=0, microsecond=0)
    if schedule.frequency == "DAILY":
        if candidate <= current:
            candidate += timedelta(days=1)
    elif schedule.frequency == "WEEKLY":
        target = schedule.weekday if schedule.weekday is not None else 0
        candidate += timedelta(days=(target - candidate.weekday()) % 7)
        if candidate <= current:
            candidate += timedelta(days=7)
    else:
        target_day = schedule.day_of_month or 1
        candidate = candidate.replace(day=target_day)
        if candidate <= current:
            year = candidate.year + (1 if candidate.month == 12 else 0)
            month = 1 if candidate.month == 12 else candidate.month + 1
            candidate = candidate.replace(year=year, month=month, day=target_day)
    return candidate


def _remove_expired(files: list[Path], retention_days: int | None, keep_last: int | None) -> tuple[int, str]:
    if retention_days is None and keep_last is None:
        return 0, ""
    cutoff = server_now().timestamp() - retention_days * 86400 if retention_days is not None else None
    ordered = sorted((item for item in files if item.is_file()), key=lambda item: item.stat().st_mtime, reverse=True)
    deleted = 0
    denied = 0
    for index, item in enumerate(ordered):
        if index >= (keep_last or 0) and (cutoff is None or item.stat().st_mtime < cutoff):
            try:
                item.unlink()
            except FileNotFoundError:
                continue
            except PermissionError:
                denied += 1
                logger.warning("Maintenance retention could not remove %s: access denied", item)
            else:
                deleted += 1
    warning = f" Retention skipped {denied} expired file(s) because access was denied." if denied else ""
    return deleted, warning


def _cleanup_logs(settings: Settings, retention_days: int, keep_last: int) -> tuple[None, None, int, str]:
    root = Path(settings.error_log_path).expanduser().resolve()
    root.mkdir(parents=True, exist_ok=True)
    active_date = server_now().astimezone(ZoneInfo(settings.error_log_timezone)).date()
    active_log = f"support-hub-errors-{active_date.isoformat()}.log"
    files = [
        item for item in root.glob("support-hub-errors-*.log*")
        if item.name != active_log and re.fullmatch(r"support-hub-errors-\d{4}-\d{2}-\d{2}\.log(?:\.gz)?", item.name)
    ]
    deleted, warning = _remove_expired(files, retention_days, keep_last)
    return None, None, deleted, f"Removed {deleted} expired log file(s); retained at least {keep_last}.{warning}"


def _application_backup(
    retention_days: int | None,
    keep_last: int | None,
    configuration: ApplicationBackupSettings,
    on_target: Callable[[Path], None] | None = None,
) -> tuple[str, int, int, str]:
    root = Path(configuration.destination).resolve()
    root.mkdir(parents=True, exist_ok=True)
    sources = [Path(folder).resolve() for folder in configuration.source_folders]
    existing = [source for source in sources if source.exists() and source.is_dir()]
    if not existing:
        raise ConflictError("MAINTENANCE_SOURCE_MISSING", "No configured backend or frontend backup source exists.")
    target = (root / f"supporthub-application-{server_now().strftime('%Y%m%d-%H%M%S-%f')}.zip").resolve()
    if root not in target.parents:
        raise AppError("MAINTENANCE_PATH_INVALID", "The maintenance backup path is invalid.", 500)
    excluded_names = {"__pycache__", ".git", ".venv", "node_modules", "dist", "logs", "backups"}
    def in_source(item: Path, source: Path) -> bool:
        attributes = getattr(item.lstat(), "st_file_attributes", 0)
        if item.is_symlink() or attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT:
            return False
        resolved = item.resolve()
        return resolved.is_relative_to(source) and not resolved.is_relative_to(root)

    if on_target is not None:
        on_target(target)
    temporary = target.with_suffix(".zip.partial")
    labels: set[str] = set()
    try:
        with zipfile.ZipFile(temporary, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            for source in existing:
                base_label = source.name or "application"
                label = base_label
                suffix = 1
                while label.casefold() in labels:
                    suffix += 1
                    label = f"{base_label}-{suffix}"
                labels.add(label.casefold())
                for directory, names, filenames in os.walk(source):
                    directory_path = Path(directory)
                    names[:] = [
                        name for name in names
                        if name not in excluded_names
                        and in_source(directory_path / name, source)
                    ]
                    if not names and not filenames:
                        archive.write(directory_path, Path(label) / directory_path.relative_to(source))
                    for filename in filenames:
                        item = directory_path / filename
                        if in_source(item, source):
                            archive.write(item, Path(label) / item.relative_to(source))
        temporary.rename(target)
        size = target.stat().st_size
    except Exception:
        temporary.unlink(missing_ok=True)
        raise
    deleted, warning = _remove_expired(list(root.glob("supporthub-application-*.zip")), retention_days, keep_last)
    return str(target), size, deleted, f"Archived {len(existing)} configured application source(s).{warning}"


def _write_mirror_policy(
    root: Path,
    job_type: str,
    prefix: str,
    latest: str,
    retention_days: int | None,
    keep_last: int | None,
) -> None:
    target = root / f".supporthub-{job_type.lower()}-retention.json"
    pending = root / f".{uuid4().hex}.backup-policy.partial"
    try:
        pending.write_text(
            json.dumps({
                "prefix": prefix,
                "latest": latest,
                "retention_days": retention_days,
                "keep_last": keep_last,
            }),
            encoding="utf-8",
        )
        pending.replace(target)
    finally:
        pending.unlink(missing_ok=True)


def _finish_attempt(run: MaintenanceRun, schedule: MaintenanceSchedule | None) -> None:
    if run.status == "FAILED" and run.attempt_count <= run.retry_limit:
        run.status = "RETRYING"
        run.retry_at = server_now() + RETRY_DELAY
    if schedule:
        schedule.last_run_at = run.completed_at
        schedule.last_status = run.status
        schedule.version += 1


def _recover_published_backup(run: MaintenanceRun) -> bool:
    if not run.pending_artifact_path:
        return False
    path = Path(run.pending_artifact_path)
    try:
        size = path.stat().st_size if path.is_file() else 0
    except OSError:
        return False
    if not size:
        return False
    run.artifact_path = path.name if run.job_type == "DATABASE_BACKUP" else str(path)
    run.artifact_size_bytes = size
    run.status = "SUCCEEDED"
    run.error_message = None
    run.summary = "Recovered a completed backup after the worker was interrupted."
    return True


def execute_job(
    db: Session,
    engine: Engine,
    settings: Settings,
    job_type: str,
    trigger_type: str,
    retention_days: int,
    keep_last: int,
    schedule: MaintenanceSchedule | None = None,
    actor_id: int | None = None,
    queued_run: MaintenanceRun | None = None,
) -> MaintenanceRun:
    if job_type not in JOB_TYPES:
        raise ConflictError("MAINTENANCE_JOB_INVALID", "Unknown maintenance job type.")
    if not execution_lock.acquire(blocking=False):
        raise ConflictError("MAINTENANCE_BUSY", "Another maintenance job is already running.")
    try:
        run = queued_run or MaintenanceRun(
            schedule_id=schedule.id if schedule else None,
            job_type=job_type,
            trigger_type=trigger_type,
            initiated_by_user_id=actor_id,
            attempt_count=0,
            retry_limit=0,
        )
        run.status = "RUNNING"
        run.attempt_count += 1
        run.retry_at = None
        run.completed_at = None
        run.duration_ms = None
        run.error_message = None
        run.pending_artifact_path = None
        db.add(run)
        db.commit()
        db.refresh(run)
    except BaseException:
        execution_lock.release()
        raise

    def record_target(target: Path) -> None:
        run.pending_artifact_path = str(target)
        db.commit()

    on_target = record_target if queued_run is not None else None
    started = perf_counter()
    try:
        artifact: str | None = None
        size: int | None = None
        deleted = 0
        summary = ""
        if job_type == "LOG_CLEANUP":
            artifact, size, deleted, summary = _cleanup_logs(settings, retention_days, keep_last)
        else:
            configuration = application_backup_settings(db, settings)
            has_custom_folders = db.get(SiteSetting, APPLICATION_BACKUP_SETTING) is not None
            max_age = retention_days if configuration.use_schedule_retention else configuration.retention_days
            latest_count = keep_last if configuration.use_schedule_retention else configuration.keep_last

            if job_type == "DATABASE_BACKUP":
                db_settings = database_backup_settings(db, settings)
                result = (
                    create_verified_backup(engine, db_settings, on_target=on_target)
                    if on_target else create_verified_backup(engine, db_settings)
                )
                artifact = str(result["filename"])
                size_value = result["size_bytes"]
                if not isinstance(size_value, int):
                    raise AppError("DATABASE_BACKUP_SIZE_INVALID", "The database backup size could not be verified.", 500)
                size = size_value
                root = Path(db_settings.database_backup_path).expanduser().resolve()
                suffix = r"-\d{8}-\d{6}(?:-\d{6})?\.bak"
                prefix = re.sub(suffix + "$", "", artifact, flags=re.IGNORECASE)
                pattern = re.compile(re.escape(prefix) + suffix, re.IGNORECASE)
                matching = [item for item in root.glob("*.bak") if pattern.fullmatch(item.name)]
                deleted, warning = _remove_expired(matching, max_age, latest_count)
                summary = f"SQL Server backup created and RESTORE VERIFYONLY passed.{warning}"
            else:
                if has_custom_folders:
                    configuration = validate_backup_paths(settings, configuration)
                artifact, size, deleted, summary = _application_backup(max_age, latest_count, configuration, on_target)
            if has_custom_folders:
                assert artifact is not None
                if job_type == "APPLICATION_BACKUP":
                    root = Path(artifact).parent
                    prefix = "supporthub-application"
                try:
                    _write_mirror_policy(root, job_type, prefix, Path(artifact).name, max_age, latest_count)
                except OSError:
                    logger.exception("Could not write the backup mirror policy for run %s", run.id)
                    summary += " The mirror retention policy could not be updated."
        run.status = "SUCCEEDED"; run.artifact_path = artifact; run.artifact_size_bytes = size; run.deleted_items = deleted; run.summary = summary
    except Exception as exc:
        logger.exception("Maintenance job failed type=%s run_id=%s", job_type, run.id)
        if not _recover_published_backup(run):
            run.status = "FAILED"
            run.error_message = str(exc)[:4000]
    finally:
        try:
            run.completed_at = server_now()
            run.duration_ms = int((perf_counter() - started) * 1000)
            _finish_attempt(run, schedule)
            if schedule and queued_run is None:
                schedule.next_run_at = next_run(schedule, run.completed_at)
            db.commit()
            db.refresh(run)
        finally:
            execution_lock.release()
    return run


def queue_backup(
    db: Session,
    settings: Settings,
    job_type: str,
    retention_days: int,
    keep_last: int,
    *,
    schedule: MaintenanceSchedule | None = None,
    actor_id: int | None = None,
) -> MaintenanceRun:
    if job_type not in BACKUP_JOB_TYPES:
        raise ConflictError("MAINTENANCE_JOB_INVALID", "Only backups use the persistent queue.")
    lock_number_allocation(db, "SupportHub.MaintenanceBackupQueue")
    active = select(MaintenanceRun).where(
        MaintenanceRun.job_type == job_type,
        MaintenanceRun.request_retention_days.is_not(None),
        MaintenanceRun.status.in_(("QUEUED", "RUNNING", "RETRYING")),
    )
    if schedule is not None:
        active = active.where(MaintenanceRun.schedule_id == schedule.id)
    existing = db.scalar(active.order_by(MaintenanceRun.id).limit(1))
    if existing:
        return existing
    run = MaintenanceRun(
        schedule_id=schedule.id if schedule else None,
        initiated_by_user_id=actor_id,
        job_type=job_type,
        trigger_type="SCHEDULED" if schedule else "MANUAL",
        status="QUEUED",
        attempt_count=0,
        retry_limit=application_backup_settings(db, settings).backup_retry_limit,
        request_retention_days=retention_days,
        request_keep_last=keep_last,
    )
    db.add(run)
    db.flush()
    return run


def _recover_interrupted_backups(db: Session) -> None:
    # The caller owns the database session lock. No other scheduler can still own these attempts.
    running = db.scalars(select(MaintenanceRun).where(
        MaintenanceRun.job_type.in_(BACKUP_JOB_TYPES),
        MaintenanceRun.status == "RUNNING",
    )).all()
    for run in running:
        run.completed_at = server_now()
        if not _recover_published_backup(run):
            run.status = "FAILED"
            run.error_message = "Backup worker stopped before a completed backup was recorded."
        if run.attempt_count:
            schedule = db.get(MaintenanceSchedule, run.schedule_id) if run.schedule_id else None
            _finish_attempt(run, schedule)
        else:
            # History from releases that did not persist retry information is closed without guessing its policy.
            run.status = "FAILED"
    db.commit()


def run_due_jobs(db: Session, engine: Engine, settings: Settings) -> int:
    _recover_interrupted_backups(db)
    now = server_now()
    due = list(db.scalars(select(MaintenanceSchedule).where(
        MaintenanceSchedule.is_enabled.in_([True]),
        MaintenanceSchedule.next_run_at <= now,
    ).order_by(MaintenanceSchedule.next_run_at).limit(5)))
    for schedule in due:
        if schedule.job_type in BACKUP_JOB_TYPES:
            queue_backup(db, settings, schedule.job_type, schedule.retention_days, schedule.keep_last, schedule=schedule)
            schedule.next_run_at = next_run(schedule, now)
            db.commit()
        else:
            execute_job(db, engine, settings, schedule.job_type, "SCHEDULED", schedule.retention_days, schedule.keep_last, schedule=schedule)

    pending = db.scalars(select(MaintenanceRun).where(
        MaintenanceRun.job_type.in_(BACKUP_JOB_TYPES),
        MaintenanceRun.status.in_(("QUEUED", "RETRYING")),
        (MaintenanceRun.retry_at.is_(None) | (MaintenanceRun.retry_at <= now)),
    ).order_by(MaintenanceRun.id).limit(5)).all()
    for run in pending:
        schedule = db.get(MaintenanceSchedule, run.schedule_id) if run.schedule_id else None
        if run.trigger_type == "SCHEDULED" and (schedule is None or not schedule.is_enabled):
            run.status = "CANCELLED"
            run.retry_at = None
            run.completed_at = server_now()
            run.summary = "The backup schedule was disabled or removed."
            db.commit()
            continue
        execute_job(
            db, engine, settings, run.job_type, run.trigger_type,
            run.request_retention_days or 30, run.request_keep_last or 7,
            schedule=schedule, queued_run=run,
        )
    return len(pending)


def acquire_scheduler_lock(db: Session) -> bool:
    if db.bind is None or db.bind.dialect.name != "mssql":
        return True
    result = db.execute(text("SET NOCOUNT ON; DECLARE @r int; EXEC @r=sys.sp_getapplock @Resource='MillensysSupportHub.Maintenance', @LockMode='Exclusive', @LockOwner='Session', @LockTimeout=0; SET NOCOUNT OFF; SELECT @r;")).scalar_one()
    return int(result) >= 0


def release_scheduler_lock(db: Session) -> None:
    if db.bind is not None and db.bind.dialect.name == "mssql":
        db.execute(text("EXEC sys.sp_releaseapplock @Resource='MillensysSupportHub.Maintenance', @LockOwner='Session'; SET NOCOUNT OFF;"))
