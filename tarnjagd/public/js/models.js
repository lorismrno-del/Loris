// 3D-Modelle: Objekte, Spielfiguren, Waffe, Map und Gras.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { PROPS } from '../shared/props.js';
import { CHARACTERS } from '../shared/characters.js';
import { Q } from './quality.js';
import { KINDS, material, projectUV, grassBladeTexture, leafTexture } from './textures.js';

export const FX_LAYER = 1; // Namensschilder, Gras, Effekte (ohne Umgebungsverdeckung)

// ---------------------------------------------------------------- Geometrie
function blobGeometry(r, seed = 1, amp = 0.16) {
  let g = new THREE.IcosahedronGeometry(r, Q.seg >= 2 ? (r > 0.8 ? 5 : 4) : (r > 0.8 ? 3 : 2));
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const pos = g.attributes.position, v = new THREE.Vector3();
  const ph = [seed * 1.7, seed * 2.3, seed * 3.1, seed * 0.7];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const n = Math.sin(v.x * 3.1 + ph[0]) * Math.sin(v.y * 2.7 + ph[1]) * Math.sin(v.z * 3.3 + ph[2])
      + 0.45 * Math.sin(v.x * 7.3 + v.z * 5.1 + ph[3]) * Math.sin(v.y * 6.7 + ph[0])
      + 0.18 * Math.sin(v.x * 17.1 + ph[1]) * Math.sin(v.y * 15.3 + ph[2]) * Math.sin(v.z * 16.7 + ph[3]);
    v.multiplyScalar(r * (1 + amp * n));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

function rawGeometry(p, R = Q.radial) {
  switch (p.s) {
    case 'box': {
      const rad = p.rad ?? Math.min(0.025, Math.min(p.w, p.h, p.d) * 0.2);
      if (rad > 0.004) return new RoundedBoxGeometry(p.w, p.h, p.d, Q.seg, Math.min(rad, Math.min(p.w, p.h, p.d) / 2 - 0.001));
      return new THREE.BoxGeometry(p.w, p.h, p.d);
    }
    case 'cyl': return new THREE.CylinderGeometry(p.rt, p.rb, p.h, R);
    case 'sph': return new THREE.SphereGeometry(p.r, R, Math.round(R * 0.7));
    case 'cone': return new THREE.ConeGeometry(p.r, p.h, R);
    case 'blob': return blobGeometry(p.r, p.seed, p.amp);
    case 'torus': return new THREE.TorusGeometry(p.R, p.t, Math.max(8, R / 2), R);
    case 'cap': return new THREE.CapsuleGeometry(p.r, p.l, 4, Math.max(8, R - 4));
  }
  return new THREE.BoxGeometry(0.1, 0.1, 0.1);
}

const geoCache = new Map();
export function partGeometry(p, radial = Q.radial) {
  const radius = (p.s === 'sph' || p.s === 'blob' || p.s === 'cap' || p.s === 'cone') ? p.r : '';
  const key = [p.s, p.w, p.h, p.d, p.rt, p.rb, p.R, p.t, p.l, radius, p.rad, p.seed, p.amp, p.m, radial].join('|');
  let g = geoCache.get(key);
  if (!g) {
    g = rawGeometry(p, radial);
    projectUV(g, (KINDS[p.m] || KINDS.plain).tile);
    geoCache.set(key, g);
  }
  return g;
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function partMatrix(p) {
  const rot = p.s === 'sph' || p.s === 'blob' || p.s === 'cap' ? p.rot : p.r;
  _q.identity();
  if (Array.isArray(rot)) _q.setFromEuler(_e.set(rot[0], rot[1], rot[2]));
  return new THREE.Matrix4().compose(_v.set(p.x, p.y, p.z), _q, _s.set(p.sx || 1, p.sy || 1, p.sz || 1));
}

function partMesh(p, unique, radial) {
  const mesh = new THREE.Mesh(partGeometry(p, radial), material(p.m, p.c, { e: p.e, unique }));
  mesh.applyMatrix4(partMatrix(p));
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.part = { m: p.m, c: p.c, e: p.e || 0 };
  return mesh;
}

// Geometrien mit Eckpunkt-Farbe zusammenfügen (Farbe im linearen Farbraum)
const _col = new THREE.Color();
function withColor(geo, color, colored) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
  _col.set(colored ? 0xffffff : color);
  const n = g.attributes.position.count, arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = _col.r; arr[i * 3 + 1] = _col.g; arr[i * 3 + 2] = _col.b; }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

// Alle Teile direkt in einer Gruppe pro Material-Art zu einem Mesh zusammenfassen:
// aus ~60 Zeichenaufrufen pro Figur werden ein paar wenige.
function mergeGroup(group, unique) {
  const buckets = new Map();
  for (const m of [...group.children]) {
    if (!m.isMesh || !m.userData.part) continue;
    const { m: kind, c, e } = m.userData.part;
    const key = e ? `${kind}|${c}|${e}` : kind;
    if (!buckets.has(key)) buckets.set(key, { kind, c, e, geos: [] });
    m.updateMatrix();
    const g = withColor(m.geometry, c, (KINDS[kind] || KINDS.plain).colored);
    g.applyMatrix4(m.matrix);
    buckets.get(key).geos.push(g);
    group.remove(m);
    if (unique) m.material.dispose();
  }
  for (const { kind, c, e, geos } of buckets.values()) {
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    const mesh = new THREE.Mesh(merged, e ? material(kind, c, { e, unique }) : material(kind, 0xffffff, { unique, vc: true }));
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.merged = true;
    group.add(mesh);
  }
}
function disposeMerged(root) {
  root.traverse(o => { if (o.isMesh && o.userData.merged) o.geometry.dispose(); });
}
export { disposeMerged };

export function buildProp(type, unique = false) {
  const g = new THREE.Group();
  for (const p of PROPS[type].parts) g.add(partMesh(p, unique));
  mergeGroup(g, unique);
  return g;
}

// ---------------------------------------------------------------- Spielfiguren
// charId: Index in CHARACTERS, gear: 'seeker' (Weste + Gewehr) | 'hider' (grünes Armband) | 'none'
export function buildHuman(charId = 0, gear = 'none') {
  const ch = CHARACTERS[charId] || CHARACTERS[0];
  const robo = ch.top === 'robot';
  const seeker = gear === 'seeker';
  const skinM = robo ? 'metal' : 'plain';
  const topM = robo ? 'metal' : 'fabric';
  const root = new THREE.Group();
  const HR = Math.min(Q.radial, 14); // Figuren sind klein: weniger Segmente reichen
  const add = (parent, p) => { const m = partMesh(p, true, HR); parent.add(m); return m; };
  const P = Math.PI;

  // Beine
  const legs = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(0.1 * s, 0.9, 0); root.add(g);
    if (ch.bottom === 'shorts') {
      add(g, { s: 'cap', r: 0.095, l: 0.2, x: 0, y: -0.17, z: 0, c: ch.bottomColor, m: 'fabric' });
      add(g, { s: 'cap', r: 0.065, l: 0.46, x: 0, y: -0.5, z: 0, c: ch.skin, m: 'plain' });
    } else if (ch.bottom === 'robot') {
      add(g, { s: 'cyl', rt: 0.085, rb: 0.07, h: 0.4, x: 0, y: -0.22, z: 0, c: ch.bottomColor, m: 'metal' });
      add(g, { s: 'sph', r: 0.075, x: 0, y: -0.45, z: 0, c: 0x30363c, m: 'metal' });
      add(g, { s: 'cyl', rt: 0.07, rb: 0.06, h: 0.36, x: 0, y: -0.66, z: 0, c: ch.bottomColor, m: 'metal' });
    } else {
      add(g, { s: 'cap', r: 0.085, l: 0.62, x: 0, y: -0.42, z: 0, c: ch.bottomColor, m: 'fabric' });
    }
    add(g, { s: 'box', w: 0.13, h: 0.09, d: 0.27, x: 0, y: -0.855, z: -0.04, c: ch.shoes, m: 'rubber', rad: 0.035 });
    return g;
  });

  // Hüfte + Oberkörper
  add(root, { s: 'cap', r: 0.13, l: 0.16, x: 0, y: 0.94, z: 0, c: ch.bottomColor, m: robo ? 'metal' : 'fabric', rot: [0, 0, P / 2], sz: 0.8 });
  if (robo) {
    add(root, { s: 'box', w: 0.4, h: 0.46, d: 0.27, x: 0, y: 1.22, z: 0, c: ch.topColor, m: 'metal', rad: 0.05 });
    add(root, { s: 'box', w: 0.18, h: 0.12, d: 0.02, x: 0, y: 1.27, z: -0.14, c: 0x1a2a33, m: 'glass', rad: 0.01 });
    add(root, { s: 'sph', r: 0.018, x: -0.04, y: 1.27, z: -0.152, c: ch.hairColor, m: 'glass', e: 3 });
    add(root, { s: 'sph', r: 0.018, x: 0.04, y: 1.27, z: -0.152, c: 0xffc040, m: 'glass', e: 3 });
  } else {
    add(root, { s: 'cap', r: 0.19, l: 0.3, x: 0, y: 1.2, z: 0, c: ch.topColor, m: 'fabric', sz: 0.7 });
  }
  const dark = new THREE.Color(ch.topColor).multiplyScalar(0.6).getHex();
  if (ch.top === 'hoodie') {
    add(root, { s: 'torus', R: 0.11, t: 0.045, x: 0, y: 1.47, z: 0.07, c: ch.topColor, m: 'fabric', r: [P / 2 - 0.3, 0, 0] });
    add(root, { s: 'box', w: 0.22, h: 0.1, d: 0.03, x: 0, y: 1.07, z: -0.125, c: dark, m: 'fabric', rad: 0.012 });
    add(root, { s: 'cyl', rt: 0.006, rb: 0.006, h: 0.13, x: -0.04, y: 1.38, z: -0.138, c: 0xf2f2f2, m: 'plain' });
    add(root, { s: 'cyl', rt: 0.006, rb: 0.006, h: 0.13, x: 0.04, y: 1.38, z: -0.138, c: 0xf2f2f2, m: 'plain' });
  } else if (ch.top === 'jacket') {
    add(root, { s: 'box', w: 0.012, h: 0.42, d: 0.02, x: 0, y: 1.2, z: -0.137, c: 0xc0c0c0, m: 'metal', rad: 0.004 });
    add(root, { s: 'cyl', rt: 0.085, rb: 0.105, h: 0.07, x: 0, y: 1.49, z: 0, c: ch.topColor, m: 'fabric' });
    add(root, { s: 'box', w: 0.38, h: 0.035, d: 0.27, x: 0, y: 1.0, z: 0, c: dark, m: 'fabric', rad: 0.015 });
  } else if (ch.top === 'cardigan') {
    add(root, { s: 'box', w: 0.1, h: 0.2, d: 0.02, x: 0, y: 1.36, z: -0.13, c: 0xe8e2d4, m: 'fabric', rad: 0.008 });
    for (let i = 0; i < 4; i++) add(root, { s: 'sph', r: 0.012, x: 0, y: 1.25 - i * 0.08, z: -0.137, c: 0x3a2818, m: 'plastic' });
  } else if (ch.top === 'tshirt') {
    add(root, { s: 'torus', R: 0.06, t: 0.012, x: 0, y: 1.5, z: -0.03, c: dark, m: 'fabric', r: [P / 2 - 0.25, 0, 0] });
  }

  // Hals + Kopf
  if (robo) {
    add(root, { s: 'cyl', rt: 0.045, rb: 0.055, h: 0.1, x: 0, y: 1.5, z: 0, c: 0x30363c, m: 'metal' });
    add(root, { s: 'box', w: 0.25, h: 0.24, d: 0.24, x: 0, y: 1.68, z: 0, c: ch.skin, m: 'metal', rad: 0.05 });
    add(root, { s: 'box', w: 0.2, h: 0.07, d: 0.02, x: 0, y: 1.7, z: -0.122, c: 0x0a0f14, m: 'glass', rad: 0.015 });
    add(root, { s: 'box', w: 0.16, h: 0.025, d: 0.01, x: 0, y: 1.7, z: -0.134, c: ch.hairColor, m: 'glass', e: 4, rad: 0.006 });
    add(root, { s: 'cyl', rt: 0.006, rb: 0.006, h: 0.14, x: 0.07, y: 1.86, z: 0, c: 0x30363c, m: 'metal' });
    add(root, { s: 'sph', r: 0.022, x: 0.07, y: 1.94, z: 0, c: ch.hairColor, m: 'glass', e: 4 });
    add(root, { s: 'cyl', rt: 0.03, rb: 0.03, h: 0.03, x: -0.135, y: 1.68, z: 0, c: 0x30363c, m: 'metal', r: [0, 0, P / 2] });
    add(root, { s: 'cyl', rt: 0.03, rb: 0.03, h: 0.03, x: 0.135, y: 1.68, z: 0, c: 0x30363c, m: 'metal', r: [0, 0, P / 2] });
  } else {
    add(root, { s: 'cyl', rt: 0.05, rb: 0.06, h: 0.1, x: 0, y: 1.55, z: 0, c: ch.skin, m: 'plain' });
    add(root, { s: 'sph', r: 0.125, x: 0, y: 1.68, z: 0, c: ch.skin, m: 'plain', sz: 1.05 });
    add(root, { s: 'sph', r: 0.03, x: 0, y: 1.665, z: -0.128, c: ch.skin, m: 'plain', sy: 1.2 }); // Nase
    add(root, { s: 'sph', r: 0.025, x: -0.125, y: 1.68, z: 0, c: ch.skin, m: 'plain', sx: 0.6 });
    add(root, { s: 'sph', r: 0.025, x: 0.125, y: 1.68, z: 0, c: ch.skin, m: 'plain', sx: 0.6 });
    if (!ch.extra.includes('sunglasses')) {
      add(root, { s: 'sph', r: 0.017, x: -0.045, y: 1.7, z: -0.12, c: 0x1a1a1a, m: 'glass' });
      add(root, { s: 'sph', r: 0.017, x: 0.045, y: 1.7, z: -0.12, c: 0x1a1a1a, m: 'glass' });
    }
    add(root, { s: 'box', w: 0.05, h: 0.008, d: 0.01, x: 0, y: 1.615, z: -0.121, c: 0x8a4a3a, m: 'plain', rad: 0.003 });
  }

  // Haare / Kopfbedeckung (seeker-Mütze ersetzt nichts, Haare bleiben sichtbar)
  const hc = ch.hairColor, hm = 'fabric';
  switch (ch.hair) {
    case 'short':
      add(root, { s: 'sph', r: 0.133, x: 0, y: 1.705, z: 0.012, c: hc, m: hm, sy: 0.8 });
      break;
    case 'long':
      add(root, { s: 'sph', r: 0.136, x: 0, y: 1.71, z: 0.01, c: hc, m: hm, sy: 0.85 });
      add(root, { s: 'box', w: 0.27, h: 0.36, d: 0.1, x: 0, y: 1.56, z: 0.085, c: hc, m: hm, rad: 0.045 });
      add(root, { s: 'box', w: 0.05, h: 0.26, d: 0.12, x: -0.12, y: 1.6, z: 0.0, c: hc, m: hm, rad: 0.02 });
      add(root, { s: 'box', w: 0.05, h: 0.26, d: 0.12, x: 0.12, y: 1.6, z: 0.0, c: hc, m: hm, rad: 0.02 });
      break;
    case 'bob':
      add(root, { s: 'sph', r: 0.145, x: 0, y: 1.69, z: 0.012, c: hc, m: hm, sy: 0.9 });
      break;
    case 'bun':
      add(root, { s: 'sph', r: 0.133, x: 0, y: 1.71, z: 0.012, c: hc, m: hm, sy: 0.82 });
      add(root, { s: 'sph', r: 0.065, x: 0, y: 1.84, z: 0.05, c: hc, m: hm });
      break;
    case 'afro':
      add(root, { s: 'blob', r: 0.19, x: 0, y: 1.76, z: 0.03, c: hc, m: hm, seed: 3, amp: 0.08, sy: 0.85 });
      break;
    case 'beanie':
      add(root, { s: 'sph', r: 0.138, x: 0, y: 1.72, z: 0.005, c: hc, m: 'fabric', sy: 0.95 });
      add(root, { s: 'cyl', rt: 0.137, rb: 0.137, h: 0.05, x: 0, y: 1.72, z: 0.005, c: new THREE.Color(hc).multiplyScalar(0.75).getHex(), m: 'fabric' });
      add(root, { s: 'sph', r: 0.04, x: 0, y: 1.86, z: 0.005, c: hc, m: 'fabric' });
      break;
    case 'cap':
      add(root, { s: 'sph', r: 0.135, x: 0, y: 1.72, z: 0.005, c: hc, m: 'fabric', sy: 0.75 });
      add(root, { s: 'box', w: 0.2, h: 0.015, d: 0.13, x: 0, y: 1.72, z: -0.15, c: hc, m: 'fabric', rad: 0.006 });
      break;
    case 'spiky':
      add(root, { s: 'sph', r: 0.13, x: 0, y: 1.71, z: 0.012, c: hc, m: hm, sy: 0.8 });
      for (let i = 0; i < 6; i++) add(root, { s: 'cone', r: 0.04, h: 0.1, x: -0.08 + i * 0.032, y: 1.8, z: 0.02 - (i % 2) * 0.04, c: hc, m: hm });
      break;
  }

  // Extras
  if (ch.extra.includes('glasses')) {
    for (const s of [-1, 1]) add(root, { s: 'torus', R: 0.028, t: 0.005, x: 0.045 * s, y: 1.7, z: -0.125, c: 0x222222, m: 'metal' });
    add(root, { s: 'box', w: 0.03, h: 0.006, d: 0.006, x: 0, y: 1.705, z: -0.128, c: 0x222222, m: 'metal', rad: 0.002 });
  }
  if (ch.extra.includes('sunglasses')) {
    add(root, { s: 'box', w: 0.21, h: 0.045, d: 0.02, x: 0, y: 1.7, z: -0.12, c: 0x0a0a0a, m: 'glass', rad: 0.015 });
  }
  if (ch.extra.includes('beard')) {
    add(root, { s: 'sph', r: 0.105, x: 0, y: 1.6, z: -0.035, c: ch.hairColor || 0x2a1d14, m: 'fabric', sy: 0.75, sz: 0.9 });
  }
  if (ch.extra.includes('mustache')) {
    add(root, { s: 'box', w: 0.08, h: 0.02, d: 0.02, x: 0, y: 1.635, z: -0.125, c: ch.hairColor, m: 'fabric', rad: 0.008 });
  }

  // Arme
  const sleeve = ch.top === 'tshirt';
  const arms = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(0.255 * s, 1.47, 0); root.add(g);
    if (robo) {
      add(g, { s: 'sph', r: 0.07, x: 0, y: 0, z: 0, c: 0x30363c, m: 'metal' });
      add(g, { s: 'cyl', rt: 0.055, rb: 0.05, h: 0.5, x: 0, y: -0.3, z: 0, c: ch.topColor, m: 'metal' });
      add(g, { s: 'box', w: 0.08, h: 0.1, d: 0.08, x: 0, y: -0.59, z: 0, c: 0x30363c, m: 'metal', rad: 0.02 });
    } else if (sleeve) {
      add(g, { s: 'cap', r: 0.07, l: 0.12, x: 0, y: -0.1, z: 0, c: ch.topColor, m: 'fabric' });
      add(g, { s: 'cap', r: 0.05, l: 0.36, x: 0, y: -0.33, z: 0, c: ch.skin, m: 'plain' });
      add(g, { s: 'sph', r: 0.058, x: 0, y: -0.58, z: 0, c: ch.skin, m: 'plain' });
    } else {
      add(g, { s: 'cap', r: 0.062, l: 0.44, x: 0, y: -0.28, z: 0, c: ch.topColor, m: topM });
      add(g, { s: 'sph', r: 0.058, x: 0, y: -0.58, z: 0, c: ch.skin, m: skinM });
    }
    return g;
  });

  // Ausrüstung je Team
  if (seeker) {
    add(root, { s: 'box', w: 0.43, h: 0.4, d: 0.31, x: 0, y: 1.21, z: 0, c: 0x9c2a1f, m: 'fabric', rad: 0.06 });
    add(root, { s: 'box', w: 0.12, h: 0.1, d: 0.05, x: -0.1, y: 1.1, z: -0.165, c: 0x5a1a14, m: 'fabric', rad: 0.02 });
    add(root, { s: 'box', w: 0.12, h: 0.1, d: 0.05, x: 0.1, y: 1.1, z: -0.165, c: 0x5a1a14, m: 'fabric', rad: 0.02 });
    add(arms[0], { s: 'cyl', rt: 0.07, rb: 0.07, h: 0.07, x: 0, y: -0.15, z: 0, c: 0xd8342a, m: 'fabric' });
    arms[1].rotation.set(-1.15, 0, 0.12);
    arms[0].rotation.set(-1.25, 0, -0.55);
    const rifle = new THREE.Group(); rifle.position.set(0.08, 1.3, -0.42); root.add(rifle);
    add(rifle, { s: 'box', w: 0.06, h: 0.1, d: 0.5, x: 0, y: 0, z: 0, c: 0x2b2e33, m: 'metal', rad: 0.012 });
    add(rifle, { s: 'cyl', rt: 0.014, rb: 0.014, h: 0.3, x: 0, y: 0.01, z: -0.38, c: 0x1a1a1a, m: 'metal', r: [P / 2, 0, 0] });
    add(rifle, { s: 'box', w: 0.04, h: 0.14, d: 0.07, x: 0, y: -0.1, z: -0.05, c: 0x222222, m: 'metal', rad: 0.01, r: [0.2, 0, 0] });
    add(rifle, { s: 'box', w: 0.05, h: 0.1, d: 0.2, x: 0, y: -0.02, z: 0.32, c: 0x2b2e33, m: 'plastic', rad: 0.015 });
  } else if (gear === 'hider') {
    add(arms[0], { s: 'cyl', rt: 0.07, rb: 0.07, h: 0.07, x: 0, y: -0.15, z: 0, c: 0x2ecc71, m: 'fabric' });
  }
  for (const g of [root, ...legs, ...arms, ...root.children.filter(c => c.isGroup && !legs.includes(c) && !arms.includes(c))]) mergeGroup(g, true);
  root.userData.anim = { legs, arms, seeker, phase: 0 };
  return root;
}

// Vorschaubilder für die Charakterauswahl (einmal gerendert, als Daten-URL)
let thumbCache = null;
export function characterThumbs(size = 160) {
  if (thumbCache) return thumbCache;
  thumbCache = [];
  let r;
  try {
    r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch { return thumbCache; }
  r.setSize(size, size, false);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe8f0ff, 0x4a4038, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(-1.5, 3, -3); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  cam.position.set(-0.55, 1.45, -2.6); cam.lookAt(0, 1.18, 0);
  for (let i = 0; i < CHARACTERS.length; i++) {
    const m = buildHuman(i, 'none');
    m.rotation.y = 0.15;
    scene.add(m);
    r.render(scene, cam);
    thumbCache.push(r.domElement.toDataURL('image/png'));
    scene.remove(m);
    m.traverse(o => { if (o.isMesh) { o.material.dispose(); if (o.userData.merged) o.geometry.dispose(); } });
  }
  r.dispose();
  r.forceContextLoss?.();
  return thumbCache;
}

// Lauf- und Rennanimation: speed in m/s (ab ~6 m/s wird gerannt: weiter ausholen, nach vorn lehnen)
export function animateHuman(model, speed, dt) {
  const a = model?.userData.anim;
  if (!a) return;
  const k = Math.min(1, speed / 5);
  const run = Math.max(0, Math.min(1, (speed - 5.8) / 1.6));
  a.phase += dt * (4 + speed * 1.45) * (k > 0.05 ? 1 : 0);
  const sw = Math.sin(a.phase) * (0.62 + 0.38 * run) * k;
  a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw;
  if (!a.seeker) {
    const as = 0.75 + 0.55 * run;
    a.arms[0].rotation.x = -sw * as; a.arms[1].rotation.x = sw * as;
    a.arms[0].rotation.z = -0.12 * run; a.arms[1].rotation.z = 0.12 * run;
  }
  a.lean = (a.lean || 0) + ((-0.04 * k - 0.16 * run) - (a.lean || 0)) * Math.min(1, dt * 8);
  model.rotation.order = 'YXZ';
  model.rotation.x = a.lean;
  model.position.y += Math.abs(Math.cos(a.phase)) * (0.03 + 0.05 * run) * k;
}

// ---------------------------------------------------------------- Aufgaben-Stationen
const QB = (w, h, d, x, y, z, c, m = 'metal', o = {}) => ({ s: 'box', w, h, d, x, y, z, c, m, ...o });
const QC = (rt, rb, h, x, y, z, c, m = 'metal', o = {}) => ({ s: 'cyl', rt, rb, h, x, y, z, c, m, ...o });
const QUEST_PARTS = {
  fuse: [QB(0.12, 1.6, 0.12, 0, 0.8, 0.2, 0x5b6168), QB(0.8, 1.0, 0.32, 0, 1.2, 0, 0x8d969e, 'metal', { rad: 0.03 }),
    QB(0.72, 0.08, 0.02, 0, 1.62, -0.165, 0xf2c230, 'paint'), QB(0.18, 0.12, 0.03, -0.2, 1.35, -0.17, 0x222222, 'plastic'),
    QB(0.18, 0.12, 0.03, 0.2, 1.35, -0.17, 0x222222, 'plastic'), QB(0.08, 0.08, 0.03, 0.25, 0.9, -0.17, 0xff5533, 'plastic', { e: 2 })],
  radio: [QB(1.1, 0.05, 0.6, 0, 0.78, 0, 0x8b5a2b, 'wood'), ...[[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]].map(([x, z]) => QB(0.05, 0.76, 0.05, x, 0.38, z, 0x5c3b1c, 'wood')),
    QB(0.5, 0.28, 0.3, -0.1, 0.95, 0, 0x3c4a3a, 'metal', { rad: 0.02 }), QC(0.04, 0.04, 0.02, -0.25, 0.98, -0.16, 0xdddddd, 'metal', { r: [Math.PI / 2, 0, 0] }),
    QB(0.12, 0.06, 0.02, 0.02, 1.0, -0.16, 0x9fffa0, 'plastic', { e: 1.5 }), QC(0.008, 0.008, 0.9, 0.1, 1.5, 0.05, 0x333333, 'metal')],
  dig: [{ s: 'blob', r: 0.55, x: 0, y: 0.08, z: 0, c: 0x5a4330, m: 'rock', sy: 0.35, seed: 31 }, QC(0.02, 0.02, 1.1, 0.35, 0.6, 0.1, 0x7a5a3a, 'wood', { r: [0.2, 0, 0.35] }),
    QB(0.22, 0.28, 0.03, 0.18, 0.1, 0.05, 0x8d949b, 'metal', { r: [0.2, 0, 0.35] }), QB(0.12, 0.6, 0.02, -0.45, 0.3, 0.3, 0xc9a45c, 'wood', { r: [0, 0.4, 0.1] })],
  pc: [QB(1.2, 0.05, 0.6, 0, 0.76, 0, 0xd9d9d9, 'plastic'), QB(0.05, 0.74, 0.55, -0.55, 0.37, 0, 0xbfbfbf, 'plastic'), QB(0.05, 0.74, 0.55, 0.55, 0.37, 0, 0xbfbfbf, 'plastic'),
    QB(0.62, 0.4, 0.04, 0, 1.08, 0.12, 0x1a1a1a, 'plastic', { rad: 0.01 }), QB(0.56, 0.34, 0.01, 0, 1.08, 0.098, 0x3aa0ff, 'plastic', { e: 1.6 }),
    QB(0.06, 0.12, 0.06, 0, 0.84, 0.16, 0x1a1a1a, 'plastic'), QB(0.45, 0.02, 0.15, 0, 0.79, -0.12, 0x2a2a2a, 'plastic')],
  valve: [QC(0.12, 0.12, 1.4, 0, 0.7, 0.2, 0x6f7a82), QC(0.1, 0.1, 1.2, 0, 0.5, 0.2, 0x6f7a82, 'metal', { r: [0, 0, Math.PI / 2] }),
    QC(0.15, 0.15, 0.08, 0, 0.5, 0.2, 0x4d555c, 'metal', { r: [0, 0, Math.PI / 2] }), QC(0.03, 0.03, 0.35, 0, 1.0, 0.0, 0x4d555c, 'metal', { r: [Math.PI / 2, 0, 0] }),
    { s: 'torus', R: 0.2, t: 0.03, x: 0, y: 1.0, z: -0.18, c: 0xc0392b, m: 'paint' }, QB(0.04, 0.36, 0.04, 0, 1.0, -0.18, 0xc0392b, 'paint')],
};
export function buildQuestStation(type) {
  const g = new THREE.Group();
  for (const p of QUEST_PARTS[type] || QUEST_PARTS.fuse) g.add(partMesh(p, false));
  mergeGroup(g, false);
  // Lichtsäule: weithin sichtbar, gelb = offen, grün = erledigt
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 16, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffa31a, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 8; beam.layers.set(FX_LAYER);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.9, 40),
    new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.layers.set(FX_LAYER);
  g.add(beam, ring);
  g.userData.beam = beam; g.userData.ring = ring;
  return g;
}

// Geist eines gefundenen Versteckers: Mitspieler können ihn zurückholen
export function buildGhost() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.7, 4, 10), mat);
  body.position.y = 0.9;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), mat);
  head.position.y = 1.55;
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.2, 40), new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
  for (const m of [body, head, ring]) { m.layers.set(FX_LAYER); g.add(m); }
  g.userData.ring = ring; g.userData.mat = mat;
  return g;
}

// ---------------------------------------------------------------- Waffe (Ich-Perspektive)
export function buildGunView() {
  const g = new THREE.Group();
  const P = Math.PI;
  const parts = [
    { s: 'box', w: 0.07, h: 0.09, d: 0.36, x: 0, y: 0, z: -0.05, c: 0x2b2e33, m: 'metal', rad: 0.012 },
    { s: 'box', w: 0.066, h: 0.07, d: 0.24, x: 0, y: -0.005, z: -0.33, c: 0x3a3d42, m: 'plastic', rad: 0.015 },
    { s: 'cyl', rt: 0.014, rb: 0.014, h: 0.22, x: 0, y: 0.012, z: -0.53, c: 0x1a1a1a, m: 'metal', r: [P / 2, 0, 0] },
    { s: 'cyl', rt: 0.022, rb: 0.022, h: 0.05, x: 0, y: 0.012, z: -0.655, c: 0x111111, m: 'metal', r: [P / 2, 0, 0] },
    { s: 'box', w: 0.045, h: 0.16, d: 0.08, x: 0, y: -0.11, z: -0.09, c: 0x262626, m: 'metal', rad: 0.01, r: [0.25, 0, 0] },
    { s: 'box', w: 0.045, h: 0.12, d: 0.06, x: 0, y: -0.09, z: 0.08, c: 0x1e1e1e, m: 'rubber', rad: 0.012, r: [-0.3, 0, 0] },
    { s: 'box', w: 0.05, h: 0.09, d: 0.22, x: 0, y: -0.01, z: 0.23, c: 0x2b2e33, m: 'plastic', rad: 0.02 },
    { s: 'box', w: 0.04, h: 0.03, d: 0.1, x: 0, y: 0.06, z: -0.06, c: 0x1a1a1a, m: 'metal', rad: 0.006 },
    { s: 'box', w: 0.05, h: 0.045, d: 0.012, x: 0, y: 0.09, z: -0.1, c: 0x1a1a1a, m: 'metal', rad: 0.004 },
    { s: 'sph', r: 0.006, x: 0, y: 0.09, z: -0.094, c: 0xff2a1a, m: 'glass', e: 4 },
    { s: 'box', w: 0.072, h: 0.018, d: 0.12, x: 0, y: 0.036, z: -0.2, c: 0xffb703, m: 'paint', rad: 0.004 },
  ];
  for (const p of parts) { const m = partMesh(p, false); m.castShadow = false; g.add(m); }
  const flashMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3, 1.4), transparent: true, opacity: 0.95 });
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), flashMat);
  flash.scale.set(1, 1, 2.2); flash.position.set(0, 0.012, -0.72); flash.visible = false;
  const light = new THREE.PointLight(0xffc070, 0, 8, 2); light.position.set(0, 0.05, -0.75);
  g.add(flash, light);
  g.userData.flash = flash; g.userData.light = light;
  g.scale.setScalar(0.55);
  g.position.set(0.16, -0.15, -0.3);
  return g;
}

export function makeLabel(text, color = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = Math.min(250, ctx.measureText(text).width + 24);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.roundRect?.(128 - w / 2, 10, w, 44, 12); ctx.fill();
  ctx.fillStyle = color; ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false }));
  s.scale.set(1.6, 0.4, 1);
  s.renderOrder = 10;
  s.layers.set(FX_LAYER);
  return s;
}

// ---------------------------------------------------------------- Map
function mergeAll(geos) {
  const allIndexed = geos.every(g => g.index);
  const list = allIndexed ? geos : geos.map(g => g.index ? g.toNonIndexed() : g);
  for (const g of list) for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
  return mergeGeometries(list, false);
}

export function buildMap(map, shadows) {
  const root = new THREE.Group();
  const gsize = map.half * 2 + 200;
  const groundGeo = new THREE.PlaneGeometry(gsize, gsize, 120, 120).rotateX(-Math.PI / 2);
  projectUV(groundGeo, KINDS[map.groundTex].tile);
  groundColors(groundGeo, map);
  const ground = new THREE.Mesh(groundGeo, material(map.groundTex, 0xffffff, { vc: true }));
  ground.receiveShadow = true;
  root.add(ground);

  // Statische Teile werden pro Material-Art UND pro Kachel (CHUNK m) zusammengefasst:
  // wenige Zeichenaufrufe, und was nicht im Bild (oder Schatten) liegt, wird übersprungen.
  const CHUNK = 22;
  const byKey = new Map();
  const push = (geo, kind, color, e = 0) => {
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const cx = Math.floor((bb.min.x + bb.max.x) / 2 / CHUNK), cz = Math.floor((bb.min.z + bb.max.z) / 2 / CHUNK);
    const key = e ? `${kind}|${color}|${e}|${cx}|${cz}` : `${kind}|${cx}|${cz}`;
    if (!byKey.has(key)) byKey.set(key, { kind, color, e, geos: [] });
    byKey.get(key).geos.push(e ? geo : withColor(geo, color, (KINDS[kind] || KINDS.plain).colored));
    if (!e) geo.dispose();
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);

  for (const b of map.boxes) {
    const geo = b.shape === 'cyl' ? new THREE.CylinderGeometry(b.w / 2, b.w / 2, b.h, Math.max(16, Q.radial * 1.5)) : new THREE.BoxGeometry(b.w, b.h, b.d);
    geo.applyMatrix4(m4.compose(v.set(b.x, b.y + b.h / 2, b.z), q.identity(), one));
    projectUV(geo, (KINDS[b.m] || KINDS.plain).tile);
    push(geo, b.m, b.c);
  }
  const yAxis = new THREE.Vector3(0, 1, 0);
  for (const p of map.props) {
    const pm = new THREE.Matrix4().compose(v.set(p.x, p.y || 0, p.z), q.setFromAxisAngle(yAxis, (p.rot || 0) * Math.PI / 2), one);
    for (const part of PROPS[p.type].parts) {
      const geo = partGeometry(part).clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(pm, partMatrix(part)));
      push(geo, part.m, part.c, part.e || 0);
    }
  }
  for (const { kind, color, e, geos } of byKey.values()) {
    const merged = e ? mergeAll(geos) : mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, e ? material(kind, color, { e }) : material(kind, 0xffffff, { vc: true }));
    mesh.castShadow = shadows && kind !== 'water';
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Sucher-Spawn: gelber Munitions-Kreis
  const sp = map.seekerSpawn;
  const ring = new THREE.Mesh(new THREE.RingGeometry(sp.r - 0.25, sp.r, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.0, 0.1), transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(sp.x, 0.06, sp.z);
  const disk = new THREE.Mesh(new THREE.CircleGeometry(sp.r - 0.25, 64), new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.15, depthWrite: false }));
  disk.rotation.x = -Math.PI / 2; disk.position.set(sp.x, 0.05, sp.z);
  ring.layers.set(FX_LAYER); disk.layers.set(FX_LAYER);
  const label = makeLabel('MUNITION', '#ffd166'); label.position.set(sp.x, 2.6, sp.z); label.scale.set(2.4, 0.6, 1);
  root.add(ring, disk, label);
  root.userData.spawnRing = ring;

  if (map.grass && Q.grass > 0) root.add(buildGrass(map, Math.round(Q.grass * Math.min(2.2, (map.half / 32) ** 2))));
  const trees = map.props.filter(p => p.type === 'tree');
  if (trees.length) root.add(buildFoliage(trees, shadows));
  root.add(buildBackdrop(map));
  return root;
}

// ---------------------------------------------------------------- Boden: Farbflecken statt einer Einheitsfarbe
function vnoise(x, z, seed = 1) {
  const h = (i, j) => { let n = Math.imul(i * 374761393 + j * 668265263 + seed * 982451653, 1274126177); n ^= n >>> 13; return ((Math.imul(n, 1103515245) >>> 0) / 4294967296); };
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = h(xi, zi), b = h(xi + 1, zi), c = h(xi, zi + 1), d = h(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function groundColors(geo, map) {
  const pos = geo.attributes.position, n = pos.count, col = new Float32Array(n * 3);
  const base = new THREE.Color(map.ground), c = new THREE.Color();
  const grassy = map.groundTex === 'grass';
  const dry = new THREE.Color(grassy ? 0x9a9a52 : 0x8a8478), dark = new THREE.Color(grassy ? 0x3f6e33 : 0x55575a);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const n1 = vnoise(x / 9, z / 9, 3) * 0.6 + vnoise(x / 3.2, z / 3.2, 7) * 0.4;
    const n2 = vnoise(x / 14 + 40, z / 14, 11);
    c.copy(base);
    if (n2 > 0.55) c.lerp(dry, Math.min(1, (n2 - 0.55) * 2.2) * 0.55);
    if (n1 < 0.42) c.lerp(dark, (0.42 - n1) * 1.6);
    c.multiplyScalar(0.88 + n1 * 0.24);
    // außerhalb der Map etwas dunkler und satter (Wiese / Gelände)
    const out = Math.max(Math.abs(x), Math.abs(z)) - map.half;
    if (out > 0) c.lerp(grassy ? dark : new THREE.Color(0x5d7247), Math.min(0.6, out / 30));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

// ---------------------------------------------------------------- Baumkronen aus Blätter-Büscheln (mit Wind)
function windShader(sh, amount) {
  sh.uniforms.uWind = windUniform;
  sh.vertexShader = 'uniform float uWind;\nattribute vec3 aNrm;\n' + sh.vertexShader
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp0 = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float sw = sin(uWind * 1.3 + wp0.x * 0.21 + wp0.z * 0.17) + 0.35 * sin(uWind * 2.9 + wp0.y * 1.7);
      transformed.x += sw * ${amount.toFixed(3)} * (position.y + 0.6);
      transformed.z += sw * ${(amount * 0.6).toFixed(3)} * (position.y + 0.6);`)
    .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      transformedNormal = normalize(normalMatrix * aNrm);`);
}
function buildFoliage(trees, shadows) {
  const per = Q.leaf || 14;
  const quads = [];
  for (let k = 0; k < 2; k++) quads.push(new THREE.PlaneGeometry(1, 1).rotateY(k * Math.PI / 2));
  const geo = mergeGeometries(quads);
  const count = trees.length * per;
  const nrm = new Float32Array(count * 3);
  const mat = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  mat.onBeforeCompile = sh => windShader(sh, 0.05);
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  let seed = 3;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color(), d = new THREE.Vector3();
  let i = 0;
  for (const t of trees) {
    const hue = 0.24 + rnd() * 0.07, yaw = rnd() * Math.PI * 2;
    for (let k = 0; k < per; k++) {
      // Punkt auf der Oberfläche der Krone (oben dichter)
      d.set(rnd() * 2 - 1, rnd() * 1.6 - 0.55, rnd() * 2 - 1);
      if (d.lengthSq() < 0.05) d.set(0, 1, 0);
      d.normalize();
      const rr = 0.8 + rnd() * 0.3;
      p.set(t.x + (Math.cos(yaw) * d.x - Math.sin(yaw) * d.z) * 1.75 * rr, 3.95 + d.y * 1.45 * rr, t.z + (Math.sin(yaw) * d.x + Math.cos(yaw) * d.z) * 1.65 * rr);
      const s = 1.0 + rnd() * 0.7;
      q.setFromEuler(e.set((rnd() - 0.5) * 0.8, rnd() * Math.PI, (rnd() - 0.5) * 0.8));
      m4.compose(p, q, sc.set(s, s, s));
      mesh.setMatrixAt(i, m4);
      const l = 0.62 + d.y * 0.1 + rnd() * 0.14;
      mesh.setColorAt(i, c.setHSL(hue, 0.3, l));
      const nx = p.x - t.x, ny = p.y - 3.6, nz = p.z - t.z, len = Math.hypot(nx, ny + 0.8, nz) || 1;
      nrm[i * 3] = nx / len; nrm[i * 3 + 1] = (ny + 0.8) / len; nrm[i * 3 + 2] = nz / len;
      i++;
    }
  }
  geo.setAttribute('aNrm', new THREE.InstancedBufferAttribute(nrm, 3));
  mesh.castShadow = shadows; mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

// ---------------------------------------------------------------- Hintergrund hinter der Map-Grenze
function buildBackdrop(map) {
  const g = new THREE.Group();
  const H = map.half;
  let seed = 77;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const ring = (r1, r2, fn) => { for (let k = 0; k < 4000; k++) { const x = (rnd() * 2 - 1) * r2, z = (rnd() * 2 - 1) * r2; const m = Math.max(Math.abs(x), Math.abs(z)); if (m > r1 && m < r2 && fn(x, z) === false) return; } };

  // Hügel ganz hinten
  const seg = 96, R1 = H + 70, R2 = H + 190;
  const pos = [], col = [], idx = [];
  const hc = new THREE.Color(map.backdrop === 'city' ? 0x6f7f6a : 0x4f7344), far = new THREE.Color(0x8fa6b8), c = new THREE.Color();
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2;
    const h = 14 + 22 * vnoise(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 5, 4) + 10 * vnoise(Math.cos(a) * 9, Math.sin(a) * 9, 9);
    pos.push(Math.cos(a) * R1, -1, Math.sin(a) * R1, Math.cos(a) * (R1 + R2) / 2, h * 0.6, Math.sin(a) * (R1 + R2) / 2, Math.cos(a) * R2, h, Math.sin(a) * R2);
    for (const k of [0, 0.4, 0.8]) { c.copy(hc).lerp(far, k); col.push(c.r, c.g, c.b); }
    if (i < seg) { const b = i * 3; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5); }
  }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  hg.setIndex(idx); hg.computeVertexNormals();
  g.add(new THREE.Mesh(hg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));

  // Bäume rund um die Map (einfach, werden vom Dunst verschluckt)
  const nTrees = map.backdrop === 'city' ? 70 : map.backdrop === 'suburb' ? 160 : 260;
  const cone = new THREE.ConeGeometry(2.2, 6.5, 7).translate(0, 5.2, 0), trunk = new THREE.CylinderGeometry(0.25, 0.35, 2.2, 5).translate(0, 1.1, 0);
  const blob = new THREE.IcosahedronGeometry(2.6, 1).scale(1, 0.9, 1).translate(0, 4.6, 0);
  const tc = (geo, color) => { const gg = geo.toNonIndexed(); const n = gg.attributes.position.count, a = new Float32Array(n * 3); c.set(color); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); gg.setAttribute('color', new THREE.BufferAttribute(a, 3)); return gg; };
  const pine = mergeGeometries([tc(cone, 0x4c7a40), tc(trunk, 0x6a5038)]), leafy = mergeGeometries([tc(blob, 0x5e8f45), tc(trunk, 0x6a5038)]);
  const tmat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1c2a18 });
  for (const [geo, n] of [[pine, Math.round(nTrees * 0.45)], [leafy, Math.round(nTrees * 0.55)]]) {
    const im = new THREE.InstancedMesh(geo, tmat, n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), cc = new THREE.Color();
    let i = 0;
    ring(H + 3, H + 60, (x, z) => {
      if (i >= n) return false;
      if (map.backdrop === 'city' && Math.max(Math.abs(x), Math.abs(z)) > H + 14) return;
      const k = 0.8 + rnd() * 0.7;
      im.setMatrixAt(i, m4.compose(v.set(x, 0, z), q.setFromAxisAngle(v.clone().set(0, 1, 0), rnd() * 6.3), s.set(k, k * (0.85 + rnd() * 0.4), k)));
      im.setColorAt(i, cc.setHSL(0.27 + rnd() * 0.06, 0.3, 0.72 + rnd() * 0.22));
      i++;
    });
    im.count = i;
    im.computeBoundingSphere();
    g.add(im);
  }

  // Häuser (Vorstadt) bzw. Hochhäuser (Stadt)
  if (map.backdrop === 'city' || map.backdrop === 'suburb') {
    const city = map.backdrop === 'city';
    const n = city ? 90 : 46;
    const body = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const roof = new THREE.ConeGeometry(0.78, 0.45, 4).rotateY(Math.PI / 4).translate(0, 1.22, 0);
    const geo = city ? tc(body, 0xffffff) : mergeGeometries([tc(body, 0xffffff), tc(roof, 0x8a3b2b)]);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2a2e }), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), cc = new THREE.Color();
    let i = 0;
    ring(city ? H + 18 : H + 10, city ? H + 85 : H + 45, (x, z) => {
      if (i >= n) return false;
      const w = city ? 8 + rnd() * 14 : 7 + rnd() * 4, d = city ? 8 + rnd() * 14 : 6 + rnd() * 4;
      const h = city ? 10 + rnd() * rnd() * 60 : 5 + rnd() * 2.5;
      const yaw = city ? 0 : Math.round(rnd() * 4) * Math.PI / 2;
      im.setMatrixAt(i, m4.compose(v.set(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), s.set(w, city ? h : h / 1.22, d)));
      im.setColorAt(i, city ? cc.setHSL(0.58 + rnd() * 0.08, 0.06 + rnd() * 0.08, 0.5 + rnd() * 0.25) : cc.setHSL(0.1 + rnd() * 0.05, 0.25, 0.7 + rnd() * 0.15));
      i++;
    });
    im.count = i;
    im.computeBoundingSphere();
    g.add(im);
  }
  return g;
}

// ---------------------------------------------------------------- Gras (instanziert, mit Wind)
export const windUniform = { value: 0 };
function buildGrass(map, count) {
  const planes = [];
  for (let k = 0; k < 3; k++) {
    const p = new THREE.PlaneGeometry(0.42, 0.3, 1, 2);
    p.translate(0, 0.15, 0); p.rotateY(k * Math.PI / 3);
    planes.push(p);
  }
  const geo = mergeGeometries(planes);
  const nor = geo.attributes.normal;
  for (let i = 0; i < nor.count; i++) nor.setXYZ(i, 0, 1, 0);
  const mat = new THREE.MeshStandardMaterial({ map: grassBladeTexture(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uWind = windUniform;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 gp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uWind * 1.6 + gp.x * 0.35 + gp.z * 0.27) + 0.4 * sin(uWind * 3.1 + gp.x * 1.3);
        transformed.x += sway * 0.07 * position.y * 2.4;
        transformed.z += sway * 0.04 * position.y * 2.4;
      #endif`);
  };

  // Flächen, auf denen kein Gras wächst
  const rects = map.boxes.map(b => [b.x - b.w / 2 - 0.15, b.x + b.w / 2 + 0.15, b.z - b.d / 2 - 0.15, b.z + b.d / 2 + 0.15]);
  for (const p of map.props) {
    const [w, , d] = PROPS[p.type].size, hw = Math.max(w, d) / 2 + 0.1;
    if ((p.y || 0) < 0.2) rects.push([p.x - hw, p.x + hw, p.z - hw, p.z + hw]);
  }
  const sp = map.seekerSpawn;
  rects.push([sp.x - sp.r, sp.x + sp.r, sp.z - sp.r, sp.z + sp.r]);
  const free = (x, z) => !rects.some(r => x > r[0] && x < r[1] && z > r[2] && z < r[3]);

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  let seed = 9;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  const H = map.half - 1;
  let n = 0;
  for (let tries = 0; n < count && tries < count * 4; tries++) {
    const x = (rnd() * 2 - 1) * H, z = (rnd() * 2 - 1) * H;
    if (!free(x, z)) continue;
    const s = 0.6 + rnd() * 0.6;
    m.compose(pos.set(x, 0, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI), sc.set(s, s * (0.8 + rnd() * 0.5), s));
    mesh.setMatrixAt(n, m);
    const l = 0.72 + rnd() * 0.35;
    mesh.setColorAt(n, c.setRGB(l * (1 + (rnd() - 0.5) * 0.25), l, l * 0.9));
    n++;
  }
  mesh.count = n;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.layers.set(FX_LAYER);
  mesh.computeBoundingSphere();
  return mesh;
}
