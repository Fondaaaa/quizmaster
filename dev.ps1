# Starts the Spring Boot backend (port 8080), waits until it is listening,
# then starts the Vite frontend (port 5173) with network hosting enabled.
# Press Ctrl+C to stop both processes cleanly.

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$frontendDir = Join-Path $root 'frontend'
$backendHost = '127.0.0.1'
$backendPort = 8080
$startupTimeoutSeconds = 120

function Test-TcpPortOpen {
    param(
        [string]$HostName,
        [int]$Port
    )

    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $async = $client.BeginConnect($HostName, $Port, $null, $null)
        if ($async.AsyncWaitHandle.WaitOne(250, $false)) {
            $client.EndConnect($async)
            return $true
        }
        return $false
    }
    catch {
        return $false
    }
    finally {
        $client.Close()
    }
}

if (-not (Test-Path (Join-Path $frontendDir 'node_modules'))) {
    Write-Host 'Installing frontend dependencies...' -ForegroundColor Cyan
    npm --prefix $frontendDir install
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}

Write-Host "Starting Spring Boot backend (http://localhost:$backendPort)..." -ForegroundColor Green
Write-Host 'Press Ctrl+C to stop.' -ForegroundColor DarkGray

$backend = $null
$frontend = $null

try {
    $backend = Start-Process -FilePath 'cmd.exe' `
        -ArgumentList '/c', 'mvnw.cmd spring-boot:run' `
        -WorkingDirectory $root `
        -NoNewWindow `
        -PassThru

    Write-Host "Waiting for backend on port $backendPort before starting frontend..." -ForegroundColor Cyan
    $deadline = (Get-Date).AddSeconds($startupTimeoutSeconds)
    $backendReady = $false

    while ((Get-Date) -lt $deadline) {
        if ($backend.HasExited) {
            Write-Host "Backend exited unexpectedly (exit code $($backend.ExitCode)). Frontend will not start." -ForegroundColor Red
            exit $backend.ExitCode
        }

        if (Test-TcpPortOpen -HostName $backendHost -Port $backendPort) {
            $backendReady = $true
            break
        }

        Start-Sleep -Milliseconds 400
    }

    if (-not $backendReady) {
        Write-Host "Timed out waiting for backend on port $backendPort after $startupTimeoutSeconds seconds." -ForegroundColor Red
        exit 1
    }

    Write-Host 'Backend is ready! Starting Vite frontend (http://localhost:5173)...' -ForegroundColor Green

    $frontend = Start-Process -FilePath 'cmd.exe' `
        -ArgumentList '/c', 'npm run dev -- --host' `
        -WorkingDirectory $frontendDir `
        -NoNewWindow `
        -PassThru

    while (-not $backend.HasExited -and -not $frontend.HasExited) {
        Start-Sleep -Milliseconds 300
    }
}
finally {
    Write-Host "`nStopping backend and frontend..." -ForegroundColor Yellow
    foreach ($proc in @($frontend, $backend)) {
        if ($null -ne $proc -and -not $proc.HasExited) {
            & taskkill /PID $proc.Id /T /F 2>$null | Out-Null
        }
    }
}
