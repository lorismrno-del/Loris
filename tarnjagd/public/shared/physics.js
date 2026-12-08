// Gemeinsame Physik für Server und Browser: Kollision und Strahlen (Schüsse).
import { PROPS, propAABB } from './props.js';
import { CONFIG } from './config.js';

export function buildWorld(map) {
  const boxes = [];
  for (const b of map.boxes) {
    if (b.noCollide) continue;
    boxes.push({ min: [b.x - b.w / 2, b.y, b.z - b.d / 2], max: [b.x + b.w / 2, b.y + b.h, b.z + b.d / 2] });
  }
  const props = map.props.map((p, i) => {
    const a = propAABB(p.type, p.x, p.y || 0, p.z, p.rot || 0);
    const entry = { i, type: p.type, min: a.min, max: a.max, prop: true };
    boxes.push(entry);
    return entry;
  });
  return { boxes, props, half: map.half };
}

// Strahl gegen Box, liefert Abstand t oder null
export function rayAABB(o, d, min, max, maxT = Infinity) {
  let tmin = 0, tmax = maxT;
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) {
      if (o[a] < min[a] || o[a] > max[a]) return null;
    } else {
      const inv = 1 / d[a];
      let t1 = (min[a] - o[a]) * inv, t2 = (max[a] - o[a]) * inv;
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}

export function raycastWorld(world, o, d, maxT = CONFIG.shootRange, filter) {
  let best = maxT, hit = null;
  for (const b of world.boxes) {
    if (filter && !filter(b)) continue;
    const t = rayAABB(o, d, b.min, b.max, best);
    if (t !== null && t < best) { best = t; hit = b; }
  }
  // Boden
  if (d[1] < -1e-6) {
    const t = -o[1] / d[1];
    if (t > 0 && t < best) { best = t; hit = { ground: true }; }
  }
  return { t: best, hit };
}

function overlaps(x, y, z, r, h, b) {
  return x + r > b.min[0] && x - r < b.max[0] && y + h > b.min[1] && y < b.max[1] && z + r > b.min[2] && z - r < b.max[2];
}

export function blockedAt(world, x, y, z, r, h) {
  for (const b of world.boxes) if (overlaps(x, y, z, r, h, b)) return true;
  return false;
}

const STEP = 0.45;

// s = { pos:[x,y,z], vel:[x,y,z], onGround }
export function moveBody(world, s, dt, r, h) {
  const p = s.pos;
  for (const axis of [0, 2]) {
    const delta = s.vel[axis] * dt;
    if (!delta) continue;
    p[axis] += delta;
    for (const b of world.boxes) {
      if (!overlaps(p[0], p[1], p[2], r, h, b)) continue;
      const top = b.max[1];
      if (top - p[1] <= STEP && s.onGround && !blockedAt(world, p[0], top + 0.001, p[2], r, h)) {
        p[1] = top + 0.001;
        continue;
      }
      if (delta > 0) p[axis] = b.min[axis] - r - 1e-4;
      else p[axis] = b.max[axis] + r + 1e-4;
    }
  }
  // Weltgrenze
  const lim = world.half - r - 0.05;
  p[0] = Math.max(-lim, Math.min(lim, p[0]));
  p[2] = Math.max(-lim, Math.min(lim, p[2]));

  s.vel[1] -= CONFIG.gravity * dt;
  p[1] += s.vel[1] * dt;
  s.onGround = false;
  for (const b of world.boxes) {
    if (!overlaps(p[0], p[1], p[2], r, h, b)) continue;
    if (s.vel[1] <= 0) { p[1] = b.max[1]; s.onGround = true; }
    else { p[1] = b.min[1] - h; }
    s.vel[1] = 0;
  }
  if (p[1] <= 0) { p[1] = 0; s.vel[1] = 0; s.onGround = true; }
  // Kleiner Bodenkontakt-Test, damit Treppen sauber funktionieren
  if (!s.onGround && s.vel[1] <= 0) {
    for (const b of world.boxes) {
      if (overlaps(p[0], p[1] - 0.02, p[2], r, h, b)) { s.onGround = true; break; }
    }
  }
}

export function humanAABB(x, y, z, r, h) {
  return { min: [x - r, y, z - r], max: [x + r, y + h, z + r] };
}

export { PROPS };

// Freien Platz in der Nähe finden (für Spawns / Teleport)
export function findFreeSpot(world, x, z, r = 0.4, h = 1.8) {
  for (let ring = 0; ring < 12; ring++) {
    const n = ring === 0 ? 1 : ring * 8;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const px = x + Math.cos(a) * ring * 0.8, pz = z + Math.sin(a) * ring * 0.8;
      if (Math.abs(px) > world.half - 1 || Math.abs(pz) > world.half - 1) continue;
      if (!blockedAt(world, px, 0.01, pz, r, h)) return [px, 0, pz];
    }
  }
  return [x, 0, z];
}
