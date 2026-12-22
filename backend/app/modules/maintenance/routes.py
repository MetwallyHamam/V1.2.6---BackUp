from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import require_permission
from app.core.clock import server_now
from app.core.config import Settings, get_settings
from app.core.exceptions import ConflictError, NotFoundError
from app.db.session import engine, get_db
from app.modules.configuration.models import SiteSetting
from app.modules.iam.models import AuditLog, User
from app.modules.maintenance.backup_settings import (
    APPLICATION_BACKUP_SETTING,
    application_backup_settings,
    browse_backup_folders,
    validate_backup_paths,
)
from app.modules.maintenance.models import MaintenanceRun, MaintenanceSchedule
from app.modules.maintenance.schemas import (
    ApplicationBackupSettings,
    BackupFolderListing,
    ManualRunWrite,
    RunRead,
    ScheduleRead,
    ScheduleWrite,
)
from app.modules.maintenance.service import BACKUP_JOB_TYPES, execute_job, next_run, queue_backup

router = APIRouter(prefix="/maintenance", tags=["system maintenance"])


def schedule_read(row: MaintenanceSchedule) -> ScheduleRead:
    return ScheduleRead.model_validate(row, from_attributes=True)


def run_read(row: MaintenanceRun) -> RunRead:
    return RunRead.model_validate(row, from_attributes=True)


@router.get("/application-backup-settings", response_model=ApplicationBackupSettings)
def get_application_backup_settings(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
    _: User = Depends(require_permission("maintenance.view")),
) -> ApplicationBackupSettings:
    return application_backup_settings(db, settings)


@router.put(
    "/application-backup-settings",
    response_model=ApplicationBackupSettings,
    dependencies=[Depends(require_permission("configuration.manage"))],
)
def update_application_backup_settings(
    data: ApplicationBackupSettings,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
    actor: User = Depends(require_permission("maintenance.manage")),
) -> ApplicationBackupSettings:
    previous = application_backup_settings(db, settings)
    configuration = validate_backup_paths(settings, data)
    row = db.get(SiteSetting, APPLICATION_BACKUP_SETTING)
    serialized = configuration.model_dump_json()
    if row is None:
        db.add(SiteSetting(key=APPLICATION_BACKUP_SETTING, value=serialized))
    else:
        row.value = serialized
    db.add(
        AuditLog(
            actor_user_id=actor.id,
            entity_type="site_setting",
            entity_id=APPLICATION_BACKUP_SETTING,
            action="maintenance.application_backup.settings_updated",
            old_values_json=previous.model_dump_json(),
            new_values_json=serialized,
        )
    )
    db.commit()
    return configuration


@router.get(
    "/application-backup-folders",
    response_model=BackupFolderListing,
    dependencies=[Depends(require_permission("configuration.manage"))],
)
def list_application_backup_folders(
    path: str | None = Query(default=None, min_length=1, max_length=1024),
    settings: Settings = Depends(get_settings),
    _: User = Depends(require_permission("maintenance.manage")),
) -> BackupFolderListing:
    return browse_backup_folders(settings, path)


@router.get("/schedules", response_model=list[ScheduleRead])
def list_schedules(db: Session = Depends(get_db), _: User = Depends(require_permission("maintenance.view"))) -> list[ScheduleRead]:
    return [schedule_read(row) for row in db.scalars(select(MaintenanceSchedule).order_by(MaintenanceSchedule.name))]


@router.post("/schedules", response_model=ScheduleRead)
def create_schedule(data: ScheduleWrite, db: Session = Depends(get_db), actor: User = Depends(require_permission("maintenance.manage"))) -> ScheduleRead:
    row = MaintenanceSchedule(**data.model_dump(exclude={"expected_version"}), created_by_user_id=actor.id)
    row.next_run_at = next_run(row)
    db.add(row); db.flush()
    db.add(AuditLog(actor_user_id=actor.id, entity_type="maintenance_schedule", entity_id=str(row.id), action="maintenance.schedule.created", new_values_json=f'{{"job_type":"{row.job_type}","enabled":{str(row.is_enabled).lower()}}}'))
    db.commit(); db.refresh(row)
    return schedule_read(row)


@router.put("/schedules/{schedule_id}", response_model=ScheduleRead)
def update_schedule(schedule_id: int, data: ScheduleWrite, db: Session = Depends(get_db), actor: User = Depends(require_permission("maintenance.manage"))) -> ScheduleRead:
    row = db.get(MaintenanceSchedule, schedule_id)
    if not row: raise NotFoundError("Maintenance schedule was not found.")
    if data.expected_version != row.version: raise ConflictError("MAINTENANCE_CONFLICT", "The schedule changed. Refresh and try again.")
    for key, value in data.model_dump(exclude={"expected_version"}).items(): setattr(row, key, value)
    row.version += 1; row.updated_at = server_now(); row.next_run_at = next_run(row)
    db.add(AuditLog(actor_user_id=actor.id, entity_type="maintenance_schedule", entity_id=str(row.id), action="maintenance.schedule.updated", new_values_json=f'{{"version":{row.version}}}'))
    db.commit(); db.refresh(row)
    return schedule_read(row)


@router.get("/runs", response_model=list[RunRead])
def list_runs(limit: int = Query(default=100, ge=1, le=500), db: Session = Depends(get_db), _: User = Depends(require_permission("maintenance.view"))) -> list[RunRead]:
    return [run_read(row) for row in db.scalars(select(MaintenanceRun).order_by(MaintenanceRun.started_at.desc()).limit(limit))]


@router.post("/run", response_model=RunRead)
def manual_run(data: ManualRunWrite, db: Session = Depends(get_db), actor: User = Depends(require_permission("maintenance.run")), settings: Settings = Depends(get_settings)) -> RunRead:
    if data.job_type in BACKUP_JOB_TYPES:
        if not settings.maintenance_scheduler_enabled:
            raise ConflictError("MAINTENANCE_SCHEDULER_DISABLED", "The maintenance worker is disabled on this server.")
        row = queue_backup(db, settings, data.job_type, data.retention_days, data.keep_last, actor_id=actor.id)
    else:
        row = execute_job(db, engine, settings, data.job_type, "MANUAL", data.retention_days, data.keep_last, actor_id=actor.id)
    db.add(AuditLog(actor_user_id=actor.id, entity_type="maintenance_run", entity_id=str(row.id), action="maintenance.run.requested" if data.job_type in BACKUP_JOB_TYPES else "maintenance.run.executed", new_values_json=f'{{"job_type":"{row.job_type}","status":"{row.status}"}}'))
    db.commit()
    return run_read(row)
