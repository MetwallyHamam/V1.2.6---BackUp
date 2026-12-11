$ErrorActionPreference = 'Stop'
$pool = 'SupportHubBackEnd'
$appcmd = Join-Path $env:windir 'System32\inetsrv\appcmd.exe'
$base = 'http://localhost/SupportHub/backend/api/v1'

function Invoke-PoolAction([string]$Action) {
    & $appcmd $Action apppool "/apppool.name:$pool"
    if ($LASTEXITCODE -ne 0) { throw "IIS pool action failed: $Action" }
}

function Get-Status([string]$Path) {
    try {
        $response = Invoke-WebRequest "$base$Path" -TimeoutSec 15 -SkipHttpErrorCheck -DisableKeepAlive
        return [int]$response.StatusCode
    } catch {
        return 0
    }
}

foreach ($cycle in @('cold-1', 'recycle-1', 'cold-2', 'recycle-2')) {
    if ($cycle.StartsWith('cold')) {
        Invoke-PoolAction 'stop'
        Invoke-PoolAction 'start'
    } else {
        Invoke-PoolAction 'recycle'
    }
    $ready = [Diagnostics.Stopwatch]::StartNew()
    $startupFailures = @()
    do {
        $status = Get-Status '/health/database'
        if ($status -eq 200) { break }
        $startupFailures += $status
        Start-Sleep -Seconds 2
    } while ($ready.Elapsed.TotalSeconds -lt 120)
    if ($status -ne 200) { throw "$cycle never became ready" }
    $ready.Stop()

    $checks = [ordered]@{ '/health' = 200; '/health/database' = 200; '/auth/me' = 401 }
    for ($round = 0; $round -lt 12; $round++) {
        foreach ($path in $checks.Keys) {
            $status = Get-Status $path
            if ($status -ne $checks[$path]) {
                throw "$cycle probe $($round+1) returned $status for $path, expected $($checks[$path])"
            }
        }
        Start-Sleep -Milliseconds 250
    }
    $warming = if ($startupFailures.Count) { $startupFailures -join ',' } else { 'none' }
    "$cycle passed 36 probes. Time to first database response: $([math]::Round($ready.Elapsed.TotalSeconds, 1)) seconds. Startup failures: $warming."
}
