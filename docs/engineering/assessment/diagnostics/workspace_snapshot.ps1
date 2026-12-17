param([string]$Repository = (Get-Location).Path)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $Repository).Path
git -C $root rev-parse HEAD
if ($LASTEXITCODE -ne 0) { throw 'Cannot read repository revision.' }
$paths = @(
    'backend/app/main.py', 'backend/app/db/session.py', 'backend/app/db/compatibility.py',
    'frontend/package-lock.json', '.github/workflows/ci.yml'
)
foreach ($relativePath in $paths) {
    $file = Join-Path $root $relativePath
    if (Test-Path -LiteralPath $file -PathType Leaf) {
        [pscustomobject]@{ Path = $relativePath; SHA256 = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash }
    }
}
