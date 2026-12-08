// Der Spielraum: alle Regeln, Runden, Treffer, Items und Bots.
// Läuft auf dem Server (Online) UND direkt im Browser (gegen COM, ohne Server).
import { CONFIG, ITEMS, SEEKER_ITEMS, HIDER_ITEMS, HUMAN, QUESTS } from './config.js';
import { MAPS, MAP_BY_ID } from './maps.js';
import { PROPS, propAABBYaw } from './props.js';
import { buildWorld, raycastWorld, rayAABB, humanAABB, findFreeSpot } from './physics.js';
import { CHARACTERS, validChar } from './characters.js';
import { Bot, DIFFICULTIES } from './bots.js';

// 1 gegen 1: kürzere Runden, damit es schnell hin und her geht
export const DUEL = { roundTime: 300, hideTime: 90, itemInterval: 75 };

const finite = v => typeof v === 'number' && Number.isFinite(v);
const r2 = v => Math.round(v * 100) / 100;

export class GameRoom {
  // memory: was die Bots über die Maps gelernt haben (wird von außen gespeichert), onLearn: Speicher-Rückruf
  constructor({ scale = 1, log = () => {}, bots = 0, difficulty = 'normal', memory = {}, onLearn = () => {} } = {}) {
    this.memory = memory && typeof memory === 'object' ? memory : {};
    this.onLearn = onLearn;
    this.quests = []; this.corpses = []; this.noises = [];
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
    // Spielmodus: 'classic' (Teams, bis 10) oder 'duel' (1 gegen 1, Rollen wechseln jede Runde)
    this.mode = 'classic';
    this.savedBots = bots;
    this.duelScore = {};
    this.duelLastSeeker = null;
    this.R = this.rules();
  }

  rules() {
    if (this.mode === 'duel') return { roundTime: DUEL.roundTime, hideTime: DUEL.hideTime, itemInterval: DUEL.itemInterval };
    return { roundTime: CONFIG.roundTime, hideTime: CONFIG.hideTime, itemInterval: CONFIG.itemInterval };
  }

  setMode(mode) {
    if (mode === this.mode || (mode !== 'classic' && mode !== 'duel') || this.phase !== 'lobby') return;
    if (mode === 'duel') { this.savedBots = this.wantBots; this.setBotCount(0); }
    this.mode = mode;
    if (mode === 'classic') this.setBotCount(this.savedBots);
    this.duelScore = {};
    this.duelLastSeeker = null;
    this.R = this.rules();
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
      work: false, workBlock: 0, revived: 0, sprint: false,
      lastShot: 0, lastTransform: 0, shotSeq: 0, tpSeq: 0, disguiseName: '', disguiseChar: 0, pref: 'auto',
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
  removeBots() {
    for (const b of this.bots()) { this.players.delete(b.id); delete this.duelScore[b.id]; }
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
    if (['auto', 'seeker', 'hider'].includes(data?.team)) p.pref = data.team;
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
    delete this.duelScore[id];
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
      bots: this.wantBots, difficulty: this.difficulty, mode: this.mode, score: this.duelScore,
      rules: this.R,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, char: p.char, bot: !!p.bot, pref: p.pref })),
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
        if (isHost && this.mode === 'classic') { this.setBotCount(Number(d)); this.broadcastLobby(); }
        break;
      case 'mode':
        if (isHost) { this.setMode(d); this.broadcastLobby(); }
        break;
      case 'difficulty':
        if (isHost && DIFFICULTIES[d]) { this.difficulty = d; this.broadcastLobby(); }
        break;
      case 'team':
        if (['auto', 'seeker', 'hider'].includes(d)) { p.pref = d; this.broadcastLobby(); }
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
    p.work = !!d.w && p.team === 'hider';
    p.sprint = !!d.s;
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
    this.R = this.rules();
    let list, nSeek, specs = [];
    if (this.mode === 'duel') {
      // zwei Spieler: zuerst Menschen (in Beitritts-Reihenfolge), sonst ein COM-Gegner
      if (this.humans().length >= 2) this.removeBots();
      else if (this.bots().length === 0) this.addBot();
      const all = [...this.humans(), ...this.bots()];
      const duo = all.slice(0, 2);
      specs = all.slice(2);
      if (duo.length === 2) {
        // Rollen wechseln jede Runde; die erste Runde wird ausgelost
        let seeker;
        if (this.duelLastSeeker && duo.some(p => p.id === this.duelLastSeeker)) seeker = duo.find(p => p.id !== this.duelLastSeeker);
        else seeker = duo[Math.floor(Math.random() * 2)];
        list = [seeker, duo.find(p => p !== seeker)];
        this.duelLastSeeker = seeker.id;
        for (const p of duo) this.duelScore[p.id] ||= 0;
      } else list = duo;
      nSeek = list.length === 2 ? 1 : 0;
    } else {
      // Team-Wunsch beachten: erst wer Sucher sein will, dann Zufall, zuletzt wer Verstecker sein will
      const shuffled = [...this.players.values()];
      for (let i = shuffled.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
      const rank = p => (p.pref === 'seeker' ? 0 : p.pref === 'hider' ? 2 : 1);
      list = shuffled.sort((a, b) => rank(a) - rank(b));
      nSeek = list.length === 1 ? 0 : Math.floor(list.length / 2);
    }
    const map = this.map, w = this.world;
    this.round++;
    for (const p of specs) {
      Object.assign(p, { team: 'spec', alive: false, items: [], effects: {}, prop: null });
      p.tpSeq++;
      p.pos = [map.hiderSpawn.x, 4, map.hiderSpawn.z];
    }
    list.forEach((p, i) => {
      const seeker = i < nSeek;
      Object.assign(p, {
        team: seeker ? 'seeker' : 'hider', alive: true, hp: CONFIG.maxHp, ammo: CONFIG.maxAmmo,
        items: [], effects: {}, prop: null, propYaw: 0, lastShot: 0, lastTransform: 0, shotSeq: 0, disguiseName: '',
        vel: [0, 0, 0], onGround: true, stats: { kills: 0, shots: 0, hits: 0, quests: 0, revives: 0 },
        work: false, workBlock: 0, revived: 0,
      });
      p.tpSeq++;
      const sp = seeker ? map.seekerSpawn : map.hiderSpawn;
      const k = seeker ? i : i - nSeek;
      const a = (k / 5) * Math.PI * 2;
      p.pos = findFreeSpot(w, sp.x + Math.cos(a) * sp.r * 0.6, sp.z + Math.sin(a) * sp.r * 0.6);
      p.yaw = seeker ? Math.PI : 0;
      p.propYaw = p.yaw;
    });
    this.setupQuests(list.length - nSeek);
    this.corpses = []; this.noises = [];
    this.phase = 'hide';
    this.roundStart = this.now();
    this.nextItemAt = this.R.itemInterval * this.scale;
    for (const p of list) { this.sendRoundStart(p); p.bot?.reset(); }
    for (const p of specs) this.sendRoundStart(p);
    this.broadcastLobby();
    this.log(`Runde ${this.round} auf ${map.name}: ${nSeek} Sucher, ${list.length - nSeek} Verstecker`);
  }

  // ------------------------------------------------------------ Aufgaben + Wiederbeleben
  setupQuests(nHiders) {
    const st = this.map.quests || [];
    const want = Math.min(st.length, this.mode === 'duel' ? 2 : Math.max(2, Math.min(5, nHiders + 1)));
    const idx = st.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    this.quests = idx.slice(0, want).map(i => ({ i, x: st[i].x, z: st[i].z, type: st[i].type, prog: 0, done: false, workers: 0 }));
  }
  // so viele Aufgaben müssen bis zum Ende geschafft sein (5 → 2, 4 → 2, 3 → 1, 2 → 1)
  questsNeeded() { return this.quests.length ? Math.max(1, Math.floor(this.quests.length / 2)) : 0; }

  questsDone() { return this.quests.filter(q => q.done).length; }

  // Lärm, den Sucher-Bots hören können (Arbeit an Aufgaben, Wiederbeleben, Rennen)
  noise(x, z, loud = 1) {
    this.noises.push({ x, z, loud, t: this.now() });
    if (this.noises.length > 30) this.noises.shift();
  }

  updateWork(dt) {
    if (this.phase !== 'seek') { for (const q of this.quests) q.workers = 0; return; }
    const t = this.now();
    for (const q of this.quests) q.workers = 0;
    for (const c of this.corpses) c.workers = 0;
    for (const p of this.players.values()) {
      if (p.team !== 'hider' || !p.alive || !p.work || t < p.workBlock) continue;
      // Wiederbeleben hat Vorrang
      const c = this.corpses.find(c => Math.hypot(c.x - p.pos[0], c.z - p.pos[2]) < CONFIG.reviveRange);
      if (c) { c.workers++; if (p.prop) p.prop = null; continue; }
      const q = this.quests.find(q => !q.done && Math.hypot(q.x - p.pos[0], q.z - p.pos[2]) < CONFIG.questRange);
      if (q) { q.workers++; q.last = p; if (p.prop) p.prop = null; }
    }
    for (const q of this.quests) {
      if (q.done || !q.workers) continue;
      q.prog += dt * Math.min(2, q.workers) / CONFIG.questTime;
      if (Math.random() < dt * 1.5) this.noise(q.x, q.z, 1);
      if (q.prog >= 1) {
        q.prog = 1; q.done = true;
        if (q.last) q.last.stats.quests++;
        const n = this.questsDone(), all = this.quests.length;
        this.broadcast('msg', { text: `${QUESTS[q.type].icon} ${QUESTS[q.type].name}: erledigt! (${n}/${all})`, big: n === all });
        this.broadcast('questDone', { i: q.i, n, all });
        if (n === all) { this.endRound('hider', 'quests'); return; }
      }
    }
    for (const c of [...this.corpses]) {
      if (!c.workers) continue;
      c.prog += dt / CONFIG.reviveTime;
      if (Math.random() < dt * 1.5) this.noise(c.x, c.z, 0.8);
      if (c.prog >= 1) this.revive(c);
    }
  }

  revive(c) {
    this.corpses = this.corpses.filter(o => o !== c);
    const v = this.players.get(c.id);
    if (!v || v.team !== 'hider' || v.alive || !this.inRound()) return;
    const helper = [...this.players.values()].find(p => p.team === 'hider' && p.alive && p.work &&
      Math.hypot(c.x - p.pos[0], c.z - p.pos[2]) < CONFIG.reviveRange);
    if (helper) helper.stats.revives++;
    Object.assign(v, { alive: true, hp: CONFIG.reviveHp, prop: null, effects: {}, vel: [0, 0, 0], work: false });
    v.revived++;
    v.pos = findFreeSpot(this.world, c.x, c.z);
    v.tpSeq++;
    this.send(v, 'revived', { p: v.pos.slice(), tp: v.tpSeq, hp: v.hp, by: helper?.name || '' });
    this.broadcast('msg', { text: `💚 ${helper ? helper.name : 'Jemand'} hat ${v.name} zurückgeholt!` });
    v.bot?.reset();
  }

  sendRoundStart(p) {
    this.send(p, 'roundStart', {
      mapId: this.mapId, team: p.team, pos: p.pos.slice(), yaw: p.yaw, tp: p.tpSeq,
      hideTime: this.R.hideTime * this.scale, roundTime: this.R.roundTime * this.scale, mode: this.mode,
      quests: this.quests.map(q => ({ i: q.i, x: q.x, z: q.z, type: q.type })), questsNeed: this.questsNeeded(),
    });
  }

  endRound(winner, reason = '') {
    if (!this.inRound()) return;
    this.phase = 'end';
    // Lernen: wo Verstecker überlebt haben, merken sich die Bots als gute Verstecke
    for (const p of this.players.values()) if (p.team === 'hider' && p.alive) this.learn('safe', p.pos);
    this.endAt = this.now() + CONFIG.endTime * 1000;
    if (this.mode === 'duel') {
      for (const p of this.players.values()) if (p.team === winner && p.id in this.duelScore) this.duelScore[p.id]++;
    }
    this.broadcast('roundEnd', {
      winner, mode: this.mode, reason, quests: [this.questsDone(), this.quests.length, this.questsNeeded()],
      score: this.mode === 'duel' ? Object.entries(this.duelScore).filter(([id]) => this.players.has(id))
        .map(([id, n]) => ({ id, name: this.players.get(id).name, wins: n })) : null,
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

  // Bots "studieren" die Maps: Fundorte und sichere Verstecke werden gemerkt (pro Map, max. 60 Punkte)
  learn(kind, pos) {
    const mem = (this.memory[this.mapId] ||= { found: [], safe: [] });
    const list = mem[kind] || (mem[kind] = []);
    const near = list.find(e => Math.hypot(e[0] - pos[0], e[1] - pos[2]) < 3);
    if (near) near[2] = Math.min(9, near[2] + 1);
    else list.push([Math.round(pos[0] * 10) / 10, Math.round(pos[2] * 10) / 10, 1]);
    list.sort((a, b) => b[2] - a[2]);
    if (list.length > 60) list.length = 60;
    this.onLearn(this.memory);
  }

  kill(victim, killer) {
    victim.alive = false;
    victim.hp = 0;
    victim.work = false;
    if (victim.team === 'hider') {
      this.learn('found', victim.pos);
      if (victim.revived < 1) this.corpses.push({ id: victim.id, name: victim.name, x: victim.pos[0], y: victim.pos[1], z: victim.pos[2], prog: 0, workers: 0 });
    }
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
      target.workBlock = t + 1200;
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
      tl: Math.max(0, this.R.roundTime * S - el),
      hl: Math.max(0, this.R.hideTime * S - el),
      ni: this.nextItemAt < this.R.roundTime * S ? Math.max(0, this.nextItemAt - el) : -1,
      qs: this.quests.map(q => [q.i, r2(q.prog), q.done ? 1 : 0, q.workers]),
      cs: this.corpses.map(c => [c.id, c.name, r2(c.x), r2(c.y), r2(c.z), r2(c.prog)]),
      ps: [...this.players.values()].map(p => {
        const ef = {};
        for (const [k, v] of Object.entries(p.effects)) if (v > t) ef[k] = r2((v - t) / 1000);
        return {
          id: p.id, n: p.name, c: p.char, b: !!p.bot, t: p.team, a: p.alive, p: p.pos.map(r2), y: r2(p.yaw), pi: r2(p.pitch),
          pr: p.prop, py: r2(p.propYaw), hp: p.hp, am: p.ammo, ss: p.shotSeq, it: p.items, ef, dn: p.disguiseName, dc: p.disguiseChar,
          w: p.work && this.phase === 'seek' ? 1 : 0, s: p.sprint ? 1 : 0,
        };
      }),
    };
  }

  tick() {
    // echte vergangene Zeit (langsame Geräte ticken seltener), begrenzt gegen große Sprünge
    const S = this.scale, t = this.now();
    const dt = this.lastTick ? Math.min(0.2, Math.max(0.001, (t - this.lastTick) / 1000)) : 1 / CONFIG.netRate;
    this.lastTick = t;
    if (this.inRound()) {
      const el = this.elapsed();
      if (this.phase === 'hide' && el >= this.R.hideTime * S) {
        this.phase = 'seek';
        this.broadcast('msg', { text: 'Die Sucher sind los!', big: true });
      }
      if (this.nextItemAt < this.R.roundTime * S && el >= this.nextItemAt) {
        this.giveItems();
        this.nextItemAt += this.R.itemInterval * S;
      }
      for (const p of this.players.values()) if (p.bot && p.alive && this.inRound()) p.bot.update(dt);
      if (this.inRound()) this.updateWork(dt);
      if (this.inRound() && el >= this.R.roundTime * S) {
        // Zeit um: Verstecker gewinnen nur, wenn genug Aufgaben geschafft sind
        if (this.questsDone() >= this.questsNeeded()) this.endRound('hider', 'time');
        else this.endRound('seeker', 'quests-missing');
      }
    } else if (this.phase === 'end' && this.now() >= this.endAt) {
      this.phase = 'lobby';
      for (const p of this.players.values()) { p.team = 'spec'; p.alive = false; }
      if (this.mode === 'classic') this.setBotCount(this.wantBots);
      else if (this.humans().length >= 2) this.removeBots();
      this.broadcast('toLobby');
      this.broadcastLobby();
    }
    if (this.phase !== 'lobby') this.broadcast('snap', this.snapshot());
  }
}
