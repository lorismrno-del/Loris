// COM-Spieler (Bots). Sie benutzen dieselben Regeln wie echte Spieler.
// Sie laufen über eine Wegsuche (nav.js), hören Geräusche, machen Aufgaben, holen Mitspieler zurück
// und merken sich pro Map, wo Verstecker gefunden wurden bzw. überlebt haben (room.memory).
import { CONFIG, HUMAN } from './config.js';
import { PROPS } from './props.js';
import { moveBody, raycastWorld, findFreeSpot } from './physics.js';
import { findPath, walkable } from './nav.js';

export const DIFFICULTIES = {
  leicht: { label: 'Leicht', spot: 0.012, spread: 0.09,  react: 1.0,  testEvery: [4, 8], testRange: 9,  smart: 0.4, hear: 14 },
  normal: { label: 'Normal', spot: 0.032, spread: 0.055, react: 0.6,  testEvery: [3, 6], testRange: 12, smart: 0.75, hear: 20 },
  schwer: { label: 'Schwer', spot: 0.09,  spread: 0.035, react: 0.35, testEvery: [2, 5], testRange: 14, smart: 1, hear: 26 },
};

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const center = pr => [(pr.min[0] + pr.max[0]) / 2, (pr.min[1] + pr.max[1]) / 2, (pr.min[2] + pr.max[2]) / 2];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class Bot {
  constructor(room, p) {
    this.room = room; this.p = p;
    // Persönlichkeit: manche arbeiten lieber Aufgaben ab, andere bleiben lieber versteckt
    this.worker = Math.random();
    this.brave = Math.random();
    this.reset();
  }
  get diff() { return DIFFICULTIES[this.room.difficulty] || DIFFICULTIES.normal; }

  reset() {
    this.state = 'start'; this.dest = null; this.path = null; this.detour = null; this.stuck = 0; this.stuckCount = 0;
    this.plan = null; this.walkT = 0; this.hurt = []; this.attacker = null;
    this.target = null; this.lastSeen = null; this.lostT = 0; this.reactT = 0; this.pauseT = 0;
    this.prevPos = new Map(); this.nextTest = rnd(...this.diff.testEvery); this.burst = null;
    this.itemDelay = rnd(1, 6); this.thinkT = rnd(4, 10); this.job = null; this.alert = 0; this.heard = null;
    this.lookT = 0; this.sprintT = 0; this.stamina = CONFIG.staminaMax; this.tired = false;
    this.p.work = false;
  }
  onHurt(by) { this.hurt.push(this.room.now()); this.attacker = by; }
  onTeleport() {
    this.setDest(null); this.target = null; this.job = null; this.p.work = false;
    this.state = this.p.team === 'hider' ? 'start' : 'patrol';
  }

  height() {
    const p = this.p;
    return p.prop && !this.room.effActive(p, 'disguise') ? Math.max(0.3, PROPS[p.prop].size[1]) : HUMAN.height;
  }
  physics(dt) {
    const steps = Math.ceil(dt / 0.02);
    for (let i = 0; i < steps; i++) moveBody(this.room.world, this.p, dt / steps, HUMAN.radius, this.height());
  }
  stand(dt) {
    this.p.vel[0] = 0; this.p.vel[2] = 0; this.p.sprint = false;
    if (this.stamina !== undefined) this.stamina = Math.min(CONFIG.staminaMax, this.stamina + CONFIG.staminaRegen * dt);
    this.physics(dt);
  }
  turnTo(yaw, dt, rate = 7) {
    const d = angDiff(yaw, this.p.yaw);
    this.p.yaw += Math.sign(d) * Math.min(Math.abs(d), rate * dt);
  }

  // Neues Ziel: Weg dorthin über die Wegsuche
  setDest(pos) {
    this.dest = pos; this.detour = null; this.stuck = 0;
    this.path = pos ? (findPath(this.room.world, this.p.pos, pos) || [pos]) : null;
  }

  // Läuft den Weg zu this.dest ab. Rückgabe: 'arrived' | 'stuck' | 'moving'
  walk(dt, speedMul = 1) {
    const p = this.p, room = this.room;
    if (!this.dest) { this.stand(dt); return 'arrived'; }
    if (!this.path || !this.path.length) this.path = [this.dest];
    const d = this.detour || this.path[0];
    const dx = d[0] - p.pos[0], dz = d[2] - p.pos[2], dist = Math.hypot(dx, dz);
    const last = !this.detour && this.path.length === 1;
    if (dist < (last ? 0.45 : 0.7)) {
      if (this.detour) { this.detour = null; return 'moving'; }
      this.path.shift();
      if (!this.path.length) { this.stand(dt); return 'arrived'; }
      return 'moving';
    }
    // Rennen kostet Ausdauer – genau wie bei echten Spielern
    if (speedMul > 1.05) {
      if (this.tired || this.stamina <= 1) { this.tired = this.stamina < 30; speedMul = Math.min(1, speedMul); }
      else this.stamina = Math.max(0, this.stamina - CONFIG.sprintDrain * dt);
    }
    if (speedMul <= 1.05) { this.stamina = Math.min(CONFIG.staminaMax, this.stamina + CONFIG.staminaRegen * dt); if (this.stamina > 30) this.tired = false; }
    let speed = (p.team === 'seeker' ? CONFIG.seekerSpeed : CONFIG.hiderSpeed) * speedMul;
    if (room.effActive(p, 'speed')) speed *= 1.6;
    p.sprint = speedMul > 1.05;
    const fx = dx / dist, fz = dz / dist, v = Math.min(speed, dist / dt);
    p.vel[0] = fx * v; p.vel[2] = fz * v;
    this.turnTo(Math.atan2(-fx, -fz), dt, 9);
    const bx = p.pos[0], bz = p.pos[2];
    this.physics(dt);
    const moved = Math.hypot(p.pos[0] - bx, p.pos[2] - bz);
    if (moved < v * dt * 0.35) {
      this.stuck += dt;
      if (this.stuck > 0.35 && p.onGround) p.vel[1] = CONFIG.jumpSpeed;
      if (this.stuck > 1.0) {
        this.stuck = 0;
        this.stuckCount++;
        if (this.stuckCount === 2) { this.path = findPath(room.world, p.pos, this.dest) || [this.dest]; return 'moving'; }
        const side = Math.random() < 0.5 ? 1 : -1, r = rnd(1.5, 3);
        this.detour = findFreeSpot(room.world, p.pos[0] - fz * side * r - fx, p.pos[2] + fx * side * r - fz);
        if (this.stuckCount > 4) { this.stuckCount = 0; this.detour = null; return 'stuck'; }
      }
    } else {
      this.stuck = Math.max(0, this.stuck - dt);
    }
    return 'moving';
  }

  update(dt) {
    if (this.p.team === 'hider') this.updateHider(dt);
    else if (this.p.team === 'seeker') this.updateSeeker(dt);
  }

  // Gelerntes für die aktuelle Map
  mem() { return this.room.memory?.[this.room.mapId] || { found: [], safe: [] }; }
  memWeight(list, x, z, r = 3) {
    let w = 0;
    for (const [mx, mz, n] of list) if (Math.hypot(mx - x, mz - z) < r) w += n;
    return w;
  }

  // ================================================================ Verstecker
  seekersNear(pos, r) {
    for (const s of this.room.players.values()) if (s.team === 'seeker' && s.alive && dist2(s.pos, pos) < r) return s;
    return null;
  }

  chooseHideSpot(awayFrom, near = null) {
    const room = this.room, w = room.world, sp = room.map.seekerSpawn, smart = this.diff.smart, mem = this.mem();
    let cands = w.props.filter(pr => !PROPS[pr.type].noTransform && pr.min[1] < 0.2);
    if (near) {
      const close = cands.filter(pr => dist2(center(pr), near) < 14);
      if (close.length >= 3) cands = close;
    }
    const counts = {};
    for (const pr of cands) counts[pr.type] = (counts[pr.type] || 0) + 1;
    const common = cands.filter(pr => counts[pr.type] >= 3);
    // Aus Erfahrung: Stellen, wo schon oft jemand gefunden wurde, meiden; sichere Stellen bevorzugen
    const safe = mem.safe.length && Math.random() < 0.35 * smart ? pick(mem.safe.slice(0, 8)) : null;
    for (let tries = 0; tries < 50; tries++) {
      let pr;
      if (safe && tries < 12) {
        const around = cands.filter(c => Math.hypot(center(c)[0] - safe[0], center(c)[2] - safe[1]) < 5);
        pr = around.length ? pick(around) : pick(cands);
      } else pr = Math.random() < smart && common.length ? pick(common) : pick(cands);
      const c = center(pr);
      if (!near && Math.hypot(c[0] - sp.x, c[2] - sp.z) < (tries < 25 ? 15 : 9)) continue;
      if (awayFrom && dist2(c, awayFrom) < 12 && tries < 35) continue;
      const fw = this.memWeight(mem.found, c[0], c[2]);
      if (fw && tries < 35 && Math.random() < Math.min(0.9, fw * 0.25) * smart) continue;
      const [w0, , d0] = PROPS[pr.type].size;
      const half = Math.max(pr.max[0] - pr.min[0], pr.max[2] - pr.min[2]) / 2;
      const own = Math.max(w0, d0) / 2;
      const a = Math.random() * Math.PI * 2, r = half + own + 0.12;
      const pos = findFreeSpot(w, c[0] + Math.cos(a) * r, c[2] + Math.sin(a) * r, Math.max(HUMAN.radius, own * 0.9), PROPS[pr.type].size[1]);
      if (!walkable(w, pos[0], pos[2])) continue;
      const rot = room.map.props[pr.i].rot || 0;
      return { pos, type: pr.type, yaw: rot * Math.PI / 2 };
    }
    const c = center(pick(cands));
    return { pos: findFreeSpot(w, c[0] + 1.2, c[2]), type: pick(cands).type, yaw: 0 };
  }

  nearestPropType() {
    const p = this.p;
    let best = null, bd = CONFIG.transformRange;
    for (const pr of this.room.world.props) {
      if (PROPS[pr.type].noTransform) continue;
      const d = dist2(center(pr), p.pos);
      if (d < bd) { bd = d; best = pr.type; }
    }
    return best;
  }

  newPlan(awayFrom, state = 'walk', near = null) {
    this.plan = this.chooseHideSpot(awayFrom, near);
    this.setDest(this.plan.pos);
    this.state = state; this.walkT = 0; this.stuckCount = 0; this.job = null; this.p.work = false;
  }

  // Aufgabe oder Wiederbeleben aussuchen (nur in der Jagdphase)
  chooseJob() {
    const room = this.room, p = this.p, smart = this.diff.smart;
    const total = room.R.roundTime * room.scale, left = total - room.elapsed();
    const done = room.questsDone(), need = room.questsNeeded();
    // Mitspieler zurückholen (nicht wenn ein Sucher daneben steht)
    for (const c of room.corpses) {
      if (c.id === p.id) continue;
      if (this.seekersNear([c.x, 0, c.z], 11 - 4 * this.brave)) continue;
      if (dist2([c.x, 0, c.z], p.pos) > 40) continue;
      if (Math.random() < 0.45 + 0.4 * this.brave) return { kind: 'revive', id: c.id, pos: [c.x, 0, c.z] };
    }
    const open = room.quests.filter(q => !q.done);
    if (!open.length) return null;
    // Dringlichkeit: es fehlen Aufgaben und die Zeit wird knapp
    const urgent = done < need ? 1 - Math.max(0, left - 30) / total : 0;
    const want = 0.06 + 0.3 * this.worker + 0.9 * urgent * smart + (room.quests.length - done <= 1 ? 0.3 : 0);
    if (Math.random() > want) return null;
    const scored = open.map(q => {
      const s = this.seekersNear([q.x, 0, q.z], 12 + 10 * smart) ? 100 : 0;
      return { q, cost: dist2([q.x, 0, q.z], p.pos) + s + (q.prog > 0 ? -10 : 0) + rnd(0, 12) };
    }).sort((a, b) => a.cost - b.cost);
    if (scored[0].cost >= 100 && Math.random() < smart) return null;
    const q = scored[0].q;
    return { kind: 'quest', i: q.i, pos: [q.x, 0, q.z] };
  }

  jobValid() {
    const j = this.job, room = this.room;
    if (!j) return false;
    if (j.kind === 'revive') return room.corpses.some(c => c.id === j.id);
    const q = room.quests.find(q => q.i === j.i);
    return q && !q.done;
  }

  updateHider(dt) {
    const p = this.p, room = this.room, now = room.now();
    this.hurt = this.hurt.filter(t => now - t < 2500);
    if (this.state === 'start') this.newPlan(null);

    // Beschossen? (gilt in jedem Zustand)
    if (this.state !== 'flee' && (this.hurt.length >= 4 || (this.hurt.length >= 2 && p.hp < 50) || (this.state === 'work' && this.hurt.length))) {
      const im = p.items.indexOf('immune');
      if (im >= 0 && !room.effActive(p, 'immune') && this.state === 'hide') { room.useItem(p, im); this.hurt = []; return; }
      if (room.effActive(p, 'immune') && this.state === 'hide') { this.stand(dt); return; }
      if (p.hp < 45) { const sw = p.items.indexOf('swap'); if (sw >= 0) { room.useItem(p, sw); this.hurt = []; return; } }
      const dg = p.items.indexOf('disguise');
      if (dg >= 0) room.useItem(p, dg);
      this.hurt = [];
      this.sprintT = 6;
      this.newPlan(this.attacker?.pos, 'flee');
    }

    if (this.state === 'walk' || this.state === 'flee' || this.state === 'toJob') {
      this.walkT += dt;
      this.sprintT -= dt;
      const sprint = this.state === 'flee' ? (this.sprintT > 0 ? CONFIG.sprintMul : 1) : this.state === 'toJob' ? (this.job?.kind === 'revive' ? 1.25 : 1) : 0.85;
      const r = this.walk(dt, sprint);
      p.propYaw = p.yaw;
      if (this.state === 'toJob') {
        if (!this.jobValid()) { this.newPlan(null, 'walk', p.pos); return; }
        const s = this.seekersNear(p.pos, 9 + 6 * this.diff.smart);
        if (s && this.canSeeFrom(s, p)) { this.newPlan(s.pos, 'walk', p.pos); return; }
        if (r === 'arrived' || dist2(p.pos, this.job.pos) < 1.4) { this.state = 'work'; p.prop = null; this.workT = 0; }
        else if (r === 'stuck' || this.walkT > 40) this.newPlan(null, 'walk', p.pos);
        return;
      }
      const hideLeft = room.R.hideTime * room.scale - room.elapsed();
      if (r === 'arrived') {
        if (!room.transform(p, this.plan.type)) { const t = this.nearestPropType(); if (t) room.transform(p, t); }
        p.propYaw = this.plan.yaw + (Math.random() < this.diff.smart ? 0 : rnd(-0.6, 0.6));
        this.state = 'hide';
        this.thinkT = rnd(6, 14);
      } else if (r === 'stuck' || this.walkT > 30) {
        this.newPlan(this.attacker?.pos, this.state);
      } else if (room.phase === 'hide' && hideLeft < 6 && !p.prop) {
        const t = this.nearestPropType();
        if (t && room.transform(p, t)) { this.state = 'hide'; this.thinkT = rnd(4, 10); }
      }
      return;
    }

    if (this.state === 'work') {
      this.stand(dt);
      this.workT += dt;
      p.work = true;
      if (this.job && dist2(p.pos, this.job.pos) > CONFIG.questRange - 0.2) { p.work = false; this.setDest(this.job.pos); this.state = 'toJob'; return; }
      // Umschauen; kommt ein Sucher in Sicht, abbrechen und verstecken
      this.lookT -= dt;
      if (this.lookT <= 0) { this.lookT = rnd(0.8, 2); p.yaw += rnd(-1.5, 1.5); }
      const s = this.seekersNear(p.pos, 10 + 12 * this.diff.smart * (1 - this.brave * 0.4));
      if (s && this.canSeeFrom(s, p)) { p.work = false; this.sprintT = 2; this.newPlan(s.pos, 'flee', p.pos); return; }
      if (!this.jobValid() || this.workT > CONFIG.questTime * 2.5) {
        p.work = false;
        this.job = null;
        // nächste Aufgabe gleich anschließen oder wieder verstecken
        const next = Math.random() < 0.5 ? this.chooseJob() : null;
        if (next) { this.job = next; this.setDest(next.pos); this.state = 'toJob'; this.walkT = 0; }
        else this.newPlan(null, 'walk', p.pos);
      }
      return;
    }

    // Versteckt: still stehen, ab und zu überlegen, ob eine Aufgabe dran ist
    this.stand(dt);
    p.work = false;
    if (room.phase !== 'seek') return;
    this.thinkT -= dt;
    if (this.thinkT <= 0) {
      this.thinkT = rnd(5, 12);
      if (this.seekersNear(p.pos, 12 + 8 * this.diff.smart)) return; // jetzt lieber nicht bewegen
      const job = this.chooseJob();
      if (job) { this.job = job; this.setDest(job.pos); this.state = 'toJob'; this.walkT = 0; this.stuckCount = 0; }
    }
  }

  // Sieht der Sucher s den Spieler p?
  canSeeFrom(s, p) {
    const e = [s.pos[0], s.pos[1] + HUMAN.eye, s.pos[2]];
    const c = [p.pos[0], p.pos[1] + 1, p.pos[2]];
    const d = [c[0] - e[0], c[1] - e[1], c[2] - e[2]], l = Math.hypot(...d);
    if (l < 0.01) return true;
    const r = raycastWorld(this.room.world, e, d.map(v => v / l), l);
    return r.t >= l - 0.6;
  }

  // ================================================================ Sucher
  eye() { const p = this.p; return [p.pos[0], p.pos[1] + HUMAN.eye, p.pos[2]]; }
  hiderCenter(h) {
    const hh = h.prop && !this.room.effActive(h, 'disguise') ? PROPS[h.prop].size[1] : HUMAN.height;
    return [h.pos[0], h.pos[1] + hh * 0.5, h.pos[2]];
  }
  canSee(point, maxD = 40) {
    const e = this.eye();
    const d = [point[0] - e[0], point[1] - e[1], point[2] - e[2]], l = Math.hypot(...d);
    if (l > maxD || l < 0.01) return l < 0.01;
    const r = raycastWorld(this.room.world, e, d.map(v => v / l), l);
    return r.t >= l - 0.6;
  }
  aimAt(point, dt = 1) {
    const p = this.p, e = this.eye();
    const dx = point[0] - e[0], dy = point[1] - e[1], dz = point[2] - e[2], h = Math.hypot(dx, dz);
    this.turnTo(Math.atan2(-dx, -dz), dt, 10);
    p.pitch = Math.atan2(dy, h);
    return Math.abs(angDiff(Math.atan2(-dx, -dz), p.yaw)) < 0.12;
  }
  fireAt(point, spreadMul = 1) {
    const e = this.eye();
    const d = [point[0] - e[0], point[1] - e[1], point[2] - e[2]], l = Math.hypot(...d);
    const s = this.diff.spread * spreadMul;
    const dir = d.map(v => v / l + (Math.random() + Math.random() - 1) * s);
    return this.room.shoot(this.p, e, dir);
  }
  useItemIf(name) {
    const i = this.p.items.indexOf(name);
    if (i >= 0) this.room.useItem(this.p, i);
  }

  updateSeeker(dt) {
    const p = this.p, room = this.room;
    if (room.phase === 'hide') { this.stand(dt); p.yaw += dt * 0.4; return; }
    const unlimited = room.effActive(p, 'ammo');
    this.alert = Math.max(0, this.alert - dt);
    // Items
    this.itemDelay -= dt;
    if (this.itemDelay <= 0) {
      this.itemDelay = rnd(2, 5);
      if (!this.target) this.useItemIf('vision');
      if (this.target && p.ammo < 25) this.useItemIf('ammo');
      if (this.state === 'refill' || (this.target && dist2(p.pos, this.target.pos) > 12)) this.useItemIf('speed');
    }
    // Munition leer -> zurück zum Spawn
    if (!unlimited && p.ammo <= 0 && this.state !== 'refill') {
      const sp = room.map.seekerSpawn;
      this.state = 'refill'; this.target = null; this.burst = null;
      this.setDest([sp.x, 0, sp.z]);
    }
    if (this.state === 'refill') {
      const r = this.walk(dt, 1.2);
      room.checkRefill(p);
      if (p.ammo >= CONFIG.maxAmmo) { this.state = 'patrol'; this.setDest(null); }
      else if (r === 'stuck' || r === 'arrived') { const sp = room.map.seekerSpawn; this.setDest([sp.x, 0, sp.z]); }
      return;
    }
    if (this.burst) { this.doBurst(dt); return; }
    if (!this.target) { this.perceive(dt); this.listen(); }
    if (this.target) this.chase(dt);
    else this.patrol(dt);
  }

  // Geräusche (Arbeit an Aufgaben, Wiederbeleben) hören und hingehen
  listen() {
    const p = this.p, room = this.room, now = room.now();
    for (let i = room.noises.length - 1; i >= 0; i--) {
      const n = room.noises[i];
      if (now - n.t > 2500) break;
      const d = Math.hypot(n.x - p.pos[0], n.z - p.pos[2]);
      if (d > this.diff.hear * n.loud) continue;
      if (this.heard && Math.hypot(this.heard[0] - n.x, this.heard[2] - n.z) < 3 && this.state === 'investigate') return;
      this.heard = [n.x, 0, n.z];
      this.state = 'investigate'; this.alert = 6;
      this.setDest(findFreeSpot(room.world, n.x + rnd(-1.5, 1.5), n.z + rnd(-1.5, 1.5)));
      this.pauseT = 0;
      return;
    }
  }

  perceive(dt) {
    const p = this.p, room = this.room;
    const vision = room.effActive(p, 'vision');
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    for (const h of room.players.values()) {
      if (h.team !== 'hider' || !h.alive) continue;
      const prev = this.prevPos.get(h.id);
      const speed = prev ? dist2(prev, h.pos) / dt : 0;
      this.prevPos.set(h.id, h.pos.slice());
      const c = this.hiderCenter(h);
      const dx = c[0] - p.pos[0], dz = c[2] - p.pos[2], d = Math.hypot(dx, dz);
      if (d > (vision ? 45 : 32)) continue;
      if (!vision && d > 4 && (dx * fx + dz * fz) / d < 0.15) continue; // nicht im Blickfeld
      if (!this.canSee(c, 50)) continue;
      const disguised = room.effActive(h, 'disguise');
      let rate;
      if (vision) rate = 4;
      else if (speed > 0.8) rate = disguised ? 0.25 : 2.5;
      else if (h.work) rate = 2.5;
      else if (!h.prop && !disguised) rate = 3;
      else if (disguised) rate = 0.04;
      else {
        rate = this.diff.spot / (1 + (d * d) / 10);
        // Erfahrene Sucher: ein Objekt, das dort normalerweise nicht steht, fällt auf
        if (this.diff.smart >= 0.75 && !room.world.props.some(pr => pr.type === h.prop && dist2(center(pr), h.pos) < 1.2)) rate *= 1 + this.diff.smart;
        if (this.alert > 0) rate *= 2;
      }
      if (Math.random() < rate * dt) { this.lock(h); break; }
    }
  }
  lock(h) {
    this.target = h; this.lostT = 0; this.reactT = this.diff.react * rnd(0.8, 1.3); this.lastSeen = h.pos.slice();
  }

  chase(dt) {
    const p = this.p, h = this.target;
    if (!h.alive || h.team !== 'hider') { this.target = null; this.setDest(null); this.alert = 4; return; }
    const c = this.hiderCenter(h);
    if (this.canSee(c, 50)) {
      this.lastSeen = h.pos.slice(); this.lostT = 0;
      const d = dist2(p.pos, h.pos);
      const moving = d > 7;
      if (moving) {
        if (!this.dest || dist2(this.dest, h.pos) > 2.5) this.setDest(h.pos.slice());
        this.walk(dt, d > 14 ? CONFIG.sprintMul * 0.9 : 0.9);
      } else this.stand(dt);
      const onTarget = this.aimAt(c, dt);
      this.reactT -= dt;
      // im Laufen trifft man schlechter
      if (this.reactT <= 0 && onTarget) this.fireAt(c, (d > 15 ? 1.4 : 1) * (moving ? 1.9 : 1));
    } else {
      this.lostT += dt;
      if (!this.dest || dist2(this.dest, this.lastSeen) > 1) this.setDest(this.lastSeen);
      if (this.walk(dt, 1.1) === 'arrived' || this.lostT > 5) {
        this.target = null; this.setDest(null); this.alert = 6;
        this.pauseT = rnd(0.8, 1.8);
        this.startTestBurst(true);
      }
    }
  }

  // Wohin als Nächstes? Aufgaben bewachen, Geister belauern, gelernte Verstecke prüfen, sonst herumsuchen
  patrolTarget() {
    const room = this.room, smart = this.diff.smart, mem = this.mem(), p = this.p;
    const roll = Math.random();
    const open = room.quests.filter(q => !q.done);
    if (room.corpses.length && roll < 0.2 * smart) {
      const c = pick(room.corpses);
      return findFreeSpot(room.world, c.x + rnd(-4, 4), c.z + rnd(-4, 4));
    }
    if (open.length && roll < 0.38 * smart) {
      // bevorzugt Aufgaben, an denen schon gearbeitet wurde
      const q = open.slice().sort((a, b) => b.prog - a.prog + rnd(-0.3, 0.3))[0];
      return findFreeSpot(room.world, q.x + rnd(-4, 4), q.z + rnd(-4, 4));
    }
    if (mem.found.length && roll < 0.55 * smart) {
      const [x, z] = pick(mem.found.slice(0, 10));
      return findFreeSpot(room.world, x + rnd(-2, 2), z + rnd(-2, 2));
    }
    // irgendwo bei Objekten, eher nicht da, wo man gerade war
    for (let i = 0; i < 6; i++) {
      const c = center(pick(room.world.props));
      if (dist2(c, p.pos) < 6 && i < 5) continue;
      return findFreeSpot(room.world, c[0] + rnd(-2, 2), c[2] + rnd(-2, 2));
    }
    return findFreeSpot(room.world, rnd(-room.map.half + 4, room.map.half - 4), rnd(-room.map.half + 4, room.map.half - 4));
  }

  patrol(dt) {
    const p = this.p;
    if (this.pauseT > 0) {
      // stehen bleiben und sich umschauen wie ein Mensch
      this.pauseT -= dt; this.stand(dt);
      this.lookT -= dt;
      if (this.lookT <= 0) { this.lookT = rnd(0.4, 1.1); this.lookYaw = p.yaw + rnd(-1.6, 1.6); }
      if (this.lookYaw !== undefined) this.turnTo(this.lookYaw, dt, 3.5);
    } else {
      if (!this.dest) { this.setDest(this.patrolTarget()); this.state = 'patrol'; }
      const r = this.walk(dt, this.state === 'investigate' ? 1.2 : rnd(0.75, 0.85));
      if (r === 'arrived') {
        this.setDest(null);
        this.pauseT = this.state === 'investigate' ? rnd(1.5, 3) : rnd(0.4, 1.6);
        if (this.state === 'investigate') this.startTestBurst(true);
        this.state = 'patrol';
      } else if (r === 'stuck') this.setDest(null);
    }
    // Testschüsse auf verdächtige Objekte
    this.nextTest -= dt * (this.alert > 0 ? 2 : 1);
    if (this.nextTest <= 0) {
      this.nextTest = rnd(...this.diff.testEvery);
      this.startTestBurst();
    }
  }

  startTestBurst(alerted = false) {
    const p = this.p, room = this.room, range = this.diff.testRange * (alerted ? 1.2 : 1);
    const cands = [];
    for (const pr of room.world.props) {
      if (PROPS[pr.type].noTransform) continue;
      const c = center(pr);
      if (dist2(c, p.pos) < range) cands.push({ point: c });
    }
    for (const h of room.players.values()) {
      if (h.team !== 'hider' || !h.alive || !h.prop || dist2(h.pos, p.pos) >= range) continue;
      cands.push({ point: this.hiderCenter(h), hider: h });
      // wer aufpasst, schaut sich Objekte an, die vorher nicht da waren
      if (alerted || Math.random() < this.diff.smart * 0.5) cands.push({ point: this.hiderCenter(h), hider: h });
    }
    for (let i = 0; i < 6 && cands.length; i++) {
      const c = cands.splice(Math.floor(Math.random() * cands.length), 1)[0];
      if (this.canSee(c.point, 20)) { this.burst = { point: c.point, n: 2 + Math.floor(Math.random() * 2), t: 0.35 }; return; }
    }
  }

  doBurst(dt) {
    const b = this.burst;
    this.stand(dt);
    const on = this.aimAt(b.point, dt);
    b.t -= dt;
    if (b.t > 0 || !on) return;
    const hit = this.fireAt(b.point, 0.4);
    b.n--;
    b.t = CONFIG.fireInterval + 0.02;
    if (hit) { this.burst = null; this.lock(hit); this.reactT = 0; return; }
    if (b.n <= 0) this.burst = null;
  }
}
