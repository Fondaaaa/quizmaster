# Builds the frontend bundle and runs the full app on http://localhost:8080.
# Usage: .\dev.ps1

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$frontendDir = Join-Path $root 'frontend'

if (-not (Test-Path (Join-Path $frontendDir 'node_modules'))) {
    Write-Host 'Installing frontend dependencies...' -ForegroundColor Cyan
    npm --prefix $frontendDir ci
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}

Write-Host 'Building frontend...' -ForegroundColor Cyan
npm --prefix $frontendDir run build
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}

Write-Host 'Starting Quizmaster on port 8080...' -ForegroundColor Cyan
Push-Location $root
try {
    & .\mvnw.cmd spring-boot:run
    exit $LASTEXITCODE
}
finally {
    Pop-Location
}
