// 3D-Modelle: Objekte, Spielfiguren, Map.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PROPS } from '/shared/props.js';

const geoCache = new Map();
const matCache = new Map();

function geometry(p) {
  const key = p.s === 'box' ? `b${p.w},${p.h},${p.d}` : p.s === 'cyl' ? `c${p.rt},${p.rb},${p.h}` : p.s === 'sph' ? `s${p.r}` : `k${p.r},${p.h}`;
  let g = geoCache.get(key);
  if (!g) {
    if (p.s === 'box') g = new THREE.BoxGeometry(p.w, p.h, p.d);
    else if (p.s === 'cyl') g = new THREE.CylinderGeometry(p.rt, p.rb, p.h, 16);
    else if (p.s === 'sph') g = new THREE.SphereGeometry(p.r, 14, 10);
    else g = new THREE.ConeGeometry(p.r, p.h, 16);
    geoCache.set(key, g);
  }
  return g;
}

export function material(color, unique = false) {
  if (unique) return new THREE.MeshLambertMaterial({ color });
  let m = matCache.get(color);
  if (!m) { m = new THREE.MeshLambertMaterial({ color }); matCache.set(color, m); }
  return m;
}

function partsGroup(parts, unique) {
  const g = new THREE.Group();
  for (const p of parts) {
    const mesh = new THREE.Mesh(geometry(p), material(p.c, unique));
    mesh.position.set(p.x, p.y, p.z);
    if (p.s === 'sph' && p.sy) mesh.scale.y = p.sy;
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

export function buildProp(type, unique = false) {
  return partsGroup(PROPS[type].parts, unique);
}

const B = (w, h, d, x, y, z, c) => ({ s: 'box', w, h, d, x, y, z, c });
export function buildHuman(kind) {
  const seeker = kind === 'seeker';
  const shirt = seeker ? 0xc0392b : 0x1f8a70, pants = seeker ? 0x2c2f38 : 0x34495e, skin = 0xe0b18b;
  const parts = [
    B(0.2, 0.85, 0.24, -0.13, 0.425, 0, pants), B(0.2, 0.85, 0.24, 0.13, 0.425, 0, pants),
    B(0.56, 0.62, 0.3, 0, 1.16, 0, shirt),
    B(0.16, 0.6, 0.18, -0.37, 1.16, 0, shirt), B(0.16, 0.6, 0.18, 0.37, 1.16, 0, shirt),
    B(0.36, 0.36, 0.34, 0, 1.64, 0, skin),
    B(0.08, 0.06, 0.02, -0.09, 1.68, -0.175, 0x111111), B(0.08, 0.06, 0.02, 0.09, 1.68, -0.175, 0x111111),
  ];
  if (seeker) {
    parts.push(B(0.38, 0.1, 0.36, 0, 1.86, 0, 0x8e1f15));           // Kappe
    parts.push(B(0.1, 0.12, 0.6, 0.3, 1.25, -0.35, 0x222222));       // Waffe
    parts.push(B(0.58, 0.3, 0.32, 0, 1.2, 0, 0x7a2018));             // Weste
  }
  return partsGroup(parts, true);
}

export function buildGunView() {
  const g = new THREE.Group();
  const add = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); g.add(m); return m; };
  add(0.08, 0.1, 0.55, 0, 0, -0.1, 0x2b2b2b);
  add(0.06, 0.06, 0.25, 0, 0.02, -0.45, 0x1a1a1a);
  add(0.07, 0.16, 0.08, 0, -0.1, 0.05, 0x3d2b1f);
  add(0.05, 0.03, 0.12, 0, 0.07, -0.05, 0xffb703);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
  flash.position.set(0, 0.02, -0.62); flash.visible = false; g.add(flash);
  g.userData.flash = flash;
  g.scale.setScalar(0.5);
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
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(1.6, 0.4, 1);
  s.renderOrder = 10;
  return s;
}

// Ganze Map bauen. Statische Teile werden pro Farbe zusammengefügt (schneller auf Handys).
export function buildMap(map, shadows) {
  const root = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(map.half * 2 + 40, map.half * 2 + 40), material(map.ground));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  root.add(ground);

  const byColor = new Map();
  const push = (geo, color, matrix) => {
    const g = geo.clone().applyMatrix4(matrix);
    if (!byColor.has(color)) byColor.set(color, []);
    byColor.get(color).push(g);
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();

  for (const b of map.boxes) {
    let geo;
    if (b.shape === 'cyl') geo = new THREE.CylinderGeometry(b.w / 2, b.w / 2, b.h, 28);
    else geo = new THREE.BoxGeometry(b.w, b.h, b.d);
    m4.compose(v.set(b.x, b.y + b.h / 2, b.z), q.identity(), sc.set(1, 1, 1));
    push(geo, b.c, m4);
    geo.dispose();
  }
  const yAxis = new THREE.Vector3(0, 1, 0);
  for (const p of map.props) {
    const rot = (p.rot || 0) * Math.PI / 2;
    const pm = new THREE.Matrix4().compose(v.set(p.x, p.y || 0, p.z), q.setFromAxisAngle(yAxis, rot), sc.set(1, 1, 1));
    for (const part of PROPS[p.type].parts) {
      const local = new THREE.Matrix4().compose(new THREE.Vector3(part.x, part.y, part.z), new THREE.Quaternion(), new THREE.Vector3(1, part.s === 'sph' && part.sy ? part.sy : 1, 1));
      push(geometry(part), part.c, new THREE.Matrix4().multiplyMatrices(pm, local));
    }
  }
  for (const [color, geos] of byColor) {
    const merged = mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g), false);
    geos.forEach(g => g.dispose());
    const mesh = new THREE.Mesh(merged, material(color));
    mesh.castShadow = shadows; mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Sucher-Spawn: gelber Munitions-Kreis
  const sp = map.seekerSpawn;
  const ring = new THREE.Mesh(new THREE.RingGeometry(sp.r - 0.25, sp.r, 48), new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(sp.x, 0.05, sp.z);
  const disk = new THREE.Mesh(new THREE.CircleGeometry(sp.r - 0.25, 48), new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.18 }));
  disk.rotation.x = -Math.PI / 2; disk.position.set(sp.x, 0.04, sp.z);
  const label = makeLabel('MUNITION', '#ffd166'); label.position.set(sp.x, 2.6, sp.z); label.scale.set(2.4, 0.6, 1);
  root.add(ring, disk, label);
  root.userData.spawnRing = ring;
  return root;
}
