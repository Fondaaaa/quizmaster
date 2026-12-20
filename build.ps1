# Builds the frontend bundle and packages the standalone Spring Boot JAR.
# Usage: .\build.ps1 [-SkipTests]

param(
    [switch]$SkipTests
)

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

$mavenArgs = @('clean', 'package')
if ($SkipTests) {
    $mavenArgs += '-DskipTests'
}

Write-Host 'Packaging Spring Boot JAR...' -ForegroundColor Cyan
Push-Location $root
try {
    & .\mvnw.cmd @mavenArgs
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}
finally {
    Pop-Location
}

$jar = Get-ChildItem -Path (Join-Path $root 'target') -Filter 'quizmaster-*.jar' |
    Where-Object { $_.Name -notlike '*.original' } |
    Select-Object -First 1

if ($null -ne $jar) {
    Write-Host "`nPackaged JAR: $($jar.FullName)" -ForegroundColor Green
    Write-Host "Run with: java -jar target\$($jar.Name)" -ForegroundColor DarkGray
}
