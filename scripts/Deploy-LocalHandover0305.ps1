$ErrorActionPreference = 'Stop'
$workspace = Split-Path -Parent $PSScriptRoot
$release = (Resolve-Path -LiteralPath 'D:\SupportHub\Release').Path
if ($release -ne 'D:\SupportHub\Release') { throw 'Unexpected IIS release root.' }
$backend = Join-Path $release 'backend'
$frontend = Join-Path $release 'frontend'
$runtime = Join-Path $backend 'runtime'
$backendSource = Join-Path $workspace 'backend'
$frontendSource = Join-Path $workspace 'frontend\dist-iis-handover-0305'
$runtimeSource = Join-Path $backendSource 'dist-iis-handover-0305\SupportHubBackend'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmssfff'
$runtimeStage = "$runtime.stage-0305-$stamp"
$runtimeBackup = "$runtime.pre-0305-$stamp"
$frontendStage = "$frontend.stage-0305-$stamp"
$frontendBackup = "$frontend.pre-0305-$stamp"
$dbBackup = "D:\SupportHub\DB\MillensysSupportHub_pre_0305_$stamp.bak"
$base = 'http://localhost/SupportHub'
$healthUrl = "$base/backend/api/v1/health/database"
$sourceRevision = '0301_visit_assignment_grants'
$targetRevision = '0305_handover_customizations'
$revisions = @('0302_page_access_permissions','0303_call_center_assistant','0304_call_center_tab_permissions',$targetRevision)
$appcmd = Join-Path $env:windir 'System32\inetsrv\appcmd.exe'
$pools = @('SupportHubBackEnd','SupportHubFrontEnd')

function Set-Pool([string]$action, [string]$pool) {
    $state = & $appcmd list apppool $pool /text:state
    if ($LASTEXITCODE -ne 0) { throw "Unable to query pool $pool." }
    if (($action -eq 'stop' -and $state -eq 'Stopped') -or ($action -eq 'start' -and $state -eq 'Started')) { return }
    & $appcmd $action apppool "/apppool.name:$pool"
    if ($LASTEXITCODE -ne 0) { throw "Unable to $action pool $pool." }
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
        & '.\.venv\Scripts\python.exe' (Join-Path $PSScriptRoot 'local_handover_database_0305.py') $operation $dbBackup
        if ($LASTEXITCODE -ne 0) { throw "Local database $operation failed." }
    } finally { Pop-Location }
}

foreach ($path in @($release,$backend,$frontend,$runtime,'D:\SupportHub\DB',"$backend\alembic\versions")) {
    if ((Get-Item -LiteralPath $path).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw "Unexpected linked directory: $path" }
}
$health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 20
if ($health.schema -ne 'compatible' -or $health.revision -ne $sourceRevision) { throw "Expected healthy database at $sourceRevision." }
$entry = [regex]::Match((Get-Content -LiteralPath "$frontendSource\index.html" -Raw), '/SupportHub/assets/index-[^"]+\.js').Value
$wizard = @(Get-ChildItem -LiteralPath "$frontendSource\assets" -Filter 'ProjectHandoversPage-*.js')
if (!$entry -or $wizard.Count -ne 1 -or !(Test-Path -LiteralPath "$runtimeSource\SupportHubBackend.exe")) { throw 'Missing release assets.' }
foreach ($revision in $revisions) {
    $source = "$backendSource\alembic\versions\$revision.py"
    $destination = "$backend\alembic\versions\$revision.py"
    if ((Test-Path -LiteralPath $destination) -and (Get-FileHash -LiteralPath $destination).Hash -ne (Get-FileHash -LiteralPath $source).Hash) {
        throw "Installed migration differs: $revision"
    }
}
Copy-Build $runtimeSource $runtimeStage
Copy-Build "$frontend\assets" "$frontendStage\assets"
Copy-Build $frontendSource $frontendStage
Copy-Item -LiteralPath "$frontend\web.config" -Destination "$frontendStage\web.config" -Force
Invoke-Database 'backup'
$migrationAttempted = $false
try {
    foreach ($pool in $pools) { Set-Pool 'stop' $pool }
    $migrationAttempted = $true
    Invoke-Database 'upgrade'
    Move-Build $runtime $runtimeBackup
    Move-Build $runtimeStage $runtime
    Move-Build $frontend $frontendBackup
    Move-Build $frontendStage $frontend
    foreach ($pool in $pools) { Set-Pool 'start' $pool }
    $health = Invoke-RestMethod -Uri $healthUrl -TimeoutSec 55
    if ($health.schema -ne 'compatible' -or $health.revision -ne $targetRevision) { throw 'The deployed backend database revision is not compatible.' }
    $page = Invoke-WebRequest -Uri "$base/project-handovers?deploy=$stamp" -TimeoutSec 25
    $main = Invoke-WebRequest -Uri "http://localhost$entry" -TimeoutSec 25
    $chunk = Invoke-WebRequest -Uri "$base/assets/$($wizard[0].Name)" -TimeoutSec 25
    $auth = Invoke-WebRequest -Uri "$base/backend/api/v1/project-handovers/options/project-managers" -SkipHttpErrorCheck -TimeoutSec 25
    if (!$page.Content.Contains($entry) -or !$main.Content.Contains($wizard[0].Name) -or
        !$chunk.Content.Contains('/project-handovers/options/project-managers') -or $auth.StatusCode -ne 401) {
        throw 'Handover route, wizard bundle, or API smoke check failed.'
    }
    foreach ($revision in $revisions) {
        $destination = "$backend\alembic\versions\$revision.py"
        if (!(Test-Path -LiteralPath $destination)) { Copy-Item -LiteralPath "$backendSource\alembic\versions\$revision.py" -Destination $destination }
    }
} catch {
    $failure = $_
    foreach ($pool in $pools) { Set-Pool 'stop' $pool }
    if (Test-Path -LiteralPath $frontendBackup) {
        if (Test-Path -LiteralPath $frontend) { Move-Build $frontend "$frontend.failed-0305-$stamp" }
        Move-Build $frontendBackup $frontend
    }
    if (Test-Path -LiteralPath $runtimeBackup) {
        if (Test-Path -LiteralPath $runtime) { Move-Build $runtime "$runtime.failed-0305-$stamp" }
        Move-Build $runtimeBackup $runtime
    }
    if ($migrationAttempted) { Invoke-Database 'rollback' }
    foreach ($pool in $pools) { Set-Pool 'start' $pool }
    throw $failure
}
Write-Output "Verified compatible $targetRevision, frontend $entry, and wizard $($wizard[0].Name)."
Write-Output "Recovery points: $dbBackup, $runtimeBackup, $frontendBackup"
