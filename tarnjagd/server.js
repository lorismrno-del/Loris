// Tarnjagd – Spielserver für Online-Spiele. Starten mit:  npm start
import express from 'express';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { CONFIG } from './public/shared/config.js';
import { GameRoom } from './public/shared/game.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const SCALE = Number(process.env.TIME_SCALE || 1); // nur zum Testen: 0.1 = alles 10x schneller

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three')));
app.get('/info', (req, res) => res.json({ ips: lanIps(), port: PORT }));

const server = http.createServer(app);
const io = new Server(server, { pingInterval: 5000, pingTimeout: 8000 });

function lanIps() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  }
  return out;
}

const room = new GameRoom({ scale: SCALE, log: m => console.log(m) });

io.on('connection', socket => {
  const conn = { id: socket.id, emit: (ev, data) => socket.emit(ev, data) };
  socket.on('join', data => room.join(conn, data));
  for (const ev of ['map', 'start', 'bots', 'mode', 'difficulty', 'char', 'st', 'transform', 'shoot', 'item']) {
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
  console.log('  Für Freunde über das Internet: siehe ANLEITUNG.md (Tailscale oder Cloudflare Tunnel)');
  console.log('  Fenster offen lassen, solange ihr spielt. Beenden mit Strg+C.\n');
});
