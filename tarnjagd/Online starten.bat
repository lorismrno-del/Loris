@echo off
rem Tarnjagd mit Internet-Link starten: Freunde koennen von ueberall mitspielen (Windows)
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
if exist cloudflared.exe goto run
where cloudflared >nul 2>nul
if not errorlevel 1 goto run
echo Fuer den Internet-Link wird das kostenlose Programm "cloudflared" gebraucht.
set /p OK=Jetzt installieren? (J/N): 
if /i "%OK%"=="J" winget install --id Cloudflare.cloudflared -e --accept-source-agreements --accept-package-agreements
echo Falls es nicht klappt: cloudflared.exe von github.com/cloudflare/cloudflared/releases in diesen Ordner legen.
echo Nach der Installation dieses Fenster schliessen und "Online starten" noch einmal oeffnen.
:run
start "" http://localhost:3000
node server.js --online
pause
