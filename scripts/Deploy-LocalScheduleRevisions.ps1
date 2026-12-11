param([ValidateSet('dist-iis-schedule-revisions', 'dist-iis-project-register', 'dist-iis-handover-permissions', 'dist-iis-project-redesign', 'dist-iis-intake-resubmit', 'dist-iis-project-delivery', 'dist-iis-project-branches', 'dist-iis-delivery-scopes-0298', 'dist-iis-internal-projects-0299', 'dist-iis-wizard-departments-0299', 'dist-iis-project-effort', 'dist-iis-ticket-export', 'dist-iis-unassigned-excel', 'dist-iis-excel-speed', 'dist-iis-ticket-routing-permissions', 'dist-iis-home-snapshot', 'dist-iis-admin-workspace', 'dist-iis-selector-loop')][string]$BuildDirectory = 'dist-iis-schedule-revisions')
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath 'D:\SupportHub\Release').Path
if ($root -ne 'D:\SupportHub\Release') { throw "Unexpected release root: $root" }
$workspace = Split-Path -Parent $PSScriptRoot
$frontendBuild = switch ($BuildDirectory) {
    'dist-iis-excel-speed' { 'dist-iis-unassigned-excel' }
    'dist-iis-home-snapshot' { 'dist-iis-ticket-routing-permissions' }
    'dist-iis-selector-loop' { 'dist-iis-admin-workspace' }
    default { $BuildDirectory }
}
$frontendSource = Join-Path $workspace "frontend\$frontendBuild"
$runtimeSource = Join-Path $workspace "backend\$BuildDirectory\SupportHubBackend"
$frontend = Join-Path $root 'frontend'
$runtime = Join-Path $root 'backend\runtime'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$frontendBackup = "$frontend.pre-schedule-revisions-$stamp"
$runtimeBackup = "$runtime.pre-schedule-revisions-$stamp"
$frontendStage = "$frontend.stage-$stamp"
$runtimeStage = "$runtime.stage-$stamp"
$appcmd = Join-Path $env:windir 'System32\inetsrv\appcmd.exe'
$backendOnly = $BuildDirectory -eq 'dist-iis-selector-loop'
$pools = if ($backendOnly) { @('SupportHubBackEnd') } else { @('SupportHubFrontEnd', 'SupportHubBackEnd') }
$upgradeDrafts = $BuildDirectory -eq 'dist-iis-project-delivery'
$upgradeInternalProjects = $BuildDirectory -eq 'dist-iis-internal-projects-0299'
$refreshWizardDepartments = $BuildDirectory -eq 'dist-iis-wizard-departments-0299'
$deployProjectEffort = $BuildDirectory -eq 'dist-iis-project-effort'
$deployTicketRouting = $frontendBuild -eq 'dist-iis-ticket-routing-permissions'
$deployAdminWorkspace = $BuildDirectory -eq 'dist-iis-admin-workspace'
$deployTicketExport = $BuildDirectory -in @('dist-iis-ticket-export', 'dist-iis-unassigned-excel', 'dist-iis-excel-speed')
$migrationApplied = $false
$databaseBackup = "D:\SupportHub\DB\MillensysSupportHub_pre_0297_$stamp.bak"
if ($upgradeInternalProjects) { $databaseBackup = "D:\SupportHub\DB\MillensysSupportHub_pre_0299_$stamp.bak" }
$backendSource = Join-Path $workspace 'backend'

function Invoke-BackendPython {
    Push-Location -LiteralPath $backendSource
    try {
        & '.\.venv\Scripts\python.exe' @args
        if ($LASTEXITCODE -ne 0) { throw "Backend maintenance command failed." }
    } finally {
        Pop-Location
    }
}

function Set-Pool([string]$Action, [string]$Pool) {
    & $appcmd $Action apppool "/apppool.name:$Pool"
    if ($LASTEXITCODE -ne 0) { throw "Could not $Action IIS pool $Pool." }
}

function Copy-Build([string]$Source, [string]$Destination) {
    & robocopy $Source $Destination /E /R:2 /W:1 /NFL /NDL /NJH /NJS /NP
    if ($LASTEXITCODE -ge 8) { throw "Build copy failed: $Source" }
}

function Move-Build([string]$Source, [string]$Destination) {
    for ($attempt = 1; $attempt -le 15; $attempt++) {
        if (Test-Path -LiteralPath $Destination) { throw "Build destination already exists: $Destination" }
        try {
            [System.IO.Directory]::Move($Source, $Destination)
            return
        } catch {
            if ($attempt -eq 15 -or !(Test-Path -LiteralPath $Source) -or
                (Test-Path -LiteralPath $Destination)) { throw }
            Start-Sleep -Seconds 1
        }
    }
}

foreach ($path in @($frontend, $runtime, (Split-Path -Parent $runtime))) {
    $item = Get-Item -LiteralPath $path
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unexpected linked path: $path" }
}
foreach ($file in @("$frontendSource\index.html", "$runtimeSource\SupportHubBackend.exe", "$runtimeSource\_internal")) {
    if (!(Test-Path -LiteralPath $file)) { throw "Missing build output: $file" }
}
if ($refreshWizardDepartments -or $deployProjectEffort -or $deployTicketExport -or $deployTicketRouting -or $deployAdminWorkspace -or $backendOnly) {
    $currentDatabase = Invoke-RestMethod -Uri 'http://localhost/SupportHub/backend/api/v1/health/database' -TimeoutSec 25
    if ($currentDatabase.schema -ne 'compatible' -or $currentDatabase.revision -ne '0299_internal_projects') {
        throw 'This deployment requires an existing compatible 0299 database.'
    }
}
if (!$backendOnly) {
    Copy-Build $frontendSource $frontendStage
    if ($deployTicketExport -or $deployTicketRouting -or $deployAdminWorkspace) { Copy-Build "$frontend\assets" "$frontendStage\assets"; Copy-Build "$frontendSource\assets" "$frontendStage\assets" }
    Copy-Item -LiteralPath "$frontend\web.config" -Destination "$frontendStage\web.config" -Force
}
Copy-Build $runtimeSource $runtimeStage

try {
    foreach ($pool in $pools) { Set-Pool 'stop' $pool }
    if ($upgradeDrafts) {
        Invoke-BackendPython -c "from app.db.session import engine; from sqlalchemy import text; assert engine.url.host in ('localhost','127.0.0.1','::1') and engine.url.database=='MillensysSupportHub'; connection=engine.connect(); assert connection.execute(text('SELECT version_num FROM alembic_version')).scalar_one()=='0296_project_templates'; connection.close()"
        if (Test-Path -LiteralPath $databaseBackup) { throw 'Database backup path already exists.' }
        Invoke-BackendPython -m scripts.backup_local_test_database $databaseBackup
        Invoke-BackendPython -m alembic upgrade 0297_project_wizard_drafts
        $migrationApplied = $true
        Invoke-BackendPython -m scripts.seed_local_delivery_workspaces
    }
    if ($upgradeInternalProjects) {
        Invoke-BackendPython -c "from app.db.session import engine; from sqlalchemy import text; assert engine.url.host in ('localhost','127.0.0.1','::1') and engine.url.database=='MillensysSupportHub'; connection=engine.connect(); assert connection.execute(text('SELECT version_num FROM alembic_version')).scalar_one()=='0298_project_delivery_scopes'; connection.close()"
        if (Test-Path -LiteralPath $databaseBackup) { throw 'Database backup path already exists.' }
        Invoke-BackendPython -m scripts.backup_local_test_database $databaseBackup
        Invoke-BackendPython -m alembic upgrade 0299_internal_projects
        $migrationApplied = $true
    }
    if (!$backendOnly) { Move-Build $frontend $frontendBackup }
    Move-Build $runtime $runtimeBackup
    if (!$backendOnly) { Move-Build $frontendStage $frontend }
    Move-Build $runtimeStage $runtime
    foreach ($pool in $pools) { Set-Pool 'start' $pool }

    $base = 'http://localhost/SupportHub'
    $checks = @('/', '/projects/3/work-packages', '/projects/3/revisions', '/backend/api/v1/health', '/backend/api/v1/health/database')
    if ($BuildDirectory -ne 'dist-iis-schedule-revisions') { $checks += '/projects/3/register' }
    if ($BuildDirectory -eq 'dist-iis-project-redesign') { $checks += @('/project-my-work', '/projects/3', '/projects/3/collaboration') }
    if ($BuildDirectory -eq 'dist-iis-intake-resubmit') { $checks += @('/project-my-work', '/projects/3/intake', '/implementation-intake') }
    if ($upgradeDrafts -or $BuildDirectory -eq 'dist-iis-project-branches') { $checks += @('/project-my-work', '/project-analytics', '/implementation-workspace', '/implementation-analytics', '/support-handover-inbox') }
    if ($BuildDirectory -eq 'dist-iis-project-branches') { $checks += @('/projects/3/schedule', '/projects?view=backlog', '/projects?view=calendar', '/projects?view=timeline', '/implementation-intake?view=queue') }
    if ($deployProjectEffort) { $checks += @('/project-analytics', '/projects', '/project-workspace') }
    if ($deployTicketExport) { $checks += '/tickets' }
    if ($deployTicketRouting) { $checks += @('/tickets', '/tickets/1') }
    if ($BuildDirectory -eq 'dist-iis-home-snapshot') { $checks += '/home' }
    if ($deployAdminWorkspace) { $checks += @('/admin', '/users', '/profiles', '/crm', '/imports') }
    if ($frontendBuild -eq 'dist-iis-unassigned-excel') { $checks += '/home' }
    $index = Get-Content -LiteralPath "$frontendSource\index.html" -Raw
    $entry = [regex]::Match($index, '/SupportHub/assets/index-[^"]+\.js').Value
    if (!$entry) { throw 'The frontend build entry is missing.' }
    foreach ($path in $checks) {
        $timeout = if ($path -eq '/backend/api/v1/health') { 55 } else { 25 }
        $result = Invoke-WebRequest -Uri "$base$path" -TimeoutSec $timeout
        if ($result.StatusCode -ne 200) { throw "Smoke check failed: $path" }
        if ($path -notlike '/backend/*' -and !$result.Content.Contains($entry)) {
            throw "IIS is not serving the new build on $path."
        }
        if ($path -eq '/backend/api/v1/health/database') {
            $database = $result.Content | ConvertFrom-Json
            if ($database.schema -ne 'compatible') { throw 'Database schema is not compatible.' }
            if ($BuildDirectory -eq 'dist-iis-delivery-scopes-0298' -and $database.revision -ne '0298_project_delivery_scopes') {
                throw 'Delivery scope build requires database revision 0298.'
            }
            if (($upgradeInternalProjects -or $refreshWizardDepartments -or $deployProjectEffort) -and $database.revision -ne '0299_internal_projects') {
                throw 'Internal project build requires database revision 0299.'
            }
            Write-Output "Database revision: $($database.revision)"
        }
        Write-Output "$($result.StatusCode) $path"
    }
    $asset = Invoke-WebRequest -Uri "http://localhost$entry" -TimeoutSec 15
    if ($asset.StatusCode -ne 200) { throw 'The deployed frontend asset is unavailable.' }
    if ($BuildDirectory -eq 'dist-iis-delivery-scopes-0298' -or $upgradeInternalProjects) {
        $scopeApi = Invoke-WebRequest -Uri "$base/backend/api/v1/projects/3/delivery-scopes" -SkipHttpErrorCheck -TimeoutSec 15
        if ($scopeApi.StatusCode -ne 401) { throw 'Delivery scope API did not require authentication.' }
        Write-Output '401 /backend/api/v1/projects/3/delivery-scopes (authentication required)'
    }
    if ($deployProjectEffort) {
        $day = Get-Date -Format 'yyyy-MM-dd'
        $effortApi = Invoke-WebRequest -Uri "$base/backend/api/v1/project-analytics/project-effort?period_start=$day&period_end=$day" -SkipHttpErrorCheck -TimeoutSec 15
        if ($effortApi.StatusCode -ne 401) { throw 'The project effort API did not return the expected authentication challenge.' }
        Write-Output '401 /backend/api/v1/project-analytics/project-effort (authentication required)'
    }
    if ($deployTicketExport) {
        $exportPath = if ($frontendBuild -eq 'dist-iis-unassigned-excel') { '/reports/tickets.xlsx/progress' } else { '/reports/tickets.csv' }
        $exportApi = Invoke-WebRequest -Uri "$base/backend/api/v1$exportPath" -SkipHttpErrorCheck -TimeoutSec 15
        if ($exportApi.StatusCode -ne 401) { throw 'The ticket export did not require authentication.' }
        Write-Output "401 /backend/api/v1$exportPath (authentication required)"
    }
    if ($deployTicketRouting) {
        foreach ($route in @('escalation-recipients', 'help-routing-options')) {
            $result = Invoke-WebRequest -Uri "$base/backend/api/v1/tickets/1/$route" -SkipHttpErrorCheck -TimeoutSec 15
            if ($result.StatusCode -ne 401) { throw "Ticket routing lookup failed: $route" }
            Write-Output "401 /backend/api/v1/tickets/1/$route (authentication required)"
        }
    }
    if ($BuildDirectory -eq 'dist-iis-home-snapshot') {
        $snapshot = Invoke-WebRequest -Uri "$base/backend/api/v1/home/snapshot" -SkipHttpErrorCheck -TimeoutSec 15
        if ($snapshot.StatusCode -ne 401) { throw 'Support Now snapshot did not require authentication.' }
        Write-Output '401 /backend/api/v1/home/snapshot (authentication required)'
    }
    if ($backendOnly) { Write-Output "Backend rollback copy: $runtimeBackup" }
    else { Write-Output "Rollback copies: $frontendBackup and $runtimeBackup" }
} catch {
    foreach ($pool in $pools) { & $appcmd stop apppool "/apppool.name:$pool" }
    if ($migrationApplied -and $upgradeInternalProjects) {
        try {
            Invoke-BackendPython -m alembic downgrade 0298_project_delivery_scopes
        } catch {
            foreach ($pool in $pools) { & $appcmd start apppool "/apppool.name:$pool" }
            throw 'Database rollback failed. Inspect the current deployment and retain the database backup and application copies.'
        }
    } elseif ($migrationApplied) {
        Invoke-BackendPython -c "from app.db.session import engine; from sqlalchemy import text; connection=engine.connect(); assert connection.execute(text('SELECT COUNT(*) FROM project_wizard_drafts')).scalar_one()==0, 'New drafts exist; manual recovery required'; connection.close()"
        Invoke-BackendPython -m alembic downgrade 0296_project_templates
    }
    foreach ($entry in @(@{Live=$runtime; Backup=$runtimeBackup}, @{Live=$frontend; Backup=$frontendBackup})) {
        if (Test-Path -LiteralPath $entry.Backup) {
            if (Test-Path -LiteralPath $entry.Live) {
                Move-Build $entry.Live "$($entry.Live).failed-$stamp"
            }
            Move-Build $entry.Backup $entry.Live
        }
    }
    foreach ($pool in $pools) { & $appcmd start apppool "/apppool.name:$pool" }
    throw
}
