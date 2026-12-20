# Builds (unless -SkipBuild) and packages a release zip in dist/ containing
# the standalone JAR, run.bat, and README.txt inside a quizmaster-<version>/ folder.
# Usage: .\package.ps1 [-SkipBuild] [-SkipTests] [-Version <label>]

param(
    [switch]$SkipBuild,
    [switch]$SkipTests,
    [string]$Version
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

if (-not $SkipBuild) {
    $buildScript = Join-Path $root 'build.ps1'
    if (-not (Test-Path $buildScript)) {
        throw "Could not find build.ps1 at $buildScript"
    }
    if ($SkipTests) {
        & $buildScript -SkipTests
    }
    else {
        & $buildScript
    }
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}

$targetDir = Join-Path $root 'target'
$jar = if (Test-Path $targetDir) {
    Get-ChildItem -Path $targetDir -Filter 'quizmaster-*.jar' |
        Where-Object { $_.Name -notlike '*.original' } |
        Select-Object -First 1
} else {
    $null
}

if ($null -eq $jar) {
    throw 'Could not find built JAR in target\. Run .\build.ps1 first or omit -SkipBuild.'
}

$runBat = Join-Path $root 'run.bat'
if (-not (Test-Path $runBat)) {
    throw "Could not find run.bat at $runBat"
}

$readmeTemplate = Join-Path $root 'docs\release-readme.txt'
if (-not (Test-Path $readmeTemplate)) {
    throw "Could not find release README template at $readmeTemplate"
}

$packageVersion = if (-not [string]::IsNullOrWhiteSpace($Version)) {
    $Version.Trim()
} else {
    $jar.BaseName -replace '^quizmaster-', ''
}

$bundleName = "quizmaster-$packageVersion"
$distDir = Join-Path $root 'dist'
$zipPath = Join-Path $distDir "$bundleName.zip"
$stageRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("quizmaster-pkg-" + [guid]::NewGuid().ToString('N'))
$bundleDir = Join-Path $stageRoot $bundleName

Write-Host "Packaging $bundleName.zip..." -ForegroundColor Cyan

try {
    New-Item -ItemType Directory -Path $bundleDir -Force | Out-Null

    Copy-Item -Path $jar.FullName -Destination (Join-Path $bundleDir $jar.Name)
    Copy-Item -Path $runBat -Destination (Join-Path $bundleDir 'run.bat')

    $readmeContent = (Get-Content -Path $readmeTemplate -Raw -Encoding UTF8).Replace('{{JAR_NAME}}', $jar.Name)
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText((Join-Path $bundleDir 'README.txt'), $readmeContent, $utf8NoBom)

    if (-not (Test-Path $distDir)) {
        New-Item -ItemType Directory -Path $distDir -Force | Out-Null
    }
    if (Test-Path $zipPath) {
        Remove-Item -Path $zipPath -Force
    }

    Compress-Archive -Path $bundleDir -DestinationPath $zipPath -CompressionLevel Optimal
}
finally {
    if (Test-Path $stageRoot) {
        Remove-Item -Path $stageRoot -Recurse -Force
    }
}

$zipInfo = Get-Item -Path $zipPath
$sizeMb = [math]::Round($zipInfo.Length / 1MB, 2)
Write-Host "`nPackaged release zip: $($zipInfo.FullName) ($sizeMb MB)" -ForegroundColor Green
