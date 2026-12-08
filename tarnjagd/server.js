// Tarnjagd – Spielserver für Online-Spiele. Starten mit:  npm start
import express from 'express';
import http from 'http';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { CONFIG } from './public/shared/config.js';
import { GameRoom } from './public/shared/game.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const SCALE = Number(process.env.TIME_SCALE || 1); // nur zum Testen: 0.1 = alles 10x schneller
const ONLINE = process.argv.includes('--online') || process.env.ONLINE === '1';

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three')));
let tunnelUrl = '';
app.get('/info', (req, res) => res.json({ ips: lanIps(), port: PORT, tunnel: tunnelUrl }));

const server = http.createServer(app);
const io = new Server(server, { pingInterval: 5000, pingTimeout: 8000 });

function lanIps() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  }
  return out;
}

// Gedächtnis der COM-Spieler: bleibt zwischen Spielen erhalten (Datei neben dem Spiel)
const MEM_FILE = path.join(__dirname, 'bot-gedaechtnis.json');
let memory = {};
try { memory = JSON.parse(fs.readFileSync(MEM_FILE, 'utf8')); } catch { memory = {}; }
let memTimer = null;
const onLearn = mem => {
  clearTimeout(memTimer);
  memTimer = setTimeout(() => fs.writeFile(MEM_FILE, JSON.stringify(mem), () => {}), 2000);
};

const room = new GameRoom({ scale: SCALE, log: m => console.log(m), memory, onLearn });

io.on('connection', socket => {
  const conn = { id: socket.id, emit: (ev, data) => socket.emit(ev, data) };
  socket.on('join', data => room.join(conn, data));
  for (const ev of ['map', 'start', 'bots', 'mode', 'team', 'difficulty', 'char', 'st', 'transform', 'shoot', 'item']) {
    socket.on(ev, data => room.handle(socket.id, ev, data));
  }
  socket.on('disconnect', () => room.leave(socket.id));
});

setInterval(() => room.tick(), 1000 / CONFIG.netRate);

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  TARNJAGD läuft!\n');
  console.log(`  Auf diesem PC:      http://localhost:${PORT}`);
  for (const ip of lanIps()) console.log(`  Im gleichen WLAN:   http://${ip}:${PORT}   <- diese Adresse am Laptop/Handy deines Mitspielers öffnen`);
  console.log('\n  Windows fragt beim ersten Start nach der Firewall: "Private Netzwerke" erlauben, sonst klappt das WLAN-Spiel nicht.');
  if (ONLINE) startTunnel();
  else console.log('  Für Freunde über das Internet: "Online starten" benutzen (siehe ANLEITUNG.md)');
  console.log('  Fenster offen lassen, solange ihr spielt. Beenden mit Strg+C.\n');
});

// ------------------------------------------------------------------ Internet-Link (Cloudflare Quick Tunnel)
// Mit  node server.js --online  (oder "Online starten.bat") bekommt das Spiel einen Link,
// über den Freunde von überall mitspielen können. Braucht das kostenlose Programm "cloudflared".
function startTunnel() {
  const local = ['cloudflared.exe', 'cloudflared'].map(f => path.join(__dirname, f)).find(f => fs.existsSync(f));
  const cmd = local || 'cloudflared';
  console.log('  Starte Internet-Link …');
  let proc;
  try {
    proc = spawn(cmd, ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`], { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch { return tunnelMissing(); }
  proc.on('error', tunnelMissing);
  const scan = buf => {
    const m = String(buf).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
    if (m && !tunnelUrl) {
      tunnelUrl = m[0];
      console.log(`\n  🌐 INTERNET-LINK für Freunde:  ${tunnelUrl}`);
      console.log('     Diesen Link schicken – er gilt, solange dieses Fenster offen ist.\n');
    }
  };
  proc.stdout.on('data', scan);
  proc.stderr.on('data', scan);
  proc.on('exit', () => { if (tunnelUrl) console.log('  Internet-Link wurde beendet.'); tunnelUrl = ''; });
  process.on('exit', () => proc.kill());
  process.on('SIGINT', () => { proc.kill(); process.exit(0); });
}
function tunnelMissing() {
  console.log('\n  Für den Internet-Link fehlt das Programm "cloudflared".');
  console.log('  Windows: in der Eingabeaufforderung  winget install Cloudflare.cloudflared  eingeben');
  console.log('           oder cloudflared.exe von https://github.com/cloudflare/cloudflared/releases in diesen Ordner legen.');
  console.log('  Mac:     brew install cloudflared');
  console.log('  Danach "Online starten" noch einmal öffnen. Im gleichen WLAN klappt es auch ohne.\n');
}
