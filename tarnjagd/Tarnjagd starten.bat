@echo off
rem Tarnjagd starten: Doppelklick auf diese Datei (Windows)
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js fehlt. Bitte zuerst installieren: https://nodejs.org  ^(LTS-Version^)
  pause
  exit /b
)
if not exist node_modules (
  echo Erster Start: lade benoetigte Dateien ...
  call npm install
)
start "" http://localhost:3000
node server.js
pause
