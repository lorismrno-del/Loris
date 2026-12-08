// Die Maps. Boxen: x/z = Mitte, y = Unterkante, w/h/d = Größe.
// props: Objekte, in die man sich verwandeln kann. rot = Vierteldrehungen.

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function base(def) {
  const m = { boxes: [], props: [], ...def };
  m.box = (x, z, w, d, h, c, y = 0, extra = {}) => { m.boxes.push({ x, y, z, w, h, d, c, ...extra }); };
  m.prop = (type, x, z, rot = 0, y = 0) => { m.props.push({ type, x, z, rot, y }); };
  // Wand entlang X bei z, von x1 bis x2, mit Türlücken [[mitte, breite]]
  m.wallX = (z, x1, x2, h, c, gaps = [], t = 0.3) => {
    let segs = [[x1, x2]];
    for (const [gc, gw] of gaps) {
      const a = gc - gw / 2, b = gc + gw / 2;
      segs = segs.flatMap(([s, e]) => (b <= s || a >= e) ? [[s, e]] : [[s, a], [b, e]].filter(([u, v]) => v - u > 0.01));
    }
    for (const [s, e] of segs) m.box((s + e) / 2, z, e - s, t, h, c);
  };
  m.wallZ = (x, z1, z2, h, c, gaps = [], t = 0.3) => {
    let segs = [[z1, z2]];
    for (const [gc, gw] of gaps) {
      const a = gc - gw / 2, b = gc + gw / 2;
      segs = segs.flatMap(([s, e]) => (b <= s || a >= e) ? [[s, e]] : [[s, a], [b, e]].filter(([u, v]) => v - u > 0.01));
    }
    for (const [s, e] of segs) m.box(x, (s + e) / 2, t, e - s, h, c);
  };
  return m;
}

function finish(m) {
  // Material-Art jeder Box (für die Grafik) anhand ihrer Farbe
  for (const b of m.boxes) b.m = b.m || m.tex[b.c] || 'plain';
  delete m.box; delete m.prop; delete m.wallX; delete m.wallZ;
  return m;
}

// ---------------------------------------------------------------- LAGERHALLE
function lagerhalle() {
  const H = 24;
  const m = base({
    id: 'lagerhalle', name: 'Lagerhalle', desc: 'Regale, Kisten, Container und ein Büro',
    half: H, ground: 0x9a9b9c, groundTex: 'concrete', sky: 0x9fb4c7, fog: [60, 200], ambient: 0.75,
    sun: { elev: 52, azim: 150 }, fogColor: 0xc8d4de, grass: false,
    tex: { 0xb7ab92: 'brick', 0x6d6f73: 'metal', 0x9a9ea3: 'concrete', 0x2d5aa0: 'paint', 0xc98a3a: 'wood',
      0x2f7d4b: 'corrugated', 0x276a3f: 'corrugated', 0xa0442e: 'corrugated', 0xe0b21f: 'paint', 0x222222: 'plastic',
      0x444444: 'metal', 0x555555: 'metal', 0x7d7f82: 'concrete', 0xd9d4c7: 'plaster' },
    seekerSpawn: { x: 0, z: -20.5, r: 2.6 }, hiderSpawn: { x: 0, z: 2, r: 3 },
  });
  const WALL = 0xb7ab92;
  m.wallX(-H, -H, H, 7, WALL); m.wallX(H, -H, H, 7, WALL);
  m.wallZ(-H, -H, H, 7, WALL); m.wallZ(H, -H, H, 7, WALL);
  // Dachträger (nur Deko, sehr hoch)
  for (let x = -18; x <= 18; x += 9) m.box(x, 0, 0.4, 2 * H, 0.5, 0x6d6f73, 6.5);
  // Säulen
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 8], [6, 8]]) m.box(x, z, 0.6, 0.6, 7, 0x9a9ea3);

  const r = rng(7);
  const small = ['crateSmall', 'cardboard', 'cardboard', 'crateSmall', 'tires'];
  // Regale
  const rack = (x, z1, z2) => {
    const len = z2 - z1, zc = (z1 + z2) / 2, RC = 0x2d5aa0, PL = 0xc98a3a;
    for (const y of [0, 1.2, 2.4]) m.box(x, zc, 1.2, len, 0.1, PL, y);
    for (const z of [z1 + 0.06, zc, z2 - 0.06]) for (const dx of [-0.55, 0.55]) m.box(x + dx, z, 0.1, 0.1, 2.6, RC);
    for (const y of [0.1, 1.3, 2.5]) {
      for (let z = z1 + 0.8; z < z2 - 0.6; z += 1.3 + r() * 1.2) {
        if (r() < 0.35) continue;
        const t = y === 2.5 && r() < 0.4 ? (r() < 0.5 ? 'barrel' : 'barrelBlue') : small[Math.floor(r() * small.length)];
        m.prop(t, x, z, Math.floor(r() * 2), y);
      }
    }
  };
  for (const x of [-19, -14, 14, 19]) { rack(x, -14, -3); rack(x, 2, 13); }

  // Container
  const cx = -4, cz = 16;
  m.box(cx, cz - 1.2, 6, 0.1, 2.6, 0x2f7d4b); m.box(cx, cz + 1.2, 6, 0.1, 2.6, 0x2f7d4b);
  m.box(cx - 3, cz, 0.1, 2.5, 2.6, 0x2f7d4b); m.box(cx, cz, 6.1, 2.5, 0.1, 0x276a3f, 2.6);
  m.prop('crate', cx - 2.3, cz - 0.5); m.prop('crateSmall', cx - 2.4, cz + 0.6); m.prop('barrel', cx - 1.0, cz + 0.6);
  // zweiter Container (geschlossen, man kann drauf)
  m.box(1, 20.5, 6, 2.5, 2.6, 0xa0442e);

  // Gabelstapler
  m.box(6, -10, 1.4, 2.2, 1.2, 0xe0b21f); m.box(6, -10.4, 1.2, 1.0, 1.0, 0x222222, 1.2);
  m.box(6, -8.6, 1.2, 0.2, 2.4, 0x444444); m.box(6, -8.1, 1.0, 0.9, 0.06, 0x555555, 0.15);

  // Laderampe mit Treppe
  m.box(-14, 22, 12, 4, 1.2, 0x7d7f82);
  m.box(-6.8, 21, 1.6, 2, 0.4, 0x7d7f82); m.box(-7.2, 21, 0.8, 2, 0.8, 0x7d7f82);
  m.prop('crate', -18, 22.5, 0, 1.2); m.prop('crate', -17, 22.5, 0, 1.2); m.prop('crate', -17.5, 22.5, 0, 2.2);
  m.prop('pallet', -12, 21.5, 0, 1.2); m.prop('cardboard', -12, 21.5, 0, 1.35); m.prop('barrelBlue', -10, 23, 0, 1.2);

  // Büro
  const OW = 0xd9d4c7;
  m.wallX(14, 14, H, 3, OW, [[17, 1.4]]); m.wallZ(14, 14, H, 3, OW, [[20, 0]]);
  m.prop('table', 19, 19.5); m.prop('chair', 18.5, 18.7); m.prop('chair', 19.6, 20.4, 2);
  m.prop('plant', 23.2, 23.2); m.prop('lamp', 15, 23.2); m.prop('cabinet', 23.4, 17, 1);
  m.prop('trash', 15, 15); m.prop('tv', 19, 23.4, 2); m.prop('cardboard', 21.5, 15);

  // Kisten-Stapel und Fässer
  const cluster = (x, z) => {
    m.prop('crate', x, z); m.prop('crate', x + 1.05, z); m.prop('crate', x, z + 1.05);
    m.prop('crate', x + 0.5, z + 0.5, 0, 1);
  };
  cluster(-9, -11); cluster(8, 3); cluster(-10, 6);
  for (const [x, z] of [[-3, -4], [-2, -4], [-2.5, -3], [9, -4], [10, 10], [11, 10], [-21.5, -21.5], [-20.5, -21.5], [21.5, -21.5], [2, 12]])
    m.prop(r() < 0.5 ? 'barrel' : 'barrelBlue', x, z);
  for (const [x, z] of [[-2, 4], [3, -2], [-8, -1], [9, 13], [-1, 9], [4, 7]]) m.prop('pallet', x, z, Math.floor(r() * 2));
  m.prop('crateSmall', -2, 4, 0, 0.15); m.prop('cardboard', 3, -2, 1, 0.15); m.prop('cardboard', 4, 7, 0, 0.15);
  for (const [x, z] of [[-3.5, -17], [3.5, -17], [-1.5, -16.5], [1.5, -16.5]]) m.prop('cone', x, z);
  m.prop('tires', 11, -14); m.prop('tires', 12, -14); m.prop('trash', -11, -22.5); m.prop('trash', 10, -22.5);
  for (const [x, z] of [[-6, 1], [6, 1], [0, -8], [-3, 13], [12, -1], [-12, -1], [1, 18]]) m.prop(small[Math.floor(r() * 4)], x, z, Math.floor(r() * 2));
  return finish(m);
}

// ---------------------------------------------------------------- STADTPARK
function stadtpark() {
  const H = 32;
  const m = base({
    id: 'stadtpark', name: 'Stadtpark', desc: 'Bäume, Büsche, Brunnen, Kiosk und Spielplatz',
    half: H, ground: 0x6f9a4c, groundTex: 'grass', sky: 0x8cc6ef, fog: [70, 220], ambient: 0.85,
    sun: { elev: 38, azim: 125 }, fogColor: 0xc9dbe8, grass: true,
    tex: { 0x2f6b2a: 'leaves', 0xc9b48a: 'gravel', 0xb9b4a8: 'stone', 0x4a90c8: 'water', 0x3f7fb5: 'water',
      0xd6b98a: 'planks', 0xb33b2e: 'corrugated', 0x8b5a2b: 'wood', 0xe3cf8f: 'sand', 0xd9463b: 'paint',
      0xe0b21f: 'paint', 0x3b8ad9: 'plastic', 0x666666: 'metal' },
    seekerSpawn: { x: 0, z: -27.5, r: 2.6 }, hiderSpawn: { x: 6, z: 6, r: 3 },
  });
  const HEDGE = 0x2f6b2a;
  m.wallX(-H, -H, H, 2.4, HEDGE, [], 1.2); m.wallX(H, -H, H, 2.4, HEDGE, [], 1.2);
  m.wallZ(-H, -H, H, 2.4, HEDGE, [], 1.2); m.wallZ(H, -H, H, 2.4, HEDGE, [], 1.2);
  // Wege
  m.box(0, 0, 2 * H, 3, 0.03, 0xc9b48a, 0, { noCollide: true });
  m.box(0, 0, 3, 2 * H, 0.03, 0xc9b48a, 0, { noCollide: true });
  // Brunnen
  m.box(0, 0, 6, 6, 0.6, 0xb9b4a8, 0, { shape: 'cyl' });
  m.box(0, 0, 5.2, 5.2, 0.05, 0x4a90c8, 0.6, { shape: 'cyl', noCollide: true });
  m.box(0, 0, 0.8, 0.8, 2.2, 0xb9b4a8, 0.6, { shape: 'cyl' });
  m.box(0, 0, 2, 2, 0.2, 0xb9b4a8, 2.0, { shape: 'cyl' });
  // Teich
  m.box(-18, -16, 10, 7, 0.04, 0x3f7fb5, 0, { noCollide: true });
  // Kiosk
  const KW = 0xd6b98a, kx = 18, kz = 18;
  m.wallX(kz - 3, kx - 3.5, kx + 3.5, 3, KW, [[kx + 1.5, 1.4]]); m.wallX(kz + 3, kx - 3.5, kx + 3.5, 3, KW);
  m.wallZ(kx - 3.5, kz - 3, kz + 3, 3, KW); m.wallZ(kx + 3.5, kz - 3, kz + 3, 3, KW);
  m.box(kx, kz, 7.3, 6.3, 0.2, 0xb33b2e, 3);
  m.box(kx - 1.5, kz - 1.7, 3, 0.6, 1.0, 0x8b5a2b);
  m.prop('crate', kx - 2.7, kz + 2.3); m.prop('cardboard', kx - 1.5, kz + 2.4); m.prop('fridge', kx + 2.9, kz + 2.4);
  m.prop('crateSmall', kx + 1, kz + 2.4); m.prop('trash', kx + 2.9, kz - 0.5);
  m.prop('table', kx + 2, kz - 6); m.prop('chair', kx + 1.5, kz - 6.8); m.prop('chair', kx + 2.5, kz - 5.2, 2);
  m.prop('plant', kx - 3, kz - 4); m.prop('plant', kx + 4, kz - 4);
  // Spielplatz
  const px = -18, pz = 18;
  m.box(px, pz - 3, 6, 0.3, 0.3, 0x8b5a2b); m.box(px, pz + 3, 6, 0.3, 0.3, 0x8b5a2b);
  m.box(px - 3, pz, 0.3, 6, 0.3, 0x8b5a2b); m.box(px + 3, pz, 0.3, 6, 0.3, 0x8b5a2b);
  m.box(px, pz, 5.7, 5.7, 0.05, 0xe3cf8f, 0, { noCollide: true });
  m.box(px + 7, pz, 2, 2, 2, 0xd9463b); m.box(px + 7, pz + 1.5, 1.2, 1, 1.4, 0xe0b21f);
  m.box(px + 7, pz - 2.2, 1.2, 2.4, 0.08, 0x3b8ad9, 1.0, { noCollide: true });
  m.box(px + 6.4, pz - 2.2, 0.1, 0.1, 2.2, 0x666666); m.box(px + 7.6, pz - 2.2, 0.1, 0.1, 2.2, 0x666666);
  m.prop('crateSmall', px - 1, pz + 1); m.prop('bench', px, pz - 5);

  // Bänke, Laternen, Mülleimer entlang der Wege
  for (const s of [-1, 1]) {
    for (const d of [8, 18, 26]) {
      m.prop('bench', d * s, 2.4, 2); m.prop('bench', 2.4, d * s, 1);
      m.prop('lamppost', d * s + 3, -2.2); m.prop('lamppost', -2.2, d * s + 3);
      m.prop('trash', d * s - 1.6, 2.5);
    }
  }
  for (const [x, z] of [[4, 4], [-4, -4], [4, -4], [-4, 4]]) m.prop('plant', x, z);
  m.prop('hydrant', 3, -12); m.prop('hydrant', -12, 3); m.prop('hydrant', 24, -3);

  // Bäume, Büsche, Steine zufällig (aber fest)
  const r = rng(42);
  const placed = m.props.map(p => [p.x, p.z]);
  const bad = (x, z) =>
    Math.abs(x) < 3 || Math.abs(z) < 3 || Math.hypot(x, z) < 6 ||
    (x > kx - 5 && x < kx + 5 && z > kz - 8 && z < kz + 5) ||
    (x > px - 5 && x < px + 10 && z > pz - 6 && z < pz + 5) ||
    (Math.abs(x) < 6 && z < -22) || placed.some(([a, b]) => Math.hypot(a - x, b - z) < 2.2);
  const scatter = (type, n, rot = true) => {
    let tries = 0;
    while (n > 0 && tries++ < 3000) {
      const x = (r() * 2 - 1) * (H - 3), z = (r() * 2 - 1) * (H - 3);
      if (bad(x, z)) continue;
      const inPond = x > -23.5 && x < -12.5 && z > -20 && z < -12;
      if (inPond && type !== 'rock') continue;
      m.prop(type, x, z, rot ? Math.floor(r() * 4) : 0); placed.push([x, z]); n--;
    }
  };
  scatter('tree', 26); scatter('bush', 34); scatter('rock', 14); scatter('plant', 4);
  scatter('crateSmall', 3); scatter('cone', 3); scatter('trash', 3);
  return finish(m);
}

// ---------------------------------------------------------------- VILLA
function villa() {
  const H = 22;
  const m = base({
    id: 'villa', name: 'Villa', desc: 'Großes Haus mit Garage, Küche, Schlafzimmer und Garten',
    half: H, ground: 0x739f50, groundTex: 'grass', sky: 0xa9d2f0, fog: [60, 200], ambient: 0.8,
    sun: { elev: 42, azim: 210 }, fogColor: 0xcbdcea, grass: true,
    tex: { 0xe8e2d3: 'wood', 0xb78a5c: 'planks', 0x8f9296: 'concrete', 0xd8d6cf: 'tiles', 0xbcb3a3: 'stone',
      0xe6dccb: 'plaster', 0xdcd2c0: 'plaster', 0x2f5fa8: 'paint', 0x26508d: 'paint', 0xcfc8bb: 'stone', 0x555555: 'stone' },
    seekerSpawn: { x: 1, z: -17.5, r: 2.6 }, hiderSpawn: { x: 1, z: 3, r: 2.5 },
  });
  // Gartenzaun
  const F = 0xe8e2d3;
  m.wallX(-H, -H, H, 1.4, F, [], 0.2); m.wallX(H, -H, H, 1.4, F, [], 0.2);
  m.wallZ(-H, -H, H, 1.4, F, [], 0.2); m.wallZ(H, -H, H, 1.4, F, [], 0.2);
  // Böden
  m.box(1, 1, 30, 22, 0.04, 0xb78a5c, 0, { noCollide: true });
  m.box(-9.5, -4.5, 11, 11, 0.05, 0x8f9296, 0, { noCollide: true });
  m.box(10.5, -4.5, 9, 11, 0.05, 0xd8d6cf, 0, { noCollide: true });
  m.box(1, -14, 2, 8, 0.03, 0xbcb3a3, 0, { noCollide: true });
  // Außenwände
  const W = 0xe6dccb, IW = 0xdcd2c0, WH = 3.2;
  m.wallX(-10, -14, 16, WH, W, [[1, 2], [-9.5, 4]]);
  m.wallX(12, -14, 16, WH, W, [[1, 0]]);
  m.wallZ(-14, -10, 12, WH, W);
  m.wallZ(16, -10, 12, WH, W, [[-4, 1.2]]);
  // Innenwände
  m.wallZ(-4, -10, 12, WH, IW, [[-5, 1.4], [7, 1.4]]);
  m.wallZ(6, -10, 12, WH, IW, [[-4, 1.4], [6, 1.4]]);
  m.wallX(1, -14, -4, WH, IW, [[-9.5, 1.4]]);
  m.wallX(1, 6, 16, WH, IW, [[10.5, 1.4]]);

  // Garage
  m.box(-10.5, -4.5, 2, 4, 1.0, 0x2f5fa8, 0); m.box(-10.5, -4.2, 1.8, 2, 0.7, 0x26508d, 1.0);
  m.prop('crate', -5, -8.8); m.prop('crate', -5, -7.7); m.prop('crateSmall', -5.1, -6.7); m.prop('crate', -5, -8.2, 0, 1);
  m.prop('barrel', -13.2, -9.2); m.prop('barrelBlue', -12.2, -9.2); m.prop('tires', -13.3, -0.3);
  m.prop('cabinet', -7, 0.45); m.prop('cardboard', -8.5, -1); m.prop('cone', -7.5, -9.2); m.prop('cone', -13.3, -6);
  m.prop('pallet', -13, -2.5, 1); m.prop('crateSmall', -13, -2.5, 0, 0.15);

  // Schlafzimmer
  m.prop('bed', -11, 10.6); m.prop('cabinet', -13.4, 4, 1); m.prop('plant', -4.7, 11.3);
  m.prop('lamp', -13.3, 11.3); m.prop('table', -8, 1.8); m.prop('chair', -8, 2.6, 2);
  m.prop('tv', -7, 11.4, 2); m.prop('cardboard', -5, 4); m.prop('crateSmall', -13.3, 7);

  // Wohnzimmer / Flur
  m.prop('sofa', 1, 5); m.prop('tv', 1, 11.4, 2); m.prop('table', 1, 7.6);
  m.prop('plant', -3.3, 11.3); m.prop('plant', 5.3, 11.3); m.prop('plant', -3.3, -9.3); m.prop('plant', 5.3, -9.3);
  m.prop('lamp', 5.2, 3); m.prop('lamp', -3.2, 3);
  m.prop('table', 1, -4); m.prop('chair', 0.4, -4.8); m.prop('chair', 1.6, -4.8);
  m.prop('chair', 0.4, -3.2, 2); m.prop('chair', 1.6, -3.2, 2);
  m.prop('cabinet', -3.45, 0, 1); m.prop('trash', 5.3, -6.5); m.prop('cardboard', -3, -7);

  // Küche
  m.box(10.5, -9.5, 5, 0.6, 0.9, 0xcfc8bb); m.box(10.5, -9.5, 5.1, 0.7, 0.05, 0x555555, 0.9);
  m.prop('fridge', 15.3, -9.3); m.prop('table', 10.5, -4.5);
  m.prop('chair', 10, -5.3); m.prop('chair', 11, -5.3); m.prop('chair', 10, -3.7, 2); m.prop('chair', 11, -3.7, 2);
  m.prop('trash', 7, -9.3); m.prop('plant', 15.3, 0.3); m.prop('cabinet', 15.4, -6.5, 1); m.prop('crateSmall', 7, 0.3);

  // Arbeitszimmer
  m.prop('table', 10, 11.2); m.prop('chair', 10, 10.4, 2); m.prop('lamp', 15.3, 11.3);
  m.prop('plant', 7, 11.3); m.prop('cabinet', 15.4, 5, 1); m.prop('cardboard', 7, 2); m.prop('crateSmall', 8, 2);
  m.prop('trash', 13, 1.8); m.prop('sofa', 12.5, 7, 2);

  // Garten
  for (const [x, z] of [[-19, -18], [18, -19], [-19, 17], [19, 16], [-19, 1], [19.5, -2], [3, 18], [-8, 18.5], [12, 18.5]]) m.prop('tree', x, z);
  for (const [x, z] of [[-5, -12], [7, -12], [-14, -12.5], [12, -12.5], [17.5, 8], [-16.5, -6], [-17, 9], [9, 15], [-3, 15], [15, 15]]) m.prop('bush', x, z);
  m.prop('bench', 13, 20, 2); m.prop('bench', -12, 20, 2); m.prop('hydrant', 4.5, -14);
  m.prop('rock', -17, -15); m.prop('rock', 17, 10); m.prop('plant', -0.5, -11.2); m.prop('plant', 2.5, -11.2);
  m.prop('trash', -2, -12); m.prop('barrel', -17, 13); m.prop('crate', 18, -12);
  return finish(m);
}

export const MAPS = [lagerhalle(), stadtpark(), villa()];
export const MAP_BY_ID = Object.fromEntries(MAPS.map(m => [m.id, m]));
