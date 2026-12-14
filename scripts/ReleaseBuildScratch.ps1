function New-ReleaseBuildScratch {
    $tempRoot = (Resolve-Path -LiteralPath ([System.IO.Path]::GetTempPath())).ProviderPath
    $scratchPath = Join-Path $tempRoot "SupportHub-release-$([Guid]::NewGuid().ToString('N'))"
    New-Item -ItemType Directory -Path $scratchPath
}

function Remove-ReleaseBuildScratch {
    param([System.IO.DirectoryInfo]$Scratch)

    $current = Get-Item -LiteralPath $Scratch.FullName -Force -ErrorAction SilentlyContinue
    if ($null -eq $current) { return }

    $tempRoot = (Resolve-Path -LiteralPath ([System.IO.Path]::GetTempPath())).ProviderPath
    $resolvedPath = (Resolve-Path -LiteralPath $current.FullName).ProviderPath
    if ([System.IO.Path]::GetDirectoryName($resolvedPath) -ne $tempRoot.TrimEnd('\') -or
        $current.Name -notmatch '^SupportHub-release-[a-f0-9]{32}$' -or
        -not $current.PSIsContainer -or
        ($current.Attributes -band [System.IO.FileAttributes]::ReparsePoint)) {
        throw "Unexpected release scratch path: $resolvedPath"
    }

    Remove-Item -LiteralPath $resolvedPath -Recurse -Force
}
