// COM-Spieler (Bots). Sie benutzen dieselben Regeln wie echte Spieler.
import { CONFIG, HUMAN } from './config.js';
import { PROPS } from './props.js';
import { moveBody, raycastWorld, findFreeSpot } from './physics.js';

export const DIFFICULTIES = {
  leicht: { label: 'Leicht', spot: 0.015, spread: 0.09,  react: 1.0,  testEvery: [4, 8], testRange: 9,  smart: 0.4 },
  normal: { label: 'Normal', spot: 0.04,  spread: 0.055, react: 0.6,  testEvery: [3, 6], testRange: 12, smart: 0.75 },
  schwer: { label: 'Schwer', spot: 0.09,  spread: 0.035, react: 0.35, testEvery: [2, 5], testRange: 14, smart: 1 },
};

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const center = pr => [(pr.min[0] + pr.max[0]) / 2, (pr.min[1] + pr.max[1]) / 2, (pr.min[2] + pr.max[2]) / 2];

export class Bot {
  constructor(room, p) { this.room = room; this.p = p; this.reset(); }
  get diff() { return DIFFICULTIES[this.room.difficulty] || DIFFICULTIES.normal; }

  reset() {
    this.state = 'start'; this.dest = null; this.detour = null; this.stuck = 0; this.stuckCount = 0;
    this.plan = null; this.walkT = 0; this.hurt = []; this.attacker = null;
    this.target = null; this.lastSeen = null; this.lostT = 0; this.reactT = 0; this.pauseT = 0;
    this.prevPos = new Map(); this.nextTest = rnd(...this.diff.testEvery); this.burst = null;
    this.itemDelay = rnd(1, 6);
  }
  onHurt(by) { this.hurt.push(this.room.now()); this.attacker = by; }
  onTeleport() {
    this.dest = null; this.detour = null; this.target = null;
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
  stand(dt) { this.p.vel[0] = 0; this.p.vel[2] = 0; this.physics(dt); }

  // Läuft Richtung this.dest. Rückgabe: 'arrived' | 'stuck' | 'moving'
  walk(dt, speedMul = 1) {
    const p = this.p, room = this.room;
    const d = this.detour || this.dest;
    const dx = d[0] - p.pos[0], dz = d[2] - p.pos[2], dist = Math.hypot(dx, dz);
    if (dist < 0.45) {
      if (this.detour) { this.detour = null; return 'moving'; }
      this.stand(dt);
      return 'arrived';
    }
    let speed = (p.team === 'seeker' ? CONFIG.seekerSpeed : CONFIG.hiderSpeed) * speedMul;
    if (room.effActive(p, 'speed')) speed *= 1.6;
    const fx = dx / dist, fz = dz / dist, v = Math.min(speed, dist / dt);
    p.vel[0] = fx * v; p.vel[2] = fz * v;
    p.yaw = Math.atan2(-fx, -fz);
    const bx = p.pos[0], bz = p.pos[2];
    this.physics(dt);
    const moved = Math.hypot(p.pos[0] - bx, p.pos[2] - bz);
    if (moved < v * dt * 0.35) {
      this.stuck += dt;
      if (this.stuck > 0.35 && p.onGround) p.vel[1] = CONFIG.jumpSpeed;
      if (this.stuck > 1.0) {
        this.stuck = 0;
        this.stuckCount++;
        // seitlich ausweichen
        const side = Math.random() < 0.5 ? 1 : -1, r = rnd(2, 4);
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

  // ================================================================ Verstecker
  chooseHideSpot(awayFrom) {
    const room = this.room, w = room.world, sp = room.map.seekerSpawn;
    const cands = w.props.filter(pr => !PROPS[pr.type].noTransform && pr.min[1] < 0.2);
    const counts = {};
    for (const pr of cands) counts[pr.type] = (counts[pr.type] || 0) + 1;
    const common = cands.filter(pr => counts[pr.type] >= 3);
    for (let tries = 0; tries < 40; tries++) {
      const pr = Math.random() < this.diff.smart && common.length ? pick(common) : pick(cands);
      const c = center(pr);
      if (Math.hypot(c[0] - sp.x, c[2] - sp.z) < (tries < 25 ? 15 : 9)) continue;
      if (awayFrom && dist2(c, awayFrom) < 12 && tries < 30) continue;
      const [w0, , d0] = PROPS[pr.type].size;
      const half = Math.max(pr.max[0] - pr.min[0], pr.max[2] - pr.min[2]) / 2;
      const own = Math.max(w0, d0) / 2;
      const a = Math.random() * Math.PI * 2, r = half + own + 0.12;
      const pos = findFreeSpot(w, c[0] + Math.cos(a) * r, c[2] + Math.sin(a) * r, Math.max(HUMAN.radius, own * 0.9), PROPS[pr.type].size[1]);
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

  newPlan(awayFrom, state = 'walk') {
    this.plan = this.chooseHideSpot(awayFrom);
    this.dest = this.plan.pos; this.detour = null;
    this.state = state; this.walkT = 0; this.stuckCount = 0;
  }

  updateHider(dt) {
    const p = this.p, room = this.room, now = room.now();
    this.hurt = this.hurt.filter(t => now - t < 2500);
    if (this.state === 'start') this.newPlan(null);

    if (this.state === 'walk' || this.state === 'flee') {
      this.walkT += dt;
      const r = this.walk(dt, this.state === 'flee' ? 1 : 0.85);
      p.propYaw = p.yaw;
      const hideLeft = room.R.hideTime * room.scale - room.elapsed();
      if (r === 'arrived') {
        if (!room.transform(p, this.plan.type)) { const t = this.nearestPropType(); if (t) room.transform(p, t); }
        p.propYaw = this.plan.yaw + (Math.random() < this.diff.smart ? 0 : rnd(-0.6, 0.6));
        this.state = 'hide';
      } else if (r === 'stuck' || this.walkT > 30) {
        this.newPlan(this.attacker?.pos, this.state);
      } else if (room.phase === 'hide' && hideLeft < 6 && !p.prop) {
        const t = this.nearestPropType();
        if (t && room.transform(p, t)) this.state = 'hide';
      }
      return;
    }

    // Versteckt: still stehen
    this.stand(dt);
    if (this.hurt.length >= 4 || (this.hurt.length >= 2 && p.hp < 50)) {
      const im = p.items.indexOf('immune');
      if (im >= 0 && !room.effActive(p, 'immune')) { room.useItem(p, im); this.hurt = []; return; }
      if (room.effActive(p, 'immune')) return; // wie ein normales Objekt weiter stillhalten
      if (p.hp < 45) { const sw = p.items.indexOf('swap'); if (sw >= 0) { room.useItem(p, sw); this.hurt = []; return; } }
      const dg = p.items.indexOf('disguise');
      if (dg >= 0) room.useItem(p, dg);
      this.hurt = [];
      this.newPlan(this.attacker?.pos, 'flee');
    }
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
  aimAt(point) {
    const p = this.p, e = this.eye();
    const dx = point[0] - e[0], dy = point[1] - e[1], dz = point[2] - e[2], h = Math.hypot(dx, dz);
    p.yaw = Math.atan2(-dx, -dz);
    p.pitch = Math.atan2(dy, h);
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
      this.dest = [sp.x, 0, sp.z]; this.detour = null;
    }
    if (this.state === 'refill') {
      const r = this.walk(dt);
      room.checkRefill(p);
      if (p.ammo >= CONFIG.maxAmmo) { this.state = 'patrol'; this.dest = null; }
      else if (r === 'stuck') this.detour = null;
      return;
    }
    if (this.burst) { this.doBurst(dt); return; }
    if (!this.target) this.perceive(dt);
    if (this.target) this.chase(dt);
    else this.patrol(dt);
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
      if (d > (vision ? 45 : 30)) continue;
      if (!vision && d > 4 && (dx * fx + dz * fz) / d < 0.15) continue; // nicht im Blickfeld
      if (!this.canSee(c, 50)) continue;
      const disguised = room.effActive(h, 'disguise');
      let rate;
      if (vision) rate = 4;
      else if (speed > 0.8) rate = disguised ? 0.25 : 2.5;
      else if (!h.prop && !disguised) rate = 3;
      else if (disguised) rate = 0.04;
      else rate = this.diff.spot / (1 + (d * d) / 10);
      if (Math.random() < rate * dt) { this.lock(h); break; }
    }
  }
  lock(h) {
    this.target = h; this.lostT = 0; this.reactT = this.diff.react; this.lastSeen = h.pos.slice();
  }

  chase(dt) {
    const p = this.p, h = this.target;
    if (!h.alive || h.team !== 'hider') { this.target = null; this.dest = null; return; }
    const c = this.hiderCenter(h);
    if (this.canSee(c, 50)) {
      this.lastSeen = h.pos.slice(); this.lostT = 0;
      const d = dist2(p.pos, h.pos);
      if (d > 7) { this.dest = h.pos.slice(); this.walk(dt, 0.9); } else this.stand(dt);
      this.aimAt(c);
      this.reactT -= dt;
      if (this.reactT <= 0) this.fireAt(c, d > 15 ? 1.4 : 1);
    } else {
      this.lostT += dt;
      this.dest = this.lastSeen;
      if (this.walk(dt) === 'arrived' || this.lostT > 4) { this.target = null; this.dest = null; }
    }
  }

  patrol(dt) {
    const p = this.p, room = this.room;
    if (this.pauseT > 0) {
      this.pauseT -= dt; this.stand(dt); p.yaw += dt * 1.2;
    } else {
      if (!this.dest) {
        const pr = pick(room.world.props);
        const c = center(pr);
        this.dest = findFreeSpot(room.world, c[0] + rnd(-2, 2), c[2] + rnd(-2, 2));
        this.detour = null;
      }
      const r = this.walk(dt, 0.8);
      if (r === 'arrived') { this.dest = null; this.pauseT = rnd(0.5, 1.8); }
      else if (r === 'stuck') this.dest = null;
    }
    // Testschüsse auf verdächtige Objekte
    this.nextTest -= dt;
    if (this.nextTest <= 0) {
      this.nextTest = rnd(...this.diff.testEvery);
      this.startTestBurst();
    }
  }

  startTestBurst() {
    const p = this.p, room = this.room;
    const cands = [];
    for (const pr of room.world.props) {
      if (PROPS[pr.type].noTransform) continue;
      const c = center(pr);
      if (dist2(c, p.pos) < this.diff.testRange) cands.push({ point: c });
    }
    for (const h of room.players.values()) {
      if (h.team === 'hider' && h.alive && h.prop && dist2(h.pos, p.pos) < this.diff.testRange) cands.push({ point: this.hiderCenter(h), hider: h });
    }
    for (let i = 0; i < 6 && cands.length; i++) {
      const c = cands.splice(Math.floor(Math.random() * cands.length), 1)[0];
      if (this.canSee(c.point, 20)) { this.burst = { point: c.point, n: 2 + Math.floor(Math.random() * 2), t: 0.35 }; return; }
    }
  }

  doBurst(dt) {
    const b = this.burst;
    this.stand(dt);
    this.aimAt(b.point);
    b.t -= dt;
    if (b.t > 0) return;
    const hit = this.fireAt(b.point, 0.4);
    b.n--;
    b.t = CONFIG.fireInterval + 0.02;
    if (hit) { this.burst = null; this.lock(hit); this.reactT = 0; return; }
    if (b.n <= 0) this.burst = null;
  }
}
