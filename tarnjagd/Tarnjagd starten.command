#!/bin/bash
# Tarnjagd starten: Doppelklick auf diese Datei (Mac)
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js fehlt. Bitte zuerst installieren: https://nodejs.org (LTS-Version)"
  read -r -p "Enter zum Schließen"
  exit 1
fi
[ -d node_modules ] || { echo "Erster Start: lade benötigte Dateien ..."; npm install; }
(sleep 2; open http://localhost:3000) &
node server.js
