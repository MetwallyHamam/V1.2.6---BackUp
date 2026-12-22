import stat
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.exceptions import ConflictError
from app.modules.configuration.models import SiteSetting
from app.modules.maintenance.schemas import (
    ApplicationBackupSettings,
    BackupFolderEntry,
    BackupFolderListing,
)

APPLICATION_BACKUP_SETTING = "maintenance.application_backup"


def allowed_directory(raw: str, roots: list[Path], kind: str) -> Path:
    path = Path(raw)
    if not path.is_absolute():
        raise ConflictError("MAINTENANCE_PATH_INVALID", f"Enter an absolute server path for the {kind}.")
    if ".." not in path.parts:
        for root in roots:
            if not path.is_relative_to(root):
                continue
            try:
                current = root
                for part in path.relative_to(root).parts:
                    current /= part
                    info = current.lstat()
                    attributes = getattr(info, "st_file_attributes", 0)
                    if not stat.S_ISDIR(info.st_mode) or attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT:
                        break
                else:
                    resolved = current.resolve(strict=True)
                    if resolved.is_relative_to(root) and resolved.is_dir():
                        return resolved
            except (OSError, ValueError):
                continue
    raise ConflictError(
        "MAINTENANCE_PATH_UNAVAILABLE",
        f"The {kind} must be an existing directory under an approved root and accessible to MIHUB.",
    )


def _configured_paths(config: str) -> list[Path]:
    return [Path(item.strip()).expanduser().resolve() for item in config.split(",") if item.strip()]


def _source_roots(settings: Settings) -> list[Path]:
    return _configured_paths(settings.maintenance_backup_source_roots or settings.maintenance_application_paths)


def browse_backup_folders(settings: Settings, path: str | None) -> BackupFolderListing:
    roots = list(dict.fromkeys(_source_roots(settings)))
    current = allowed_directory(path, roots, "source folder") if path is not None else None
    if current is None:
        return BackupFolderListing(
            path=None,
            parent=None,
            folders=[BackupFolderEntry(name=str(root), path=str(root)) for root in roots if root.is_dir()],
        )

    parent = current.parent
    folders: list[BackupFolderEntry] = []
    try:
        for child in current.iterdir():
            try:
                info = child.lstat()
            except (FileNotFoundError, PermissionError):
                continue
            if not stat.S_ISDIR(info.st_mode) or getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT:
                continue
            resolved = child.resolve()
            if resolved.parent == current:
                folders.append(BackupFolderEntry(name=child.name, path=str(resolved)))
    except OSError as exc:
        raise ConflictError("MAINTENANCE_FOLDER_UNREADABLE", "MIHUB cannot list this folder.") from exc

    return BackupFolderListing(
        path=str(current),
        parent=str(parent) if parent != current and any(parent.is_relative_to(root) for root in roots) else None,
        folders=sorted(folders, key=lambda folder: folder.name.casefold()),
    )


def application_backup_settings(db: Session, settings: Settings) -> ApplicationBackupSettings:
    configured = db.get(SiteSetting, APPLICATION_BACKUP_SETTING)
    if configured:
        return ApplicationBackupSettings.model_validate_json(configured.value)
    return ApplicationBackupSettings(
        destination=str(Path(settings.maintenance_backup_path).expanduser().resolve()),
        source_folders=[str(path) for path in _configured_paths(settings.maintenance_application_paths)],
    )


def _approved_destination(settings: Settings, path: str) -> Path:
    roots = [
        Path(settings.maintenance_backup_path).expanduser().resolve(),
        Path(settings.database_backup_path).expanduser().resolve(),
        *_configured_paths(settings.maintenance_backup_destination_roots),
    ]
    return allowed_directory(path, roots, "backup destination")


def validate_backup_paths(settings: Settings, draft: ApplicationBackupSettings) -> ApplicationBackupSettings:
    source_roots = _source_roots(settings)

    destination = _approved_destination(settings, draft.destination)
    sources = list(dict.fromkeys(
        allowed_directory(folder, source_roots, "source folder") for folder in draft.source_folders
    ))
    if any(source.is_relative_to(destination) for source in sources):
        raise ConflictError("MAINTENANCE_PATH_OVERLAP", "A source folder cannot be inside the backup destination.")
    return draft.model_copy(update={
        "destination": str(destination),
        "source_folders": [str(source) for source in sources],
    })


def database_backup_settings(db: Session, settings: Settings) -> Settings:
    configured = db.get(SiteSetting, APPLICATION_BACKUP_SETTING)
    if configured is None:
        return settings
    backup = ApplicationBackupSettings.model_validate_json(configured.value)
    destination = _approved_destination(settings, backup.destination)
    return settings.model_copy(update={"database_backup_path": str(destination)})



