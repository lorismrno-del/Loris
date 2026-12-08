// Tarnjagd – Spielserver. Starten mit:  npm start
import express from 'express';
import http from 'http';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import { CONFIG, ITEMS, SEEKER_ITEMS, HIDER_ITEMS, HUMAN } from './shared/config.js';
import { MAPS, MAP_BY_ID } from './shared/maps.js';
import { PROPS, propAABBYaw } from './shared/props.js';
import { buildWorld, raycastWorld, rayAABB, humanAABB, findFreeSpot } from './shared/physics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const SCALE = Number(process.env.TIME_SCALE || 1); // nur zum Testen: 0.1 = alles 10x schneller

const app = express();
app.use(express.static(path.join(__dirname, 'public')));
app.use('/shared', express.static(path.join(__dirname, 'shared')));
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

const worlds = Object.fromEntries(MAPS.map(m => [m.id, buildWorld(m)]));
const game = { phase: 'lobby', mapId: MAPS[0].id, roundStart: 0, nextItemAt: 0, endAt: 0, hostId: null, round: 0 };
const players = new Map();

const now = () => Date.now();
const elapsed = () => (now() - game.roundStart) / 1000;
const world = () => worlds[game.mapId];
const finite = v => typeof v === 'number' && Number.isFinite(v);
const effActive = (p, k) => (p.effects[k] || 0) > now();

function newPlayer(socket, name) {
  return {
    id: socket.id, socket, name, team: 'spec', alive: false, hp: CONFIG.maxHp, ammo: CONFIG.maxAmmo,
    items: [], effects: {}, pos: [0, 0, 0], yaw: 0, pitch: 0, prop: null, propYaw: 0,
    lastShot: 0, lastTransform: 0, shotSeq: 0, tpSeq: 0, disguiseName: '',
    stats: { kills: 0, shots: 0, hits: 0 },
  };
}

function lobbyState() {
  return {
    phase: game.phase, mapId: game.mapId, hostId: game.hostId, maxPlayers: CONFIG.maxPlayers,
    players: [...players.values()].map(p => ({ id: p.id, name: p.name })),
  };
}
const broadcastLobby = () => io.emit('lobby', lobbyState());

function hiderBox(h) {
  if (h.prop && !effActive(h, 'disguise')) return propAABBYaw(h.prop, h.pos[0], h.pos[1], h.pos[2], h.propYaw);
  return humanAABB(h.pos[0], h.pos[1], h.pos[2], HUMAN.radius + 0.05, HUMAN.height);
}

function startRound() {
  const list = [...players.values()];
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const nSeek = list.length === 1 ? 0 : Math.floor(list.length / 2);
  const map = MAP_BY_ID[game.mapId], w = world();
  game.round++;
  list.forEach((p, i) => {
    const seeker = i < nSeek;
    Object.assign(p, {
      team: seeker ? 'seeker' : 'hider', alive: true, hp: CONFIG.maxHp, ammo: CONFIG.maxAmmo,
      items: [], effects: {}, prop: null, propYaw: 0, lastShot: 0, lastTransform: 0, shotSeq: 0, disguiseName: '',
      stats: { kills: 0, shots: 0, hits: 0 },
    });
    p.tpSeq++;
    const sp = seeker ? map.seekerSpawn : map.hiderSpawn;
    const k = seeker ? i : i - nSeek;
    const a = (k / 5) * Math.PI * 2;
    p.pos = findFreeSpot(w, sp.x + Math.cos(a) * sp.r * 0.6, sp.z + Math.sin(a) * sp.r * 0.6);
    p.yaw = seeker ? Math.PI : 0;
  });
  game.phase = 'hide';
  game.roundStart = now();
  game.nextItemAt = CONFIG.itemInterval * SCALE;
  for (const p of list) sendRoundStart(p);
  broadcastLobby();
  console.log(`Runde ${game.round} auf ${map.name}: ${nSeek} Sucher, ${list.length - nSeek} Verstecker`);
}

function sendRoundStart(p) {
  p.socket.emit('roundStart', {
    mapId: game.mapId, team: p.team, pos: p.pos, yaw: p.yaw, tp: p.tpSeq,
    hideTime: CONFIG.hideTime * SCALE, roundTime: CONFIG.roundTime * SCALE,
  });
}

function endRound(winner) {
  if (game.phase !== 'hide' && game.phase !== 'seek') return;
  game.phase = 'end';
  game.endAt = now() + CONFIG.endTime * 1000;
  io.emit('roundEnd', {
    winner,
    players: [...players.values()].filter(p => p.team !== 'spec').map(p => ({
      id: p.id, name: p.name, team: p.team, alive: p.alive, ...p.stats,
    })),
  });
}

function checkWin() {
  if (game.phase !== 'hide' && game.phase !== 'seek') return;
  const hiders = [...players.values()].filter(p => p.team === 'hider');
  if (hiders.length > 0 && hiders.every(h => !h.alive)) endRound('seeker');
  if (players.size === 0) { game.phase = 'lobby'; }
}

function giveItems() {
  for (const p of players.values()) {
    if (!p.alive || (p.team !== 'seeker' && p.team !== 'hider')) continue;
    if (p.items.length >= CONFIG.maxItems) continue;
    const pool = p.team === 'seeker' ? SEEKER_ITEMS : HIDER_ITEMS;
    const item = pool[Math.floor(Math.random() * pool.length)];
    p.items.push(item);
    p.socket.emit('gotItem', { item });
  }
}

function kill(victim, killer) {
  victim.alive = false;
  victim.hp = 0;
  if (killer) killer.stats.kills++;
  io.emit('killed', { v: victim.id, vn: victim.name, k: killer?.id, kn: killer?.name });
  checkWin();
}

const r2 = v => Math.round(v * 100) / 100;
function snapshot() {
  const t = now(), el = elapsed();
  const remain = k => Math.max(0, (k - t) / 1000);
  return {
    ph: game.phase,
    tl: Math.max(0, CONFIG.roundTime * SCALE - el),
    hl: Math.max(0, CONFIG.hideTime * SCALE - el),
    ni: game.nextItemAt < CONFIG.roundTime * SCALE ? Math.max(0, game.nextItemAt - el) : -1,
    ps: [...players.values()].map(p => {
      const ef = {};
      for (const [k, v] of Object.entries(p.effects)) if (v > t) ef[k] = r2(remain(v));
      return {
        id: p.id, n: p.name, t: p.team, a: p.alive, p: p.pos.map(r2), y: r2(p.yaw), pi: r2(p.pitch),
        pr: p.prop, py: r2(p.propYaw), hp: p.hp, am: p.ammo, ss: p.shotSeq, it: p.items, ef, dn: p.disguiseName,
      };
    }),
  };
}

io.on('connection', socket => {
  const me = () => players.get(socket.id);

  socket.on('join', data => {
    if (me()) return;
    if (players.size >= CONFIG.maxPlayers) { socket.emit('full'); return; }
    let name = String(data?.name || '').replace(/[<>]/g, '').trim().slice(0, 16);
    if (!name) name = 'Spieler ' + (players.size + 1);
    const p = newPlayer(socket, name);
    players.set(socket.id, p);
    if (!game.hostId || !players.has(game.hostId)) game.hostId = socket.id;
    socket.emit('welcome', { id: socket.id });
    if (game.phase === 'hide' || game.phase === 'seek' || game.phase === 'end') {
      const sp = MAP_BY_ID[game.mapId].hiderSpawn;
      p.pos = [sp.x, 4, sp.z];
      sendRoundStart(p);
    }
    broadcastLobby();
    console.log(`+ ${name} (${players.size}/${CONFIG.maxPlayers})`);
  });

  socket.on('map', id => {
    const p = me();
    if (!p || p.id !== game.hostId || game.phase !== 'lobby' || !MAP_BY_ID[id]) return;
    game.mapId = id;
    broadcastLobby();
  });

  socket.on('start', () => {
    const p = me();
    if (!p || p.id !== game.hostId || game.phase !== 'lobby' || players.size < 1) return;
    startRound();
  });

  socket.on('st', d => {
    const p = me();
    if (!p || !p.alive || (game.phase !== 'hide' && game.phase !== 'seek')) return;
    if (!d || d.tp !== p.tpSeq || !Array.isArray(d.p) || !d.p.every(finite)) return;
    if (p.team === 'seeker' && game.phase === 'hide') return; // Sucher warten im Spawn
    const H = world().half;
    p.pos = [Math.max(-H, Math.min(H, d.p[0])), Math.max(0, Math.min(40, d.p[1])), Math.max(-H, Math.min(H, d.p[2]))];
    if (finite(d.y)) p.yaw = d.y;
    if (finite(d.pi)) p.pitch = d.pi;
    if (finite(d.py)) p.propYaw = d.py;
    if (p.team === 'seeker') {
      const sp = MAP_BY_ID[game.mapId].seekerSpawn;
      if (Math.hypot(p.pos[0] - sp.x, p.pos[2] - sp.z) < sp.r + 0.5 && p.ammo < CONFIG.maxAmmo) {
        p.ammo = CONFIG.maxAmmo;
        socket.emit('refilled');
      }
    }
  });

  socket.on('transform', d => {
    const p = me();
    if (!p || !p.alive || p.team !== 'hider') return;
    const type = d?.type;
    if (!PROPS[type] || PROPS[type].noTransform) return;
    if (now() - p.lastTransform < CONFIG.transformCooldown * 1000 * 0.8) return;
    const near = world().props.some(pr => pr.type === type &&
      Math.hypot((pr.min[0] + pr.max[0]) / 2 - p.pos[0], (pr.min[2] + pr.max[2]) / 2 - p.pos[2]) < CONFIG.transformRange + 3);
    if (!near) return;
    p.prop = type;
    p.lastTransform = now();
  });

  socket.on('shoot', d => {
    const p = me();
    if (!p || !p.alive || p.team !== 'seeker' || game.phase !== 'seek') return;
    if (!d || !Array.isArray(d.o) || !Array.isArray(d.d) || !d.o.every(finite) || !d.d.every(finite)) return;
    const t = now();
    if (t - p.lastShot < CONFIG.fireInterval * 1000 * 0.75) return;
    const unlimited = effActive(p, 'ammo');
    if (!unlimited && p.ammo <= 0) return;
    const eye = [p.pos[0], p.pos[1] + HUMAN.eye, p.pos[2]];
    if (Math.hypot(d.o[0] - eye[0], d.o[1] - eye[1], d.o[2] - eye[2]) > 4) return;
    const len = Math.hypot(...d.d);
    if (len < 0.5) return;
    const dir = d.d.map(v => v / len);
    p.lastShot = t;
    if (!unlimited) { p.ammo--; p.shotSeq++; }
    p.stats.shots++;

    let { t: best } = raycastWorld(world(), d.o, dir);
    let target = null;
    for (const h of players.values()) {
      if (h.team !== 'hider' || !h.alive) continue;
      const b = hiderBox(h);
      const ht = rayAABB(d.o, dir, b.min, b.max, best);
      if (ht !== null && ht < best) { best = ht; target = h; }
    }
    const end = d.o.map((v, i) => r2(v + dir[i] * best));
    socket.broadcast.emit('shot', { id: p.id, o: d.o.map(r2), e: end });
    if (target && !effActive(target, 'immune')) {
      target.hp = Math.max(0, target.hp - CONFIG.damage);
      p.stats.hits++;
      socket.emit('hit', { kill: target.hp <= 0 });
      target.socket.emit('hurt', { hp: target.hp });
      if (target.hp <= 0) kill(target, p);
    }
  });

  socket.on('item', d => {
    const p = me();
    if (!p || !p.alive || (game.phase !== 'hide' && game.phase !== 'seek')) return;
    const slot = Number(d?.slot);
    const item = p.items[slot];
    if (!item) return;
    if (item === 'swap') {
      const others = [...players.values()].filter(o => o !== p && o.alive &&
        (o.team === 'hider' || (o.team === 'seeker' && game.phase === 'seek')));
      if (!others.length) { socket.emit('msg', { text: 'Niemand zum Tauschen da' }); return; }
      const o = others[Math.floor(Math.random() * others.length)];
      const a = p.pos, b = o.pos;
      p.pos = b; o.pos = a;
      p.tpSeq++; o.tpSeq++;
      p.socket.emit('tp', { p: p.pos, tp: p.tpSeq, text: 'Position getauscht!' });
      o.socket.emit('tp', { p: o.pos, tp: o.tpSeq, text: 'Jemand hat mit dir den Platz getauscht!' });
    } else {
      p.effects[item] = now() + ITEMS[item].duration * 1000;
      if (item === 'disguise') {
        const seekers = [...players.values()].filter(o => o.team === 'seeker');
        p.disguiseName = seekers.length ? seekers[Math.floor(Math.random() * seekers.length)].name : 'Sucher';
      }
    }
    p.items.splice(slot, 1);
    socket.emit('itemUsed', { item });
  });

  socket.on('disconnect', () => {
    const p = me();
    if (!p) return;
    players.delete(socket.id);
    console.log(`- ${p.name} (${players.size}/${CONFIG.maxPlayers})`);
    if (game.hostId === socket.id) game.hostId = players.keys().next().value || null;
    io.emit('left', { id: p.id, name: p.name });
    if (players.size === 0) game.phase = 'lobby';
    checkWin();
    broadcastLobby();
  });
});

setInterval(() => {
  if (game.phase === 'hide' || game.phase === 'seek') {
    const el = elapsed();
    if (game.phase === 'hide' && el >= CONFIG.hideTime * SCALE) {
      game.phase = 'seek';
      io.emit('msg', { text: 'Die Sucher sind los!', big: true });
    }
    if (game.nextItemAt < CONFIG.roundTime * SCALE && el >= game.nextItemAt) {
      giveItems();
      game.nextItemAt += CONFIG.itemInterval * SCALE;
    }
    if (el >= CONFIG.roundTime * SCALE) endRound('hider');
  } else if (game.phase === 'end' && now() >= game.endAt) {
    game.phase = 'lobby';
    for (const p of players.values()) { p.team = 'spec'; p.alive = false; }
    io.emit('toLobby');
    broadcastLobby();
  }
  if (game.phase !== 'lobby') io.emit('snap', snapshot());
}, 1000 / CONFIG.netRate);

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  TARNJAGD läuft!\n');
  console.log(`  Auf diesem PC:      http://localhost:${PORT}`);
  for (const ip of lanIps()) console.log(`  Im gleichen WLAN:   http://${ip}:${PORT}`);
  console.log('\n  Für Freunde über das Internet: siehe ANLEITUNG.md (Tailscale oder Cloudflare Tunnel)\n');
});
