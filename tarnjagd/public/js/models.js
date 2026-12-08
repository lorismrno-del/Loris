// 3D-Modelle: Objekte, Spielfiguren, Waffe, Map und Gras.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { PROPS } from '/shared/props.js';
import { Q } from './quality.js';
import { KINDS, material, projectUV, grassBladeTexture } from './textures.js';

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

function rawGeometry(p) {
  const R = Q.radial;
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
export function partGeometry(p) {
  const radius = (p.s === 'sph' || p.s === 'blob' || p.s === 'cap') ? p.r : '';
  const key = [p.s, p.w, p.h, p.d, p.rt, p.rb, p.R, p.t, p.l, radius, p.rad, p.seed, p.amp, p.m].join('|');
  let g = geoCache.get(key);
  if (!g) {
    g = rawGeometry(p);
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

function partMesh(p, unique) {
  const mesh = new THREE.Mesh(partGeometry(p), material(p.m, p.c, { e: p.e, unique }));
  mesh.applyMatrix4(partMatrix(p));
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

export function buildProp(type, unique = false) {
  const g = new THREE.Group();
  for (const p of PROPS[type].parts) g.add(partMesh(p, unique));
  return g;
}

// ---------------------------------------------------------------- Spielfiguren
export function buildHuman(kind) {
  const seeker = kind === 'seeker';
  const col = {
    skin: 0xd9a27e, shirt: seeker ? 0x3b4048 : 0x1f8a70, pants: seeker ? 0x2a2d33 : 0x34425c,
    shoe: 0x1c1c1c, accent: seeker ? 0x9c2a1f : 0xf2c14e, hair: 0x3b2a1e,
  };
  const root = new THREE.Group();
  const add = (parent, p) => { const m = partMesh(p, true); parent.add(m); return m; };
  const legs = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(0.1 * s, 0.9, 0); root.add(g);
    add(g, { s: 'cap', r: 0.085, l: 0.62, x: 0, y: -0.42, z: 0, c: col.pants, m: 'fabric' });
    add(g, { s: 'box', w: 0.13, h: 0.09, d: 0.27, x: 0, y: -0.855, z: -0.04, c: col.shoe, m: 'rubber', rad: 0.035 });
    return g;
  });
  add(root, { s: 'cap', r: 0.13, l: 0.16, x: 0, y: 0.94, z: 0, c: col.pants, m: 'fabric', rot: [0, 0, Math.PI / 2], sz: 0.8 });
  add(root, { s: 'cap', r: 0.19, l: 0.3, x: 0, y: 1.2, z: 0, c: col.shirt, m: 'fabric', sz: 0.7 });
  add(root, { s: 'cyl', rt: 0.05, rb: 0.06, h: 0.1, x: 0, y: 1.58, z: 0, c: col.skin, m: 'plain' });
  add(root, { s: 'sph', r: 0.125, x: 0, y: 1.68, z: 0, c: col.skin, m: 'plain', sz: 1.05 });
  add(root, { s: 'sph', r: 0.017, x: -0.045, y: 1.7, z: -0.122, c: 0x1a1a1a, m: 'glass' });
  add(root, { s: 'sph', r: 0.017, x: 0.045, y: 1.7, z: -0.122, c: 0x1a1a1a, m: 'glass' });
  if (seeker) {
    add(root, { s: 'cyl', rt: 0.128, rb: 0.132, h: 0.08, x: 0, y: 1.78, z: 0.005, c: col.accent, m: 'fabric' });
    add(root, { s: 'box', w: 0.2, h: 0.015, d: 0.13, x: 0, y: 1.75, z: -0.15, c: col.accent, m: 'fabric', rad: 0.006 });
    add(root, { s: 'box', w: 0.42, h: 0.42, d: 0.3, x: 0, y: 1.22, z: 0, c: col.accent, m: 'fabric', rad: 0.06 });
    add(root, { s: 'box', w: 0.12, h: 0.1, d: 0.05, x: -0.1, y: 1.12, z: -0.16, c: 0x5a1a14, m: 'fabric', rad: 0.02 });
    add(root, { s: 'box', w: 0.12, h: 0.1, d: 0.05, x: 0.1, y: 1.12, z: -0.16, c: 0x5a1a14, m: 'fabric', rad: 0.02 });
  } else {
    add(root, { s: 'box', w: 0.25, h: 0.07, d: 0.25, x: 0, y: 1.785, z: 0.01, c: col.hair, m: 'fabric', rad: 0.035 });
    add(root, { s: 'box', w: 0.25, h: 0.16, d: 0.07, x: 0, y: 1.7, z: 0.1, c: col.hair, m: 'fabric', rad: 0.03 });
    add(root, { s: 'box', w: 0.22, h: 0.12, d: 0.02, x: 0, y: 1.08, z: -0.135, c: 0x187a62, m: 'fabric', rad: 0.008 });
    add(root, { s: 'cyl', rt: 0.006, rb: 0.006, h: 0.14, x: -0.04, y: 1.38, z: -0.14, c: col.accent, m: 'plain' });
    add(root, { s: 'cyl', rt: 0.006, rb: 0.006, h: 0.14, x: 0.04, y: 1.38, z: -0.14, c: col.accent, m: 'plain' });
  }
  const arms = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(0.255 * s, 1.47, 0); root.add(g);
    add(g, { s: 'cap', r: 0.062, l: 0.44, x: 0, y: -0.28, z: 0, c: col.shirt, m: 'fabric' });
    add(g, { s: 'sph', r: 0.06, x: 0, y: -0.58, z: 0, c: col.skin, m: 'plain' });
    return g;
  });
  if (seeker) {
    arms[1].rotation.set(-1.15, 0, 0.12);
    arms[0].rotation.set(-1.25, 0, -0.55);
    const rifle = new THREE.Group(); rifle.position.set(0.08, 1.3, -0.42); root.add(rifle);
    add(rifle, { s: 'box', w: 0.06, h: 0.1, d: 0.5, x: 0, y: 0, z: 0, c: 0x2b2e33, m: 'metal', rad: 0.012 });
    add(rifle, { s: 'cyl', rt: 0.014, rb: 0.014, h: 0.3, x: 0, y: 0.01, z: -0.38, c: 0x1a1a1a, m: 'metal', r: [Math.PI / 2, 0, 0] });
    add(rifle, { s: 'box', w: 0.04, h: 0.14, d: 0.07, x: 0, y: -0.1, z: -0.05, c: 0x222222, m: 'metal', rad: 0.01, r: [0.2, 0, 0] });
    add(rifle, { s: 'box', w: 0.05, h: 0.1, d: 0.2, x: 0, y: -0.02, z: 0.32, c: 0x2b2e33, m: 'plastic', rad: 0.015 });
  }
  root.userData.anim = { legs, arms, seeker, phase: 0 };
  return root;
}

// Laufanimation: speed in m/s
export function animateHuman(model, speed, dt) {
  const a = model?.userData.anim;
  if (!a) return;
  const k = Math.min(1, speed / 5);
  a.phase += dt * (4 + speed * 1.6) * (k > 0.05 ? 1 : 0);
  const sw = Math.sin(a.phase) * 0.65 * k;
  a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw;
  if (!a.seeker) { a.arms[0].rotation.x = -sw * 0.8; a.arms[1].rotation.x = sw * 0.8; }
  model.position.y += Math.abs(Math.cos(a.phase)) * 0.03 * k;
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
  const groundGeo = new THREE.PlaneGeometry(gsize, gsize, 1, 1).rotateX(-Math.PI / 2);
  projectUV(groundGeo, KINDS[map.groundTex].tile);
  const ground = new THREE.Mesh(groundGeo, material(map.groundTex, map.ground));
  ground.receiveShadow = true;
  root.add(ground);

  const byKey = new Map();
  const push = (geo, kind, color, e = 0) => {
    const key = `${kind}|${color}|${e}`;
    if (!byKey.has(key)) byKey.set(key, { kind, color, e, geos: [] });
    byKey.get(key).geos.push(geo);
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);

  for (const b of map.boxes) {
    const geo = b.shape === 'cyl' ? new THREE.CylinderGeometry(b.w / 2, b.w / 2, b.h, 48) : new THREE.BoxGeometry(b.w, b.h, b.d);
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
    const merged = mergeAll(geos);
    geos.forEach(g => g.dispose());
    const mesh = new THREE.Mesh(merged, material(kind, color, { e }));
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

  if (map.grass && Q.grass > 0) root.add(buildGrass(map, Q.grass));
  return root;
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
