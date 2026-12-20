@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

set "JAR="
for %%F in ("quizmaster-*.jar") do (
    echo %%~nxF | findstr /i /e ".original" >nul || (
        set "JAR=%%~fF"
        goto :found
    )
)
for %%F in ("target\quizmaster-*.jar") do (
    echo %%~nxF | findstr /i /e ".original" >nul || (
        set "JAR=%%~fF"
        goto :found
    )
)

:found
if not defined JAR (
    echo Could not find quizmaster-*.jar in this folder or in target\.
    echo Put run.bat next to the downloaded JAR, or run .\build.ps1 to build it first.
    pause
    exit /b 1
)

where java >nul 2>nul
if errorlevel 1 (
    echo Java 25 is not installed or not on PATH.
    echo Install Eclipse Temurin 25 JRE from https://adoptium.net/
    pause
    exit /b 1
)

echo Starting Quizmaster from "%JAR%"...
echo Close this window or press Ctrl+C to stop.
echo.
java -jar "%JAR%" %*
if errorlevel 1 (
    echo.
    echo Quizmaster exited with an error. Make sure Java 25 is installed ^(java -version^).
    pause
)
