// Texturen werden beim Start im Browser erzeugt (keine Bilddateien nötig).
// Jede Art (kind) hat: Kachelgröße in Metern, Rauheit, Metall-Anteil und optional eine Tiefen-Karte.
import * as THREE from 'three';
import { Q } from './quality.js';

export const KINDS = {
  plain:      { tile: 2,   rough: 0.8 },
  paint:      { tile: 1.5, rough: 0.42, metal: 0.15 },
  plastic:    { tile: 1,   rough: 0.38 },
  glass:      { tile: 1,   rough: 0.06, metal: 0.3 },
  wood:       { tile: 1,   rough: 0.62, nrm: 0.5 },
  planks:     { tile: 2,   rough: 0.55, nrm: 1.2 },
  concrete:   { tile: 4,   rough: 0.92, nrm: 0.7 },
  plaster:    { tile: 2,   rough: 0.95, nrm: 0.4 },
  brick:      { tile: 2,   rough: 0.9,  nrm: 2.2, colored: true },
  grass:      { tile: 3,   rough: 1,    nrm: 0.8 },
  gravel:     { tile: 2,   rough: 0.95, nrm: 1.8 },
  sand:       { tile: 2,   rough: 1,    nrm: 0.6 },
  stone:      { tile: 2.5, rough: 0.8,  nrm: 1.8 },
  metal:      { tile: 1,   rough: 0.42, metal: 0.65, nrm: 0.3 },
  corrugated: { tile: 2,   rough: 0.5,  metal: 0.45, nrm: 3 },
  fabric:     { tile: 0.5, rough: 1,    nrm: 0.8 },
  leaves:     { tile: 1.5, rough: 0.75, nrm: 1.5 },
  bark:       { tile: 1,   rough: 1,    nrm: 3 },
  rock:       { tile: 1.5, rough: 0.9,  nrm: 2 },
  cardboard:  { tile: 0.7, rough: 0.95, nrm: 0.6 },
  tiles:      { tile: 1.2, rough: 0.25, nrm: 1.5 },
  rubber:     { tile: 0.5, rough: 0.9,  nrm: 0.5 },
  clay:       { tile: 0.6, rough: 0.9,  nrm: 0.8 },
  water:      { tile: 4,   rough: 0.04, metal: 0.1, nrm: 1.2 },
  asphalt:    { tile: 3,   rough: 0.88, nrm: 1.1 },
};

// ---------------------------------------------------------------- Rauschen (nahtlos kachelbar)
function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (a, b) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

function makeNoise(seed) {
  const grids = new Map();
  return (u, v, px, py = px) => {
    const key = px * 10000 + py;
    let g = grids.get(key);
    if (!g) {
      const r = rand(seed * 7919 + key);
      g = new Float32Array(px * py);
      for (let i = 0; i < g.length; i++) g[i] = r();
      grids.set(key, g);
    }
    const x = u * px, y = v * py;
    const xi = Math.floor(x), yi = Math.floor(y);
    let xf = x - xi, yf = y - yi;
    const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py;
    const x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
    xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
    const a = g[y0 * px + x0], b = g[y0 * px + x1], c = g[y1 * px + x0], d = g[y1 * px + x1];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}
const N = makeNoise(1), N2 = makeNoise(2);
function fbm(n, u, v, px, py = px, oct = 4) {
  let s = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < oct; i++) { s += n(u, v, px, py) * amp; tot += amp; amp *= 0.5; px *= 2; py *= 2; }
  return s / tot;
}
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const fract = v => v - Math.floor(v);

// ---------------------------------------------------------------- Maler pro Art
// Rückgabe: [r, g, b] oder [r, g, b, höhe] (Werte 0..1). Bei grauen Arten wird mit der Objektfarbe multipliziert.
const PAINT = {
  plain: (u, v) => g(0.9 + 0.1 * fbm(N, u, v, 8)),
  paint: (u, v) => g(0.93 + 0.07 * fbm(N, u, v, 16)),
  plastic: (u, v) => g(0.95 + 0.05 * fbm(N, u, v, 32, 32, 2)),
  glass: () => g(1),
  wood: (u, v) => {
    const t = v * 22 + fbm(N, u, v, 3, 2) * 5;
    const s = 0.5 + 0.5 * Math.sin(t * Math.PI * 2);
    return g(0.72 + 0.16 * s * s + 0.12 * fbm(N2, u, v, 64, 6, 3));
  },
  planks: (u, v) => {
    const rows = 6, row = Math.floor(v * rows), lv = v * rows - row;
    const off = hash(row, 3) * 2, cu = u * 2 + off, plank = Math.floor(cu), lu = fract(cu);
    if (lv < 0.03 || lu < 0.006) return [0.3, 0.3, 0.3, 0];
    const tone = 0.78 + 0.22 * hash(row, plank);
    const t = lv * 6 + fbm(N, u, v, 4, 6) * 3 + hash(plank, row) * 9;
    const s = 0.5 + 0.5 * Math.sin(t * Math.PI * 2);
    const val = tone * (0.85 + 0.1 * s + 0.08 * fbm(N2, u, v, 96, 12, 2));
    return [val, val, val, 0.8 + 0.2 * s];
  },
  concrete: (u, v, x, y) => {
    let val = 0.76 + 0.16 * fbm(N, u, v, 4, 4, 5) - 0.08 * Math.max(0, fbm(N2, u, v, 2, 2, 3) - 0.55) * 3;
    const h = hash(x, y);
    if (h > 0.985) val -= 0.14; else if (h < 0.012) val += 0.08;
    return g(val);
  },
  plaster: (u, v) => g(0.9 + 0.06 * fbm(N, u, v, 16) + 0.04 * fbm(N2, u, v, 64, 64, 2)),
  brick: (u, v) => {
    const rows = 16, row = Math.floor(v * rows), lv = v * rows - row;
    const cu = u * 6 + (row % 2) * 0.5, col = Math.floor(cu), lu = fract(cu);
    const nz = fbm(N, u, v, 32, 32, 3);
    if (lv < 0.1 || lu < 0.035) { const m = 0.68 + 0.1 * nz; return [m, m * 0.97, m * 0.93, 0]; }
    const pal = [[0.62, 0.3, 0.22], [0.55, 0.26, 0.19], [0.68, 0.37, 0.27], [0.5, 0.25, 0.2], [0.6, 0.34, 0.26]];
    const c = pal[Math.floor(hash(col, row) * pal.length)];
    const k = 0.8 + 0.3 * nz;
    return [c[0] * k, c[1] * k, c[2] * k, 0.75 + 0.25 * nz];
  },
  grass: (u, v, x, y) => {
    const val = 0.72 + 0.22 * fbm(N, u, v, 6, 6, 5) + 0.08 * (hash(x, y) - 0.5);
    const dry = clamp((fbm(N2, u, v, 3) - 0.5) * 3);
    return [val * (1 + 0.25 * dry), val, val * (0.85 - 0.1 * dry)];
  },
  gravel: (u, v, x, y) => {
    const st = fbm(N, u, v, 48, 48, 2);
    let val = 0.74 + 0.1 * fbm(N2, u, v, 8);
    if (st > 0.56) val += 0.12 + 0.08 * hash(Math.floor(u * 48), Math.floor(v * 48));
    val += 0.05 * (hash(x, y) - 0.5);
    return [val, val, val, st];
  },
  asphalt: (u, v, x, y) => {
    const st = hash(x, y), patch = fbm(N, u, v, 3, 3, 4);
    let val = 0.62 + 0.12 * patch + 0.1 * (st - 0.5) + 0.06 * fbm(N2, u, v, 64, 64, 2);
    if (st > 0.97) val += 0.18;
    const crack = Math.abs(fbm(N2, u, v, 5, 5, 3) - 0.5) < 0.006 ? -0.25 : 0;
    return [val + crack, val + crack, (val + crack) * 1.02, 0.5 + 0.5 * st + crack];
  },
  sand: (u, v, x, y) => g(0.86 + 0.08 * fbm(N, u, v, 32) + 0.03 * Math.sin((v + fbm(N2, u, v, 4) * 0.2) * 80) + 0.04 * (hash(x, y) - 0.5)),
  stone: (u, v) => {
    const { d1, d2, id } = voronoi(u, v);
    if (d2 - d1 < 0.012) return [0.42, 0.42, 0.42, 0];
    const tone = 0.72 + 0.22 * hash(id, 9);
    const val = tone * (0.88 + 0.12 * fbm(N, u, v, 24, 24, 3));
    return [val, val * 0.98, val * 0.95, 0.6 + 0.4 * Math.min(1, (d2 - d1) * 15)];
  },
  metal: (u, v) => g(0.8 + 0.1 * fbm(N, u, v, 2, 160, 2) + 0.06 * fbm(N2, u, v, 4)),
  corrugated: (u, v) => {
    const s = Math.sin(u * Math.PI * 2 * 20);
    const rust = Math.max(0, fbm(N2, u, v, 3, 3, 4) - 0.6) * 1.6;
    const val = (0.8 + 0.12 * s + 0.06 * fbm(N, u, v, 8)) * (1 - rust * 0.4);
    return [val * (1 + rust * 0.2), val, val * (1 - rust * 0.25), 0.5 + 0.5 * s];
  },
  fabric: (u, v, x, y) => {
    const w = ((x >> 1) + (y >> 1)) % 2 === 0;
    return g((w ? 0.86 : 0.95) + 0.06 * fbm(N, u, v, 16));
  },
  leaves: (u, v, x, y) => {
    const val = 0.55 + 0.45 * fbm(N, u, v, 20, 20, 3);
    const spot = hash(Math.floor(u * 40), Math.floor(v * 40)) > 0.7 ? 0.12 : 0;
    return [val * 0.92 + spot * 0.5, val + spot, val * 0.8, val];
  },
  bark: (u, v) => {
    const f = fbm(N, u, v, 14, 2, 4);
    let val = 0.55 + 0.45 * f;
    if (f < 0.42) val *= 0.55;
    return [val, val * 0.95, val * 0.9, f];
  },
  rock: (u, v) => {
    const f = fbm(N, u, v, 6, 6, 5);
    const crack = Math.abs(fbm(N2, u, v, 5, 5, 3) - 0.5) < 0.015 ? 0.6 : 1;
    const val = (0.62 + 0.38 * f) * crack;
    return [val, val, val * 0.97, f * crack];
  },
  cardboard: (u, v) => g(0.85 + 0.08 * fbm(N, u, v, 32) + 0.03 * Math.sin(u * Math.PI * 2 * 60)),
  tiles: (u, v) => {
    const lu = fract(u * 4), lv = fract(v * 4);
    if (lu < 0.03 || lv < 0.03) return [0.62, 0.62, 0.62, 0];
    const val = 0.96 + 0.04 * fbm(N, u, v, 16, 16, 2) - 0.03 * hash(Math.floor(u * 4), Math.floor(v * 4));
    return [val, val, val, 1];
  },
  rubber: (u, v) => g(0.82 + 0.12 * fbm(N, u, v, 64, 64, 2)),
  clay: (u, v) => g(0.8 + 0.16 * fbm(N, u, v, 16, 16, 4)),
  water: (u, v) => {
    const f = fbm(N, u, v, 6, 6, 4);
    return [0.92 + 0.08 * f, 0.95 + 0.05 * f, 1, f];
  },
};
function g(v) { return [v, v, v]; }

const VPTS = (() => { const r = rand(77); return Array.from({ length: 16 }, () => [r(), r()]); })();
function voronoi(u, v) {
  let d1 = 9, d2 = 9, id = 0;
  for (let i = 0; i < VPTS.length; i++) {
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const dx = VPTS[i][0] + ox - u, dy = VPTS[i][1] + oy - v;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; id = i; } else if (d < d2) d2 = d;
    }
  }
  return { d1, d2, id };
}

// ---------------------------------------------------------------- Texturen bauen
let maxAniso = 1;
export function setAnisotropy(renderer) { maxAniso = Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy()); }

const texCache = new Map();
export function getTextures(kind) {
  if (texCache.has(kind)) return texCache.get(kind);
  const size = Q.tex, paint = PAINT[kind] || PAINT.plain, k = KINDS[kind] || KINDS.plain;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = paint(x / size, y / size, x, y);
      const i = (y * size + x) * 4;
      img.data[i] = clamp(c[0]) * 255; img.data[i + 1] = clamp(c[1]) * 255; img.data[i + 2] = clamp(c[2]) * 255; img.data[i + 3] = 255;
      heights[y * size + x] = c.length > 3 ? c[3] : (c[0] + c[1] + c[2]) / 3;
    }
  }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;
  let normal = null;
  if (Q.nrm && k.nrm) normal = normalFromHeight(heights, size);
  const out = { map, normal };
  texCache.set(kind, out);
  return out;
}

function normalFromHeight(h, size) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  const s = size / 128;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * s, dy = (at(x, y + 1) - at(x, y - 1)) * s;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      img.data[i] = (-dx / l * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255;
      img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAniso;
  return t;
}

// ---------------------------------------------------------------- Materialien
const matCache = new Map();
// vc: Farbe kommt aus den Eckpunkten (viele Teile in einem Zeichenaufruf)
export function material(kind = 'plain', color = 0xffffff, { e = 0, unique = false, vc = false } = {}) {
  const key = `${kind}|${color}|${e}|${vc}`;
  if (!unique && matCache.has(key)) return matCache.get(key);
  const k = KINDS[kind] || KINDS.plain;
  const t = getTextures(kind in KINDS ? kind : 'plain');
  const m = new THREE.MeshStandardMaterial({
    color: k.colored || vc ? 0xffffff : color, map: t.map, roughness: k.rough, metalness: k.metal || 0, vertexColors: vc,
  });
  if (t.normal) { m.normalMap = t.normal; m.normalScale.set(k.nrm, k.nrm); }
  if (e) { m.emissive.set(color); m.emissiveIntensity = e; }
  if (kind === 'water') { m.transparent = true; m.opacity = 0.82; }
  if (!unique) matCache.set(key, m);
  return m;
}

// UV-Koordinaten nach Lage im Raum (damit Texturen überall gleich groß sind)
export function projectUV(geo, tile) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
    let u, v;
    if (ax >= ay && ax >= az) { u = pos.getZ(i); v = pos.getY(i); }
    else if (ay >= az) { u = pos.getX(i); v = pos.getZ(i); }
    else { u = pos.getX(i); v = pos.getY(i); }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// Grashalme für das 3D-Gras
export function grassBladeTexture() {
  if (texCache.has('_blades')) return texCache.get('_blades');
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  ctx.scale(2, 2);
  const r = rand(5);
  for (let i = 0; i < 70; i++) {
    const x = 4 + r() * 120, h = 45 + r() * 80, w = 1 + r() * 1.6, bend = (r() - 0.5) * 34;
    const l = 30 + r() * 22;
    ctx.fillStyle = `hsl(${88 + r() * 22}, ${45 + r() * 20}%, ${l}%)`;
    ctx.beginPath();
    ctx.moveTo(x - w, 128);
    ctx.quadraticCurveTo(x + bend * 0.4, 128 - h * 0.6, x + bend, 128 - h);
    ctx.quadraticCurveTo(x + bend * 0.4 + w * 0.3, 128 - h * 0.6, x + w, 128);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set('_blades', t);
  return t;
}

// Blätter-Büschel für Baumkronen (transparente Karte mit vielen kleinen Blättern)
export function leafTexture() {
  if (texCache.has('_leaves')) return texCache.get('_leaves');
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d');
  const r = rand(17);
  for (let i = 0; i < 150; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 104;
    const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * 0.9;
    const len = 9 + r() * 9, wid = len * (0.38 + r() * 0.15), ang = a + (r() - 0.5) * 1.4;
    const l = 26 + r() * 26 - d * 0.06;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = `hsl(${85 + r() * 30}, ${40 + r() * 25}%, ${l}%)`;
    ctx.beginPath(); ctx.ellipse(len / 2, 0, len / 2, wid / 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `hsla(90, 30%, ${l + 12}%, 0.5)`; ctx.lineWidth = 0.7;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();
    ctx.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  texCache.set('_leaves', t);
  return t;
}
