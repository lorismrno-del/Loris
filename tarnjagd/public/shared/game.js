// Der Spielraum: alle Regeln, Runden, Treffer, Items und Bots.
// Läuft auf dem Server (Online) UND direkt im Browser (gegen COM, ohne Server).
import { CONFIG, ITEMS, SEEKER_ITEMS, HIDER_ITEMS, HUMAN } from './config.js';
import { MAPS, MAP_BY_ID } from './maps.js';
import { PROPS, propAABBYaw } from './props.js';
import { buildWorld, raycastWorld, rayAABB, humanAABB, findFreeSpot } from './physics.js';
import { CHARACTERS, validChar } from './characters.js';
import { Bot, DIFFICULTIES } from './bots.js';

const finite = v => typeof v === 'number' && Number.isFinite(v);
const r2 = v => Math.round(v * 100) / 100;

export class GameRoom {
  constructor({ scale = 1, log = () => {}, bots = 0, difficulty = 'normal' } = {}) {
    this.scale = scale;
    this.log = log;
    this.worlds = Object.fromEntries(MAPS.map(m => [m.id, buildWorld(m)]));
    this.phase = 'lobby';
    this.mapId = MAPS[0].id;
    this.roundStart = 0; this.nextItemAt = 0; this.endAt = 0;
    this.hostId = null; this.round = 0;
    this.players = new Map();
    this.difficulty = DIFFICULTIES[difficulty] ? difficulty : 'normal';
    this.botSeq = 0;
    this.wantBots = bots;
  }

  now() { return Date.now(); }
  elapsed() { return (this.now() - this.roundStart) / 1000; }
  get world() { return this.worlds[this.mapId]; }
  get map() { return MAP_BY_ID[this.mapId]; }
  inRound() { return this.phase === 'hide' || this.phase === 'seek'; }
  effActive(p, k) { return (p.effects[k] || 0) > this.now(); }
  humans() { return [...this.players.values()].filter(p => !p.bot); }
  bots() { return [...this.players.values()].filter(p => p.bot); }

  send(p, ev, data) { if (p.conn) p.conn.emit(ev, data); }
  broadcast(ev, data, exceptId) {
    for (const p of this.players.values()) if (p.conn && p.id !== exceptId) p.conn.emit(ev, data);
  }

  newPlayer(id, name, char, conn) {
    return {
      id, conn, name, char, bot: null, team: 'spec', alive: false, hp: CONFIG.maxHp, ammo: CONFIG.maxAmmo,
      items: [], effects: {}, pos: [0, 0, 0], vel: [0, 0, 0], onGround: true, yaw: 0, pitch: 0, prop: null, propYaw: 0,
      lastShot: 0, lastTransform: 0, shotSeq: 0, tpSeq: 0, disguiseName: '', disguiseChar: 0,
      stats: { kills: 0, shots: 0, hits: 0 },
    };
  }

  // ------------------------------------------------------------ Bots
  addBot() {
    if (this.players.size >= CONFIG.maxPlayers) return false;
    const used = new Set([...this.players.values()].map(p => p.char));
    const free = CHARACTERS.map((_, i) => i).filter(i => !used.has(i));
    const char = free.length ? free[Math.floor(Math.random() * free.length)] : Math.floor(Math.random() * CHARACTERS.length);
    const id = 'bot' + (++this.botSeq);
    const p = this.newPlayer(id, `${CHARACTERS[char].name} (COM)`, char, null);
    p.bot = new Bot(this, p);
    this.players.set(id, p);
    if (this.inRound() || this.phase === 'end') p.team = 'spec';
    return true;
  }
  setBotCount(n) {
    n = Math.max(0, Math.min(CONFIG.maxPlayers - this.humans().length, Math.floor(n) || 0));
    this.wantBots = n;
    if (this.phase !== 'lobby') return;
    while (this.bots().length > n) this.players.delete(this.bots().pop().id);
    while (this.bots().length < n && this.addBot());
  }

  // ------------------------------------------------------------ Verbindungen
  join(conn, data) {
    if (this.players.has(conn.id)) return;
    if (this.players.size >= CONFIG.maxPlayers) {
      const b = this.bots().pop();
      if (b && this.phase === 'lobby') { this.players.delete(b.id); this.wantBots = Math.max(0, this.wantBots - 1); }
      else { conn.emit('full'); return; }
    }
    let name = String(data?.name || '').replace(/[<>]/g, '').trim().slice(0, 16);
    if (!name) name = 'Spieler ' + (this.humans().length + 1);
    const char = validChar(data?.char) ? data.char : 0;
    const p = this.newPlayer(conn.id, name, char, conn);
    this.players.set(conn.id, p);
    if (!this.hostId || !this.players.has(this.hostId)) this.hostId = conn.id;
    conn.emit('welcome', { id: conn.id });
    if (this.wantBots && this.phase === 'lobby') this.setBotCount(this.wantBots);
    if (this.phase !== 'lobby') {
      const sp = this.map.hiderSpawn;
      p.pos = [sp.x, 4, sp.z];
      this.sendRoundStart(p);
    }
    this.broadcastLobby();
    this.log(`+ ${name} (${this.players.size}/${CONFIG.maxPlayers})`);
  }

  leave(id) {
    const p = this.players.get(id);
    if (!p) return;
    this.players.delete(id);
    this.log(`- ${p.name}`);
    if (this.hostId === id) this.hostId = this.humans()[0]?.id || null;
    this.broadcast('left', { id: p.id, name: p.name });
    if (this.humans().length === 0) {
      for (const b of this.bots()) this.players.delete(b.id);
      this.phase = 'lobby';
    }
    this.checkWin();
    this.broadcastLobby();
  }

  lobbyState() {
    return {
      phase: this.phase, mapId: this.mapId, hostId: this.hostId, maxPlayers: CONFIG.maxPlayers,
      bots: this.wantBots, difficulty: this.difficulty,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, char: p.char, bot: !!p.bot })),
    };
  }
  broadcastLobby() { this.broadcast('lobby', this.lobbyState()); }

  handle(id, ev, d) {
    const p = this.players.get(id);
    if (!p) return;
    const isHost = id === this.hostId;
    switch (ev) {
      case 'map':
        if (isHost && this.phase === 'lobby' && MAP_BY_ID[d]) { this.mapId = d; this.broadcastLobby(); }
        break;
      case 'start':
        if (isHost && this.phase === 'lobby') this.startRound();
        break;
      case 'bots':
        if (isHost) { this.setBotCount(Number(d)); this.broadcastLobby(); }
        break;
      case 'difficulty':
        if (isHost && DIFFICULTIES[d]) { this.difficulty = d; this.broadcastLobby(); }
        break;
      case 'char':
        if (validChar(d)) { p.char = d; this.broadcastLobby(); }
        break;
      case 'st': this.onState(p, d); break;
      case 'transform': this.transform(p, d?.type); break;
      case 'shoot':
        if (d && Array.isArray(d.o) && Array.isArray(d.d) && d.o.every(finite) && d.d.every(finite)) this.shoot(p, d.o, d.d);
        break;
      case 'item': this.useItem(p, Number(d?.slot)); break;
    }
  }

  onState(p, d) {
    if (!p.alive || !this.inRound()) return;
    if (!d || d.tp !== p.tpSeq || !Array.isArray(d.p) || !d.p.every(finite)) return;
    if (p.team === 'seeker' && this.phase === 'hide') return;
    const H = this.world.half;
    p.pos = [Math.max(-H, Math.min(H, d.p[0])), Math.max(0, Math.min(40, d.p[1])), Math.max(-H, Math.min(H, d.p[2]))];
    if (finite(d.y)) p.yaw = d.y;
    if (finite(d.pi)) p.pitch = d.pi;
    if (finite(d.py)) p.propYaw = d.py;
    this.checkRefill(p);
  }

  checkRefill(p) {
    if (p.team !== 'seeker') return;
    const sp = this.map.seekerSpawn;
    if (Math.hypot(p.pos[0] - sp.x, p.pos[2] - sp.z) < sp.r + 0.5 && p.ammo < CONFIG.maxAmmo) {
      p.ammo = CONFIG.maxAmmo;
      this.send(p, 'refilled');
    }
  }

  // ------------------------------------------------------------ Runde
  startRound() {
    const list = [...this.players.values()];
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    const nSeek = list.length === 1 ? 0 : Math.floor(list.length / 2);
    const map = this.map, w = this.world;
    this.round++;
    list.forEach((p, i) => {
      const seeker = i < nSeek;
      Object.assign(p, {
        team: seeker ? 'seeker' : 'hider', alive: true, hp: CONFIG.maxHp, ammo: CONFIG.maxAmmo,
        items: [], effects: {}, prop: null, propYaw: 0, lastShot: 0, lastTransform: 0, shotSeq: 0, disguiseName: '',
        vel: [0, 0, 0], onGround: true, stats: { kills: 0, shots: 0, hits: 0 },
      });
      p.tpSeq++;
      const sp = seeker ? map.seekerSpawn : map.hiderSpawn;
      const k = seeker ? i : i - nSeek;
      const a = (k / 5) * Math.PI * 2;
      p.pos = findFreeSpot(w, sp.x + Math.cos(a) * sp.r * 0.6, sp.z + Math.sin(a) * sp.r * 0.6);
      p.yaw = seeker ? Math.PI : 0;
      p.propYaw = p.yaw;
    });
    this.phase = 'hide';
    this.roundStart = this.now();
    this.nextItemAt = CONFIG.itemInterval * this.scale;
    for (const p of list) { this.sendRoundStart(p); p.bot?.reset(); }
    this.broadcastLobby();
    this.log(`Runde ${this.round} auf ${map.name}: ${nSeek} Sucher, ${list.length - nSeek} Verstecker`);
  }

  sendRoundStart(p) {
    this.send(p, 'roundStart', {
      mapId: this.mapId, team: p.team, pos: p.pos.slice(), yaw: p.yaw, tp: p.tpSeq,
      hideTime: CONFIG.hideTime * this.scale, roundTime: CONFIG.roundTime * this.scale,
    });
  }

  endRound(winner) {
    if (!this.inRound()) return;
    this.phase = 'end';
    this.endAt = this.now() + CONFIG.endTime * 1000;
    this.broadcast('roundEnd', {
      winner,
      players: [...this.players.values()].filter(p => p.team !== 'spec').map(p => ({
        id: p.id, name: p.name, team: p.team, alive: p.alive, bot: !!p.bot, ...p.stats,
      })),
    });
  }

  checkWin() {
    if (!this.inRound()) return;
    const hiders = [...this.players.values()].filter(p => p.team === 'hider');
    if (hiders.length > 0 && hiders.every(h => !h.alive)) this.endRound('seeker');
  }

  giveItems() {
    for (const p of this.players.values()) {
      if (!p.alive || (p.team !== 'seeker' && p.team !== 'hider')) continue;
      if (p.items.length >= CONFIG.maxItems) continue;
      const pool = p.team === 'seeker' ? SEEKER_ITEMS : HIDER_ITEMS;
      const item = pool[Math.floor(Math.random() * pool.length)];
      p.items.push(item);
      this.send(p, 'gotItem', { item });
    }
  }

  kill(victim, killer) {
    victim.alive = false;
    victim.hp = 0;
    if (killer) killer.stats.kills++;
    this.broadcast('killed', { v: victim.id, vn: victim.name, k: killer?.id, kn: killer?.name });
    this.checkWin();
  }

  hiderBox(h) {
    if (h.prop && !this.effActive(h, 'disguise')) return propAABBYaw(h.prop, h.pos[0], h.pos[1], h.pos[2], h.propYaw);
    return humanAABB(h.pos[0], h.pos[1], h.pos[2], HUMAN.radius + 0.05, HUMAN.height);
  }

  // ------------------------------------------------------------ Aktionen
  transform(p, type) {
    if (!p.alive || p.team !== 'hider') return false;
    if (!PROPS[type] || PROPS[type].noTransform) return false;
    if (this.now() - p.lastTransform < CONFIG.transformCooldown * 1000 * 0.8) return false;
    const near = this.world.props.some(pr => pr.type === type &&
      Math.hypot((pr.min[0] + pr.max[0]) / 2 - p.pos[0], (pr.min[2] + pr.max[2]) / 2 - p.pos[2]) < CONFIG.transformRange + 3);
    if (!near) return false;
    p.prop = type;
    p.lastTransform = this.now();
    return true;
  }

  shoot(p, o, d) {
    if (!p.alive || p.team !== 'seeker' || this.phase !== 'seek') return null;
    const t = this.now();
    if (t - p.lastShot < CONFIG.fireInterval * 1000 * 0.75) return null;
    const unlimited = this.effActive(p, 'ammo');
    if (!unlimited && p.ammo <= 0) return null;
    const eye = [p.pos[0], p.pos[1] + HUMAN.eye, p.pos[2]];
    if (Math.hypot(o[0] - eye[0], o[1] - eye[1], o[2] - eye[2]) > 4) return null;
    const len = Math.hypot(...d);
    if (len < 0.5) return null;
    const dir = d.map(v => v / len);
    p.lastShot = t;
    if (!unlimited) { p.ammo--; p.shotSeq++; }
    p.stats.shots++;

    let best = raycastWorld(this.world, o, dir).t;
    let target = null;
    for (const h of this.players.values()) {
      if (h.team !== 'hider' || !h.alive) continue;
      const b = this.hiderBox(h);
      const ht = rayAABB(o, dir, b.min, b.max, best);
      if (ht !== null && ht < best) { best = ht; target = h; }
    }
    const end = o.map((v, i) => r2(v + dir[i] * best));
    this.broadcast('shot', { id: p.id, o: o.map(r2), e: end }, p.id);
    if (target && !this.effActive(target, 'immune')) {
      target.hp = Math.max(0, target.hp - CONFIG.damage);
      p.stats.hits++;
      this.send(p, 'hit', { kill: target.hp <= 0 });
      this.send(target, 'hurt', { hp: target.hp });
      target.bot?.onHurt(p);
      if (target.hp <= 0) this.kill(target, p);
      return target;
    }
    return null;
  }

  useItem(p, slot) {
    if (!p.alive || !this.inRound()) return false;
    const item = p.items[slot];
    if (!item) return false;
    if (item === 'swap') {
      const others = [...this.players.values()].filter(o => o !== p && o.alive &&
        (o.team === 'hider' || (o.team === 'seeker' && this.phase === 'seek')));
      if (!others.length) { this.send(p, 'msg', { text: 'Niemand zum Tauschen da' }); return false; }
      const o = others[Math.floor(Math.random() * others.length)];
      const a = p.pos, b = o.pos;
      p.pos = b.slice(); o.pos = a.slice();
      p.tpSeq++; o.tpSeq++;
      this.send(p, 'tp', { p: p.pos, tp: p.tpSeq, text: 'Position getauscht!' });
      this.send(o, 'tp', { p: o.pos, tp: o.tpSeq, text: 'Jemand hat mit dir den Platz getauscht!' });
      p.bot?.onTeleport(); o.bot?.onTeleport();
    } else {
      p.effects[item] = this.now() + ITEMS[item].duration * 1000;
      if (item === 'disguise') {
        const seekers = [...this.players.values()].filter(o => o.team === 'seeker');
        const s = seekers[Math.floor(Math.random() * seekers.length)];
        p.disguiseName = s ? s.name : 'Sucher';
        p.disguiseChar = s ? s.char : 0;
      }
    }
    p.items.splice(slot, 1);
    this.send(p, 'itemUsed', { item });
    return true;
  }

  // ------------------------------------------------------------ Takt
  snapshot() {
    const t = this.now(), el = this.elapsed(), S = this.scale;
    return {
      ph: this.phase,
      tl: Math.max(0, CONFIG.roundTime * S - el),
      hl: Math.max(0, CONFIG.hideTime * S - el),
      ni: this.nextItemAt < CONFIG.roundTime * S ? Math.max(0, this.nextItemAt - el) : -1,
      ps: [...this.players.values()].map(p => {
        const ef = {};
        for (const [k, v] of Object.entries(p.effects)) if (v > t) ef[k] = r2((v - t) / 1000);
        return {
          id: p.id, n: p.name, c: p.char, b: !!p.bot, t: p.team, a: p.alive, p: p.pos.map(r2), y: r2(p.yaw), pi: r2(p.pitch),
          pr: p.prop, py: r2(p.propYaw), hp: p.hp, am: p.ammo, ss: p.shotSeq, it: p.items, ef, dn: p.disguiseName, dc: p.disguiseChar,
        };
      }),
    };
  }

  tick() {
    const S = this.scale, dt = 1 / CONFIG.netRate;
    if (this.inRound()) {
      const el = this.elapsed();
      if (this.phase === 'hide' && el >= CONFIG.hideTime * S) {
        this.phase = 'seek';
        this.broadcast('msg', { text: 'Die Sucher sind los!', big: true });
      }
      if (this.nextItemAt < CONFIG.roundTime * S && el >= this.nextItemAt) {
        this.giveItems();
        this.nextItemAt += CONFIG.itemInterval * S;
      }
      for (const p of this.players.values()) if (p.bot && p.alive && this.inRound()) p.bot.update(dt);
      if (this.inRound() && el >= CONFIG.roundTime * S) this.endRound('hider');
    } else if (this.phase === 'end' && this.now() >= this.endAt) {
      this.phase = 'lobby';
      for (const p of this.players.values()) { p.team = 'spec'; p.alive = false; }
      this.setBotCount(this.wantBots);
      this.broadcast('toLobby');
      this.broadcastLobby();
    }
    if (this.phase !== 'lobby') this.broadcast('snap', this.snapshot());
  }
}
