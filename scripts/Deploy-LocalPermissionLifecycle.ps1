$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$release = (Resolve-Path -LiteralPath 'D:\SupportHub\Release').Path
if ($release -ne 'D:\SupportHub\Release') { throw 'Unexpected release location.' }
$backend = Join-Path $release 'backend'
$frontend = Join-Path $release 'frontend'
$backups = Join-Path $release 'backups'
$runtime = Join-Path $backend 'runtime'
$dbBackupRoot = 'D:\SupportHub\DB'
$backendSource = Join-Path $workspace 'backend'
$runtimeSource = Join-Path $backendSource 'dist-iis-permission-lifecycle\SupportHubBackend'
$frontendSource = Join-Path $workspace 'frontend\dist-iis-permission-lifecycle'
$migrationDirectory = Join-Path $backend 'alembic\versions'
$previousRevision = '0299_internal_projects'
$targetRevision = '0301_visit_assignment_grants'
$revisions = @(
    '0296_project_templates',
    '0297_project_wizard_drafts',
    '0298_project_delivery_scopes',
    $previousRevision,
    '0300_ticket_report_actions',
    $targetRevision
)
$stamp = Get-Date -Format 'yyyyMMdd-HHmmssfff'
$runtimeStage = "$runtime.stage-permissions-$stamp"
$runtimeBackup = "$runtime.pre-permissions-$stamp"
$frontendIndex = Join-Path $frontend 'index.html'
$indexStage = "$frontendIndex.permissions-$stamp.stage"
$indexBackup = Join-Path $backups "index.pre-permissions-$stamp.html"
$dbBackup = Join-Path $dbBackupRoot "MillensysSupportHub_pre_permissions_$stamp.bak"
$appcmd = Join-Path $env:windir 'System32\inetsrv\appcmd.exe'
$base = 'http://localhost/SupportHub/'
$healthUrl = "${base}backend/api/v1/health/database"

function Invoke-BackendSource {
    Push-Location -LiteralPath $backendSource
    try {
        & '.\.venv\Scripts\python.exe' @args
        if ($LASTEXITCODE -ne 0) { throw 'Local database operation failed.' }
    } finally {
        Pop-Location
    }
}

function Set-BackendPool([string]$Action) {
    & $appcmd $Action apppool '/apppool.name:SupportHubBackEnd'
    if ($LASTEXITCODE -ne 0) { throw "Could not $Action the local backend pool." }
}

function Copy-Build([string]$Source, [string]$Destination) {
    & robocopy $Source $Destination /E /R:2 /W:1 /NFL /NDL /NJH /NJS /NP
    if ($LASTEXITCODE -ge 8) { throw "Copy failed for $Source." }
}

function Move-Runtime([string]$Source, [string]$Destination) {
    if (Test-Path -LiteralPath $Destination) { throw "Destination already exists: $Destination" }
    for ($attempt = 1; $attempt -le 15; $attempt++) {
        try {
            [IO.Directory]::Move($Source, $Destination)
            return
        } catch {
            if ($attempt -eq 15) { throw }
            Start-Sleep -Seconds 1
        }
    }
}

foreach ($path in @($release, $backend, $frontend, $backups, $runtime, $dbBackupRoot, $migrationDirectory)) {
    if ((Get-Item -LiteralPath $path).Attributes -band [IO.FileAttributes]::ReparsePoint) {
        throw "Unexpected linked directory: $path"
    }
}
$health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 25
if ($health.schema -ne 'compatible' -or $health.revision -ne $previousRevision) {
    throw "Expected a healthy $previousRevision database before deployment."
}
$newIndex = Join-Path $frontendSource 'index.html'
$entry = [regex]::Match((Get-Content -LiteralPath $newIndex -Raw), '/SupportHub/assets/index-[\w-]+\.js').Value
$assets = Join-Path $frontendSource 'assets'
$profiles = @(Get-ChildItem -LiteralPath $assets -Filter 'ProfilesPage-*.js')
$catalog = @(Get-ChildItem -LiteralPath $assets -Filter 'permissionUsage.generated-*.js')
if (!$entry -or $profiles.Count -ne 1 -or $catalog.Count -ne 1 -or
    !(Test-Path -LiteralPath (Join-Path $runtimeSource 'SupportHubBackend.exe'))) {
    throw 'Missing release build files.'
}
if (Test-Path -LiteralPath $dbBackup) { throw 'Database backup already exists.' }
$bootstrap = @'
from pathlib import Path
from supporthub_runtime import load_web_config_environment
load_web_config_environment(Path(r'D:\SupportHub\Release\backend'))
from app.db.session import engine
if engine.url.host not in ("localhost", "127.0.0.1", "::1") or engine.url.database != "MillensysSupportHub":
    raise RuntimeError("Expected the local MillensysSupportHub SQL Server database.")
'@
$backupCode = $bootstrap + @'

from scripts.backup_local_test_database import main
main()
'@
$migrationCode = $bootstrap + @'

import sys
from alembic import command
from alembic.config import Config
from sqlalchemy import select, text
with engine.connect() as connection:
    revision = connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
if sys.argv[1] == "upgrade":
    if revision != "0299_internal_projects":
        raise RuntimeError("Unexpected source revision.")
    command.upgrade(Config("alembic.ini"), "0301_visit_assignment_grants")
    from app.modules.iam.models import Permission, ProfilePermission
    with engine.connect() as connection:
        def profile_ids(code):
            return set(connection.scalars(
                select(ProfilePermission.profile_id)
                .join(Permission, ProfilePermission.permission_id == Permission.id)
                .where(Permission.code == code)
            ))
        export_profiles = profile_ids("report.export")
        schedulers = profile_ids("visit.schedule")
        if not (
            export_profiles <= profile_ids("ticket_report.publish")
            and export_profiles <= profile_ids("ticket_report.share.manage")
            and schedulers <= profile_ids("visit.assign")
        ):
            raise RuntimeError("Existing report or scheduling profile grants were not preserved.")
        print(f"Verified migrated grants for {len(export_profiles)} report profiles and {len(schedulers)} scheduler profiles.")
elif revision in {"0300_ticket_report_actions", "0301_visit_assignment_grants"}:
    command.downgrade(Config("alembic.ini"), "0299_internal_projects")
elif revision != "0299_internal_projects":
    raise RuntimeError("Unexpected rollback source revision.")
'@

Copy-Build $runtimeSource $runtimeStage
Copy-Build $assets (Join-Path $frontend 'assets')
Copy-Item -LiteralPath $newIndex -Destination $indexStage
Invoke-BackendSource -c $backupCode $dbBackup

$poolStopped = $false
$runtimeMoved = $false
$migrationAttempted = $false
$indexSwapped = $false
try {
    Set-BackendPool 'stop'
    $poolStopped = $true
    $migrationAttempted = $true
    Invoke-BackendSource -c $migrationCode 'upgrade'
    Move-Runtime $runtime $runtimeBackup
    $runtimeMoved = $true
    Move-Runtime $runtimeStage $runtime
    Set-BackendPool 'start'
    $poolStopped = $false

    $health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 55
    if ($health.schema -ne 'compatible' -or $health.revision -ne $targetRevision) {
        throw 'The new backend did not report the target database revision.'
    }
    [IO.File]::Replace($indexStage, $frontendIndex, $indexBackup)
    $indexSwapped = $true
    $page = Invoke-WebRequest -Uri "${base}?deploy=$stamp" -TimeoutSec 15
    $main = Invoke-WebRequest -Uri "http://localhost$entry" -TimeoutSec 15
    $ui = Invoke-WebRequest -Uri "${base}assets/$($profiles[0].Name)" -TimeoutSec 15
    $data = Invoke-WebRequest -Uri "${base}assets/$($catalog[0].Name)" -TimeoutSec 15
    if (!$page.Content.Contains($entry) -or !$main.Content.Contains($profiles[0].Name) -or
        !$ui.Content.Contains($catalog[0].Name) -or !$data.Content.Contains('ticket_report.share.manage') -or
        !$data.Content.Contains('visit.assign')) {
        throw 'The permission catalog did not verify over local IIS.'
    }
    foreach ($revision in $revisions) {
        Copy-Item -LiteralPath (Join-Path $backendSource "alembic\versions\$revision.py") -Destination $migrationDirectory
    }
} catch {
    if ($indexSwapped) { Copy-Item -LiteralPath $indexBackup -Destination $frontendIndex -Force }
    if (!$poolStopped) { Set-BackendPool 'stop' }
    if ($migrationAttempted) { Invoke-BackendSource -c $migrationCode 'rollback' }
    if ($runtimeMoved) {
        if (Test-Path -LiteralPath $runtime) { Move-Runtime $runtime "$runtime.failed-permissions-$stamp" }
        Move-Runtime $runtimeBackup $runtime
    }
    Set-BackendPool 'start'
    throw
}
Write-Output "Verified local database revision $targetRevision and frontend $entry."
Write-Output "Verified database backup: $dbBackup"
Write-Output "Rollback files: $runtimeBackup and $indexBackup"
