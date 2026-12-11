param([string]$LogPath, [switch]$Refresh, [switch]$Monthly, [switch]$MetricDetails, [switch]$PortalHours, [switch]$UatReadiness, [switch]$TicketEffort, [switch]$TimestampFix)

$ErrorActionPreference = 'Stop'
if ($LogPath) { Start-Transcript -LiteralPath $LogPath | Out-Null }
$workspace = Split-Path -Parent $PSScriptRoot
$release = (Resolve-Path -LiteralPath 'D:\SupportHub\Release').Path
if ($release -ne 'D:\SupportHub\Release') { throw 'Unexpected IIS release root.' }
$backend = Join-Path $release 'backend'
$frontend = Join-Path $release 'frontend'
$runtime = Join-Path $backend 'runtime'
$backendSource = Join-Path $workspace 'backend'
$frontendSource = Join-Path $workspace 'frontend\dist-iis-client-hours-0308'
$runtimeSource = Join-Path $backendSource 'dist-iis-client-hours-0308\SupportHubBackend'
if ($Refresh) {
    $frontendSource = Join-Path $workspace 'frontend\dist-iis-client-hours-filter'
    $runtimeSource = Join-Path $backendSource 'dist-iis-client-hours-filter-final\SupportHubBackend'
}
if ($Monthly) {
    $Refresh = $true
    $frontendSource = Join-Path $workspace 'frontend\dist-iis-client-hours-monthly'
    $runtimeSource = Join-Path $backendSource 'dist-iis-client-hours-monthly\SupportHubBackend'
}
if ($MetricDetails) {
    $Refresh = $true
    $frontendSource = Join-Path $workspace 'frontend\dist-iis-client-hours-metrics'
    $runtimeSource = Join-Path $backendSource 'dist-iis-client-hours-metrics\SupportHubBackend'
}
if ($PortalHours) {
    $Refresh = $true
    $frontendSource = Join-Path $workspace 'frontend\dist-iis-portal-working-hours'
}
if ($UatReadiness) {
    $Refresh = $true
    $frontendSource = Join-Path $workspace 'frontend\dist-iis-uat-readiness'
}
if ($TicketEffort) {
    $Refresh = $true
    $frontendSource = Join-Path $workspace 'frontend\dist-iis-ticket-effort'
    $runtimeSource = Join-Path $backendSource 'dist-iis-ticket-effort\SupportHubBackend'
}
if ($TimestampFix) {
    $Refresh = $true
    $frontendSource = Join-Path $workspace 'frontend\dist-iis-ticket-effort'
    $runtimeSource = Join-Path $backendSource 'dist-iis-ticket-timestamps\SupportHubBackend'
}
$frontendOnly = $PortalHours -or $UatReadiness
$stamp = Get-Date -Format 'yyyyMMdd-HHmmssfff'
$runtimeStage = "$runtime.stage-0308-$stamp"
$runtimeBackup = "$runtime.pre-0308-$stamp"
$frontendStage = "$frontend.stage-0308-$stamp"
$frontendBackup = "$frontend.pre-0308-$stamp"
$dbBackup = "D:\SupportHub\DB\MillensysSupportHub_pre_0308_$stamp.bak"
$base = 'http://localhost/SupportHub'
$healthUrl = "$base/backend/api/v1/health/database"
$targetRevision = '0308_client_working_hours'
$sourceRevision = if ($Refresh) { $targetRevision } else { '0305_handover_customizations' }
$revisions = @('0306_delivery_scope_contracts','0307_delivery_coverage_requests',$targetRevision)
$appcmd = Join-Path $env:windir 'System32\inetsrv\appcmd.exe'
$pools = @('SupportHubBackEnd','SupportHubFrontEnd')
if ($frontendOnly) { $pools = @('SupportHubFrontEnd') }
if ($TimestampFix) { $pools = @('SupportHubBackEnd') }

function Set-Pool([string]$action, [string]$pool) {
    $expected = if ($action -eq 'stop') { 'Stopped' } else { 'Started' }
    $state = & $appcmd list apppool $pool /text:state
    if ($LASTEXITCODE -ne 0) { throw "Unable to query pool $pool." }
    if ($state -eq $expected) { return }
    & $appcmd $action apppool "/apppool.name:$pool"
    if ($LASTEXITCODE -ne 0) { throw "Unable to $action pool $pool." }
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $state = & $appcmd list apppool $pool /text:state
        if ($LASTEXITCODE -eq 0 -and $state -eq $expected) { return }
        Start-Sleep -Milliseconds 500
    }
    throw "Pool $pool did not reach $expected."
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
function Invoke-Database([string]$operation) {
    Push-Location -LiteralPath $backendSource
    try {
        & '.\.venv\Scripts\python.exe' (Join-Path $PSScriptRoot 'local_client_hours_database_0308.py') $operation $dbBackup
        if ($LASTEXITCODE -ne 0) { throw "Local database $operation failed." }
    } finally { Pop-Location }
}

foreach ($path in @($release,$backend,$frontend,$runtime,'D:\SupportHub\DB',"$backend\alembic\versions")) {
    if ((Get-Item -LiteralPath $path).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unexpected linked directory: $path" }
}
$health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 20
if ($health.schema -ne 'compatible' -or $health.revision -ne $sourceRevision) { throw "Expected healthy database at $sourceRevision." }
$entry = [regex]::Match((Get-Content -LiteralPath "$frontendSource\index.html" -Raw), '/SupportHub/assets/index-[^"]+\.js').Value
$hoursChunks = @(Get-ChildItem -LiteralPath "$frontendSource\assets" -Filter '*.js' |
    Where-Object { Select-String -LiteralPath $_.FullName -SimpleMatch '/portal/client-profile/working-hours' -Quiet })
if (!$entry -or $hoursChunks.Count -ne 1 -or (!$frontendOnly -and !(Test-Path -LiteralPath "$runtimeSource\SupportHubBackend.exe"))) { throw 'Missing release assets.' }
foreach ($revision in $revisions) {
    $source = "$backendSource\alembic\versions\$revision.py"
    $destination = "$backend\alembic\versions\$revision.py"
    if ((Test-Path -LiteralPath $destination) -and (Get-FileHash -LiteralPath $destination).Hash -ne (Get-FileHash -LiteralPath $source).Hash) {
        throw "Installed migration differs: $revision"
    }
}
if (!$frontendOnly) { Copy-Build $runtimeSource $runtimeStage }
if (!$TimestampFix) {
    Copy-Build "$frontend\assets" "$frontendStage\assets"
    Copy-Build $frontendSource $frontendStage
    Copy-Item -LiteralPath "$frontend\web.config" -Destination "$frontendStage\web.config" -Force
}
if (!$Refresh) { Invoke-Database 'backup' }
$migrationAttempted = $false
try {
    foreach ($pool in $pools) { Set-Pool 'stop' $pool }
    if ($TimestampFix) {
        $liveExe = Join-Path $runtime 'SupportHubBackend.exe'
        $workers = @(Get-CimInstance Win32_Process -Filter "Name='SupportHubBackend.exe'" |
            Where-Object { $_.ExecutablePath -eq $liveExe })
        foreach ($worker in $workers) {
            $process = Get-Process -Id $worker.ProcessId -ErrorAction SilentlyContinue
            if ($process -and !$process.WaitForExit(10000)) { Stop-Process -InputObject $process -Force }
        }
    }
    if (!$Refresh) {
        $migrationAttempted = $true
        Invoke-Database 'upgrade'
    }
    if (!$frontendOnly) {
        Move-Build $runtime $runtimeBackup
        Move-Build $runtimeStage $runtime
    }
    if (!$TimestampFix) {
        Move-Build $frontend $frontendBackup
        Move-Build $frontendStage $frontend
    }
    foreach ($pool in $pools) { Set-Pool 'start' $pool }
    if (!$frontendOnly) { Start-Sleep -Seconds 5 }
    $health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 100
    if ($health.schema -ne 'compatible' -or $health.revision -ne $targetRevision) { throw 'The deployed backend database revision is not compatible.' }
    $page = Invoke-WebRequest -Uri "$base/clients/17/profile?deploy=$stamp" -TimeoutSec 25
    $chunk = Invoke-WebRequest -Uri "$base/assets/$($hoursChunks[0].Name)" -TimeoutSec 25
    $auth = Invoke-WebRequest -Uri "$base/backend/api/v1/clients/17/working-hours" -SkipHttpErrorCheck -TimeoutSec 25
    $portalAuth = Invoke-WebRequest -Uri "$base/backend/api/v1/portal/client-profile/working-hours?client_id=17" -SkipHttpErrorCheck -TimeoutSec 25
    if ($PortalHours) {
        $dashboard = Invoke-WebRequest -Uri "$base/portal?deploy=$stamp" -TimeoutSec 25
        if (!$dashboard.Content.Contains($entry)) { throw 'Portal dashboard did not serve the updated build.' }
    }
    if ($UatReadiness) {
        $uat = Invoke-WebRequest -Uri "$base/uat?deploy=$stamp" -TimeoutSec 25
        if (!$uat.Content.Contains($entry)) { throw 'UAT did not serve the updated build.' }
    }
    if (!$page.Content.Contains($entry) -or
        !$chunk.Content.Contains('/portal/client-profile/working-hours') -or
        $auth.StatusCode -ne 401 -or $portalAuth.StatusCode -ne 401) {
        throw 'Client profile, working-hours bundle, or API smoke check failed.'
    }
    foreach ($revision in $revisions) {
        $destination = "$backend\alembic\versions\$revision.py"
        if (!(Test-Path -LiteralPath $destination)) { Copy-Item -LiteralPath "$backendSource\alembic\versions\$revision.py" -Destination $destination }
    }
} catch {
    $failure = $_
    foreach ($pool in $pools) { Set-Pool 'stop' $pool }
    if (Test-Path -LiteralPath $frontendBackup) {
        if (Test-Path -LiteralPath $frontend) { Move-Build $frontend "$frontend.failed-0308-$stamp" }
        Move-Build $frontendBackup $frontend
    }
    if (Test-Path -LiteralPath $runtimeBackup) {
        if (Test-Path -LiteralPath $runtime) { Move-Build $runtime "$runtime.failed-0308-$stamp" }
        Move-Build $runtimeBackup $runtime
    }
    if ($migrationAttempted) { Invoke-Database 'rollback' }
    foreach ($pool in $pools) { Set-Pool 'start' $pool }
    throw $failure
}
Write-Output "Verified compatible $targetRevision, frontend $entry, and working-hours chunk $($hoursChunks[0].Name)."
if (!$Refresh) { Write-Output "Database recovery point: $dbBackup" }
if (!$frontendOnly) { Write-Output "Backend recovery point: $runtimeBackup" }
if (!$TimestampFix) { Write-Output "Frontend recovery point: $frontendBackup" }

