[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory = $true)]
    [string]$SourceFolder,

    [Parameter(Mandatory = $true)]
    [string]$DestinationFolder
)

$ErrorActionPreference = 'Stop'
$source = Get-Item -LiteralPath $SourceFolder
$destination = Get-Item -LiteralPath $DestinationFolder
if (!$source.PSIsContainer -or !$destination.PSIsContainer -or $source.FullName -eq $destination.FullName) {
    throw 'Provide two different, existing folders.'
}

$policies = @(
    @{ File = '.supporthub-application_backup-retention.json'; Extension = 'zip'; Prefix = 'supporthub-application' },
    @{ File = '.supporthub-database_backup-retention.json'; Extension = 'bak'; Prefix = $null }
)

foreach ($job in $policies) {
    $policy = $null
    $policyFile = Join-Path $source.FullName $job.File
    if (Test-Path -LiteralPath $policyFile -PathType Leaf) {
        $policy = Get-Content -LiteralPath $policyFile -Raw | ConvertFrom-Json
    }
    $prefix = $job.Prefix
    if ($job.Extension -eq 'bak') {
        if (!$policy -or $policy.prefix -notmatch '^[\p{L}\p{N}_-]+$') { continue }
        $prefix = [string]$policy.prefix
    }
    $stem = [regex]::Escape($prefix) + '-\d{8}-\d{6}'
    $pattern = $stem + '(?:-\d{6})?\.' + $job.Extension + '$'
    $managedPattern = $stem + '-\d{6}\.' + $job.Extension + '$'
    if ($job.Extension -eq 'bak') { $pattern = $managedPattern }
    foreach ($archive in Get-ChildItem -LiteralPath $source.FullName -File -Filter "*.$($job.Extension)") {
        if ($archive.Name -notmatch "^$pattern") { continue }
        $target = Join-Path $destination.FullName $archive.Name
        if (Test-Path -LiteralPath $target) {
            $existing = Get-Item -LiteralPath $target
            if ($existing.PSIsContainer -or $existing.Length -ne $archive.Length) {
                throw "An existing archive at the destination has a different size: $($archive.Name)"
            }
            continue
        }
        if (!$PSCmdlet.ShouldProcess($target, 'Copy and verify maintenance backup')) { continue }

        $pending = Join-Path $destination.FullName ".$($archive.Name).$([guid]::NewGuid()).partial"
        try {
            Copy-Item -LiteralPath $archive.FullName -Destination $pending
            $sourceHash = (Get-FileHash -LiteralPath $archive.FullName -Algorithm SHA256).Hash
            $copiedHash = (Get-FileHash -LiteralPath $pending -Algorithm SHA256).Hash
            if ($sourceHash -ne $copiedHash) { throw "Backup checksum did not match: $($archive.Name)" }
            [IO.File]::SetLastWriteTimeUtc($pending, $archive.LastWriteTimeUtc)
            [IO.File]::Move($pending, $target)
            Write-Output "Copied and verified $($archive.Name)"
        } finally {
            if (Test-Path -LiteralPath $pending) { Remove-Item -LiteralPath $pending }
        }
    }

    if (!$policy -or $policy.latest -notmatch "^$managedPattern") { continue }
    $latest = Join-Path $destination.FullName $policy.latest
    if (!(Test-Path -LiteralPath $latest -PathType Leaf)) { continue }
    $days = $policy.retention_days
    $count = $policy.keep_last
    if (($null -ne $count -and ([int]$count -lt 1 -or [int]$count -gt 1000)) -or
        ($null -ne $days -and ([int]$days -lt 1 -or [int]$days -gt 3650))) {
        throw 'Invalid maintenance retention policy.'
    }
    if ($null -eq $days -and $null -eq $count) { continue }
    $keep = [Math]::Max(1, [int]$count)
    $cutoff = if ($null -ne $days) { [DateTime]::UtcNow.AddDays(-[int]$days) }
    $managed = Get-ChildItem -LiteralPath $destination.FullName -File -Filter "*.$($job.Extension)" |
        Where-Object { $_.Name -match "^$managedPattern" } |
        Sort-Object LastWriteTimeUtc, Name -Descending
    foreach ($archive in $managed | Select-Object -Skip $keep) {
        if ($archive.Name -eq $policy.latest -or ($cutoff -and $archive.LastWriteTimeUtc -ge $cutoff)) { continue }
        if ($PSCmdlet.ShouldProcess($archive.FullName, 'Remove expired maintenance backup')) {
            Remove-Item -LiteralPath $archive.FullName
        }
    }
}
