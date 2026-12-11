param(
    [Parameter(Mandatory = $true)]
    [string]$DatabaseBackup
)

$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$release = (Resolve-Path -LiteralPath 'D:\SupportHub\Release').Path
if ($release -ne 'D:\SupportHub\Release') { throw 'Unexpected IIS release root.' }
$backup = Get-Item -LiteralPath $DatabaseBackup
if ($backup.DirectoryName -ne 'D:\SupportHub\DB' -or
    $backup.Name -notmatch '^MillensysSupportHub_pre_0310_\d{8}-\d{6}\.bak$' -or
    $backup.Length -le 0) { throw 'Expected a verified local pre-0310 backup.' }

$sourceRevision = '0309_handover_project_link'
$targetRevision = '0310_inquiry_sla_flag'
$backend = Join-Path $release 'backend'
$frontend = Join-Path $release 'frontend'
$runtime = Join-Path $backend 'runtime'
$backendSource = Join-Path $workspace 'backend'
$frontendBuild = Join-Path $workspace 'frontend\dist-iis-ticket-flags-0310'
$runtimeBuild = Join-Path $backendSource 'dist-iis-ticket-flags-0310\SupportHubBackend'
$base = 'http://localhost/SupportHub'
$api = "$base/backend/api/v1"
$healthUrl = "$api/health/database"
$stamp = Get-Date -Format 'yyyyMMdd-HHmmssfff'
$runtimeStage = "$runtime.stage-0310-$stamp"
$frontendStage = "$frontend.stage-0310-$stamp"
$runtimeBackup = "$runtime.pre-0310-$stamp"
$frontendBackup = "$frontend.pre-0310-$stamp"
$migrationSource = Join-Path $backendSource "alembic\versions\$targetRevision.py"
$migrationTarget = Join-Path $backend "alembic\versions\$targetRevision.py"
$appcmd = Join-Path $env:windir 'System32\inetsrv\appcmd.exe'
$pools = @('SupportHubBackEnd', 'SupportHubFrontEnd')

function Set-Pool([string]$action, [string]$pool) {
    $expected = if ($action -eq 'stop') { 'Stopped' } else { 'Started' }
    $state = & $appcmd list apppool $pool /text:state
    if ($LASTEXITCODE -ne 0) { throw "Unable to query IIS pool $pool." }
    if ($state -ne $expected) {
        & $appcmd $action apppool "/apppool.name:$pool"
        if ($LASTEXITCODE -ne 0) { throw "Unable to $action IIS pool $pool." }
    }
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $state = & $appcmd list apppool $pool /text:state
        if ($LASTEXITCODE -eq 0 -and $state -eq $expected) { return }
        Start-Sleep -Milliseconds 500
    }
    throw "IIS pool $pool did not reach $expected."
}
function Copy-Build([string]$source, [string]$destination) {
    & robocopy $source $destination /E /R:2 /W:1 /NFL /NDL /NJH /NJS /NP
    if ($LASTEXITCODE -ge 8) { throw "Copy failed for $source." }
}
function Move-Build([string]$source, [string]$destination) {
    if (Test-Path -LiteralPath $destination) { throw "Destination already exists: $destination" }
    for ($attempt = 1; $attempt -le 15; $attempt++) {
        try { [IO.Directory]::Move($source, $destination); return }
        catch { if ($attempt -eq 15) { throw }; Start-Sleep -Seconds 1 }
    }
}
function Invoke-Migration([string]$action, [string]$revision) {
    Push-Location -LiteralPath $backendSource
    try {
        & '.\.venv\Scripts\python.exe' -m alembic $action $revision
        if ($LASTEXITCODE -ne 0) { throw "Alembic $action failed." }
    } finally { Pop-Location }
}

foreach ($path in @($release, $backend, $frontend, $runtime, "$backend\alembic\versions")) {
    if ((Get-Item -LiteralPath $path).Attributes -band [IO.FileAttributes]::ReparsePoint) {
        throw "Unexpected linked directory: $path"
    }
}
$health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 20
if ($health.schema -ne 'compatible' -or $health.revision -ne $sourceRevision) {
    throw "Expected a compatible local database at $sourceRevision."
}
Push-Location -LiteralPath $backendSource
try {
    @'
from sqlalchemy import text
from app.db.session import engine
if engine.url.host not in {"localhost", "127.0.0.1", "::1"} or engine.url.database != "MillensysSupportHub":
    raise SystemExit("Expected the local SupportHub database.")
with engine.connect() as connection:
    revision = connection.scalar(text("SELECT version_num FROM alembic_version"))
if revision != "0309_handover_project_link":
    raise SystemExit("Unexpected local database revision.")
'@ | & '.\.venv\Scripts\python.exe' -
    if ($LASTEXITCODE -ne 0) { throw 'Local migration connection check failed.' }
} finally { Pop-Location }

$entry = [regex]::Match((Get-Content -LiteralPath "$frontendBuild\index.html" -Raw), '/SupportHub/assets/index-[^"]+\.js').Value
if (!$entry -or !(Test-Path -LiteralPath "$runtimeBuild\SupportHubBackend.exe")) { throw 'Missing release builds.' }
if ((Test-Path -LiteralPath $migrationTarget) -and
    (Get-FileHash -LiteralPath $migrationTarget).Hash -ne (Get-FileHash -LiteralPath $migrationSource).Hash) {
    throw 'The installed migration differs from the release.'
}
Copy-Build $runtimeBuild $runtimeStage
Copy-Build "$frontend\assets" "$frontendStage\assets"
Copy-Build $frontendBuild $frontendStage
Copy-Item -LiteralPath "$frontend\web.config" -Destination "$frontendStage\web.config" -Force

$upgraded = $false
try {
    foreach ($pool in $pools) { Set-Pool 'stop' $pool }
    Invoke-Migration 'upgrade' $targetRevision
    $upgraded = $true
    Move-Build $runtime $runtimeBackup
    Move-Build $runtimeStage $runtime
    Move-Build $frontend $frontendBackup
    Move-Build $frontendStage $frontend
    foreach ($pool in $pools) { Set-Pool 'start' $pool }

    $health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 100
    if ($health.schema -ne 'compatible' -or $health.revision -ne $targetRevision) {
        throw 'The deployed backend returned an incompatible schema.'
    }
    foreach ($path in @('tickets', 'tickets/1')) {
        $page = Invoke-WebRequest -Uri "$base/$path" -TimeoutSec 25
        if (!$page.Content.Contains($entry)) { throw "The new frontend was not served for $path." }
    }
    $asset = Invoke-WebRequest -Uri "http://localhost$entry" -TimeoutSec 25
    if ($asset.StatusCode -ne 200 -or $asset.RawContentLength -le 0) { throw 'Frontend entry asset failed.' }
    foreach ($path in @('ticket-flags', 'ticket-flags/ticket/1')) {
        $response = Invoke-WebRequest -Uri "$api/$path" -SkipHttpErrorCheck -TimeoutSec 25
        if ($response.StatusCode -ne 401) { throw "Expected authentication on $path, got $($response.StatusCode)." }
    }
    if ((Get-FileHash -LiteralPath "$runtime\SupportHubBackend.exe").Hash -ne
        (Get-FileHash -LiteralPath "$runtimeBuild\SupportHubBackend.exe").Hash) {
        throw 'Installed backend executable differs from the verified build.'
    }
    if (!(Test-Path -LiteralPath $migrationTarget)) {
        Copy-Item -LiteralPath $migrationSource -Destination $migrationTarget
    }
} catch {
    $failure = $_
    foreach ($pool in $pools) { Set-Pool 'stop' $pool }
    try {
        if ($upgraded) { Invoke-Migration 'downgrade' $sourceRevision }
    } catch {
        # The migration refuses to discard flag history. Keep the new compatible
        # runtime available for forward recovery if a user already created one.
        foreach ($pool in $pools) { Set-Pool 'start' $pool }
        throw
    }
    if (Test-Path -LiteralPath $frontendBackup) {
        if (Test-Path -LiteralPath $frontend) { Move-Build $frontend "$frontend.failed-0310-$stamp" }
        Move-Build $frontendBackup $frontend
    }
    if (Test-Path -LiteralPath $runtimeBackup) {
        if (Test-Path -LiteralPath $runtime) { Move-Build $runtime "$runtime.failed-0310-$stamp" }
        Move-Build $runtimeBackup $runtime
    }
    foreach ($pool in $pools) { Set-Pool 'start' $pool }
    throw $failure
}

Write-Output "Verified IIS release $targetRevision and frontend $entry."
Write-Output "SQL Server recovery point: $($backup.FullName)"
Write-Output "Backend recovery point: $runtimeBackup"
Write-Output "Frontend recovery point: $frontendBackup"
