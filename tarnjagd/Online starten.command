#!/bin/bash
# Tarnjagd mit Internet-Link starten (Mac): Freunde können von überall mitspielen
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js fehlt. Bitte zuerst installieren: https://nodejs.org (LTS-Version)"
  read -r -p "Enter zum Schließen"
  exit 1
fi
[ -d node_modules ] || { echo "Erster Start: lade benötigte Dateien ..."; npm install; }
if ! command -v cloudflared >/dev/null 2>&1 && [ ! -x ./cloudflared ]; then
  echo "Für den Internet-Link fehlt cloudflared. Installieren mit:  brew install cloudflared"
fi
(sleep 2; open http://localhost:3000) &
node server.js --online
