$ErrorActionPreference = 'Stop'
$projectPath = Split-Path -Parent $MyInvocation.MyCommand.Path
$logPath = Join-Path $projectPath 'nightly-publish.log'
$gitPath = 'C:\Users\toto\.cache\codex-runtimes\codex-primary-runtime\dependencies\native\git\cmd\git.exe'
if (-not (Test-Path -LiteralPath $gitPath)) { $gitPath = 'git' }

try {
    Set-Location -LiteralPath $projectPath
    & $gitPath remote get-url origin | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'The GitHub repository is not connected.' }
    & $gitPath add --all
    & $gitPath diff --cached --quiet
    if ($LASTEXITCODE -ne 0) {
        $stamp = Get-Date -Format 'yyyy-MM-dd'
        & $gitPath commit -m "Nightly site update $stamp"
        if ($LASTEXITCODE -ne 0) { throw 'The nightly commit failed.' }
    }
    & $gitPath pull --rebase origin main
    if ($LASTEXITCODE -ne 0) { throw 'Could not get the latest GitHub changes.' }
    & $gitPath push origin main
    if ($LASTEXITCODE -ne 0) { throw 'Could not send the update to GitHub.' }
    "$(Get-Date -Format s) Update complete." | Add-Content -LiteralPath $logPath
} catch {
    "$(Get-Date -Format s) ERROR: $($_.Exception.Message)" | Add-Content -LiteralPath $logPath
    exit 1
}
