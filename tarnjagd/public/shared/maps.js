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
  delete m.box; delete m.prop; delete m.wallX; delete m.wallZ; delete m.hut; delete m.lines; delete m.flat;
  m.quests ||= [];
  return m;
}

// Kleine Bauhelfer, die alle Maps nutzen
function helpers(m) {
  // Häuschen mit Tür (Seite 'n','s','e','w'), Dach und Wandfarbe
  m.hut = (x, z, w, d, h, wall, roof, door = 's', doorW = 1.6) => {
    const g = c => [[c, doorW]];
    m.wallX(z - d / 2, x - w / 2, x + w / 2, h, wall, door === 's' ? g(x) : [], 0.2);
    m.wallX(z + d / 2, x - w / 2, x + w / 2, h, wall, door === 'n' ? g(x) : [], 0.2);
    m.wallZ(x - w / 2, z - d / 2, z + d / 2, h, wall, door === 'w' ? g(z) : [], 0.2);
    m.wallZ(x + w / 2, z - d / 2, z + d / 2, h, wall, door === 'e' ? g(z) : [], 0.2);
    m.box(x, z, w + 0.6, d + 0.6, 0.18, roof, h);
  };
  // Parkplatz-Linien (nur Farbe auf dem Boden)
  m.lines = (x1, x2, z, len, step, c = 0xe8e8e2) => {
    for (let x = x1; x <= x2 + 0.01; x += step) m.box(x, z, 0.12, len, 0.012, c, 0.03, { noCollide: true });
  };
  m.flat = (x, z, w, d, c, y = 0, h = 0.03) => m.box(x, z, w, d, h, c, y, { noCollide: true });
}

// ---------------------------------------------------------------- LAGERHALLE
function lagerhalle() {
  const H = 38, IN = 24;
  const m = base({
    id: 'lagerhalle', name: 'Lagerhalle', desc: 'Große Halle mit Regalen und Büro, draußen Lkw, Container und Parkplatz',
    half: H, ground: 0x76787b, groundTex: 'asphalt', sky: 0x9fb4c7, fog: [80, 280], ambient: 0.75,
    sun: { elev: 50, azim: 150 }, fogColor: 0xc8d4de, grass: false, backdrop: 'city',
    tex: { 0xb7ab92: 'brick', 0x6d6f73: 'metal', 0x9a9ea3: 'concrete', 0x2d5aa0: 'paint', 0xc98a3a: 'wood',
      0x2f7d4b: 'corrugated', 0x276a3f: 'corrugated', 0xa0442e: 'corrugated', 0xe0b21f: 'paint', 0x222222: 'plastic',
      0x444444: 'metal', 0x555555: 'metal', 0x7d7f82: 'concrete', 0xd9d4c7: 'plaster', 0xa3a5a6: 'concrete',
      0x7b8085: 'metal', 0xe8e8e2: 'paint', 0xf0c419: 'paint', 0x2b5f8a: 'corrugated', 0xc46a2b: 'corrugated',
      0xeeeeee: 'paint', 0x8e2b22: 'paint', 0x3d6b4f: 'metal', 0x6b5a45: 'gravel', 0xc7ccd1: 'metal', 0x9c9c94: 'concrete',
      0x5b4636: 'wood' },
    seekerSpawn: { x: 0, z: -20.5, r: 2.6 }, hiderSpawn: { x: 0, z: 2, r: 3 },
  });
  helpers(m);
  const WALL = 0xb7ab92;
  // Halle: Boden, Außenwände mit Toren
  m.flat(0, 0, IN * 2, IN * 2, 0xa3a5a6);
  m.wallX(-IN, -IN, IN, 7, WALL, [[-12, 4.5]], 0.4); m.wallX(IN, -IN, IN, 7, WALL, [[9, 4.5]], 0.4);
  m.wallZ(-IN, -IN, IN, 7, WALL, [[-8, 4]], 0.4); m.wallZ(IN, -IN, IN, 7, WALL, [[-8, 4]], 0.4);
  for (const [x, z, w, d] of [[-12, -IN, 4.5, 0.4], [9, IN, 4.5, 0.4], [-IN, -8, 0.4, 4], [IN, -8, 0.4, 4]]) m.box(x, z, w + 0.4, d + 0.4, 1.2, WALL, 5.8);
  // Dachträger
  for (let x = -18; x <= 18; x += 9) m.box(x, 0, 0.4, 2 * IN, 0.5, 0x6d6f73, 6.5);
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 8], [6, 8]]) m.box(x, z, 0.6, 0.6, 7, 0x9a9ea3);
  // Gelbe Fahrwege in der Halle
  for (const x of [-10.5, 10.5]) m.flat(x, -5, 0.15, 30, 0xf0c419, 0.031, 0.01);

  const r = rng(7);
  const small = ['crateSmall', 'cardboard', 'cardboard', 'crateSmall', 'tires'];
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

  // Container in der Halle
  const cx = -4, cz = 16;
  m.box(cx, cz - 1.2, 6, 0.1, 2.6, 0x2f7d4b); m.box(cx, cz + 1.2, 6, 0.1, 2.6, 0x2f7d4b);
  m.box(cx - 3, cz, 0.1, 2.5, 2.6, 0x2f7d4b); m.box(cx, cz, 6.1, 2.5, 0.1, 0x276a3f, 2.6);
  m.prop('crate', cx - 2.3, cz - 0.5); m.prop('crateSmall', cx - 2.4, cz + 0.6); m.prop('barrel', cx - 1.0, cz + 0.6);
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
  m.wallX(14, 14, IN, 3, OW, [[17, 1.4]]); m.wallZ(14, 14, IN, 3, OW, [[20, 0]]);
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

  // ---------- Gelände draußen
  const FENCE = 0x7b8085;
  m.wallX(-H, -H, H, 2.6, FENCE, [], 0.12); m.wallX(H, -H, H, 2.6, FENCE, [], 0.12);
  m.wallZ(-H, -H, H, 2.6, FENCE, [], 0.12); m.wallZ(H, -H, H, 2.6, FENCE, [], 0.12);
  for (let t = -H; t <= H; t += 4) for (const [x, z] of [[t, -H], [t, H], [-H, t], [H, t]]) m.box(x, z, 0.14, 0.14, 2.8, FENCE);

  // Lkw (Auflieger hoch: kleine Verstecker passen darunter)
  const truck = (x, z, alongX, color, len = 9) => {
    const [w, d] = alongX ? [len, 2.5] : [2.5, len];
    m.box(x, z, w, d, 2.8, color, 1.15);
    const o = len / 2 + 1.35;
    const [kx, kz] = alongX ? [x + o, z] : [x, z - o];
    m.box(kx, kz, 2.4, 2.4, 2.4, 0xeeeeee, 0.75); m.box(kx, kz, 2.3, 2.3, 0.7, 0x222222, 0.05);
    for (const s of [-1, 1]) {
      const [ax, az] = alongX ? [x + s * (len / 2 - 1.3), z] : [x, z + s * (len / 2 - 1.3)];
      m.box(ax, az, alongX ? 1.6 : 2.4, alongX ? 2.4 : 1.6, 0.95, 0x222222, 0.1);
    }
  };
  truck(-12, -31.5, false, 0x8e2b22);   // vor dem Süd-Tor
  truck(19, 31.5, true, 0x2b5f8a);       // Nordhof

  // Pförtnerhaus
  m.hut(8, -33, 3.2, 3.2, 2.6, OW, 0x6d6f73, 'n');
  m.prop('chair', 8.5, -33.5); m.prop('tv', 7.2, -34.1);

  // Containerlager im Westen (zum Teil gestapelt, einer offen)
  const CONT = [0xa0442e, 0x2f7d4b, 0x2b5f8a, 0xc46a2b];
  const cont = (x, z, c, y = 0) => m.box(x, z, 2.5, 6, 2.6, c, y);
  cont(-31, -30, CONT[0]); cont(-34.6, -30, CONT[2]); cont(-34.6, -30, CONT[3], 2.6);
  cont(-31, -20, CONT[1]); cont(-31, -20, CONT[0], 2.6);
  cont(-34.6, -9, CONT[3]);
  cont(-31, 11, CONT[2]); cont(-34.6, 11, CONT[1]); cont(-34.6, 11, CONT[0], 2.6);
  cont(-31, 24, CONT[3]); cont(-34.6, 24, CONT[2]);
  // offener Container (Tür zur Halle)
  const ox = -32.5, oz = 1;
  m.box(ox, oz - 3, 2.5, 0.1, 2.6, 0x2b5f8a); m.box(ox, oz + 3, 2.5, 0.1, 2.6, 0x2b5f8a);
  m.box(ox - 1.25, oz, 0.1, 6, 2.6, 0x2b5f8a); m.box(ox, oz, 2.6, 6.1, 0.1, 0x2b5f8a, 2.6);
  m.prop('crate', ox - 0.5, oz - 2.2); m.prop('cardboard', ox - 0.6, oz - 1); m.prop('tires', ox - 0.6, oz + 2.2); m.prop('crateSmall', ox - 0.6, oz + 0.8);

  // Nordhof: Parkplatz
  m.lines(-23.5, 2.5, 33, 5, 3.25);
  const cars = ['car', 'carBlue', 'carWhite', 'carGrey'];
  for (const [i, x] of [-21.9, -18.6, -12.1, -8.8, -2.3].entries()) m.prop(cars[i % 4], x, 33.2, i % 2 ? 2 : 0);
  m.box(-15.4, 26, 2.2, 1.5, 1.3, 0x3d6b4f); m.box(-12.8, 26, 2.2, 1.5, 1.3, 0x3d6b4f);
  m.flat(-31, 33, 9, 7, 0x6b5a45);
  for (const [x, z] of [[-35, 30], [-27, 36], [30, 36], [35, 36], [-36.5, -36.5]]) m.prop('tree', x, z);
  for (const [x, z] of [[-29.5, 29.5], [-34, 36], [28, 35.6], [33, 34]]) m.prop('bush', x, z);

  // Osthof: Tank, Unterstand, Paletten
  m.box(32, 28, 3.2, 3.2, 4.2, 0xc7ccd1, 0, { shape: 'cyl' });
  m.box(32, 28, 0.5, 0.5, 0.6, 0x6d6f73, 4.2, { shape: 'cyl' });
  for (const [x, z] of [[29, -13.5], [35, -13.5], [29, -4.5], [35, -4.5]]) m.box(x, z, 0.2, 0.2, 3, 0x6d6f73);
  m.box(32, -9, 7, 10, 0.15, 0x7b8085, 3);
  m.prop('pallet', 31, -12); m.prop('crate', 31, -12, 0, 0.15); m.prop('pallet', 33.5, -11); m.prop('cardboard', 33.5, -11, 1, 0.15);
  m.prop('crate', 30.5, -7); m.prop('crate', 31.5, -7); m.prop('crate', 31, -7, 0, 1); m.prop('tires', 34.5, -6); m.prop('tires', 35.2, -7.2);
  for (const [x, z] of [[28.5, 6], [29.5, 6], [36, 14], [36, 15], [-27.5, -36], [-26.5, -36]]) m.prop(r() < 0.5 ? 'barrel' : 'barrelBlue', x, z);
  for (const [x, z] of [[33, 2], [26.5, 18], [-27, 5], [-28, -3], [14, -36], [-3, 27.5]]) m.prop('pallet', x, z, Math.floor(r() * 2));
  m.prop('crateSmall', 33, 2, 0, 0.15); m.prop('cardboard', -27, 5, 0, 0.15);
  for (const [x, z] of [[-14, -27], [-10, -27], [4, 27], [14, 27], [27, -25], [27, -21]]) m.prop('cone', x, z);
  for (const [x, z] of [[0, -30], [26, 0], [-26, -15], [0, 30], [26, 20], [-26, 18], [20, -30]]) m.prop('lamppost', x, z);
  m.prop('trash', 5.5, -31); m.prop('trash', 26, 10); m.prop('trash', -26, 30); m.prop('hydrant', 25.5, -15);
  m.prop('tires', 36, 36); m.prop('tires', 36.3, 35); m.prop('crate', 36, -36); m.prop('crate', 35, -36); m.prop('crateSmall', 35.5, -35);

  m.quests = [
    { x: -22.4, z: -18, type: 'fuse' }, { x: 21.5, z: 20.6, type: 'pc' }, { x: 8, z: -29.6, type: 'radio' },
    { x: 29.2, z: 28, type: 'valve' }, { x: 33, z: -30, type: 'fuse' }, { x: -31, z: 33, type: 'dig' },
    { x: -11.5, z: 12, type: 'valve' },
  ];
  return finish(m);
}

// ---------------------------------------------------------------- STADTPARK
function stadtpark() {
  const H = 46;
  const m = base({
    id: 'stadtpark', name: 'Stadtpark', desc: 'Riesiger Park mit See, Café, Sportplatz, Spielplatz und Parkplatz',
    half: H, ground: 0x6f9a4c, groundTex: 'grass', sky: 0x8cc6ef, fog: [90, 320], ambient: 0.85,
    sun: { elev: 38, azim: 125 }, fogColor: 0xc9dbe8, grass: true, backdrop: 'forest',
    tex: { 0x2f6b2a: 'leaves', 0xc9b48a: 'gravel', 0xb9b4a8: 'stone', 0x4a90c8: 'water', 0x3f7fb5: 'water',
      0xd6b98a: 'planks', 0xb33b2e: 'corrugated', 0x8b5a2b: 'wood', 0xe3cf8f: 'sand', 0xd9463b: 'paint',
      0xe0b21f: 'paint', 0x3b8ad9: 'plastic', 0x666666: 'metal', 0xe6dccb: 'plaster', 0x7a3b2e: 'planks',
      0x6a6c70: 'asphalt', 0xe8e8e2: 'paint', 0xb5553c: 'clay', 0x9a9c9e: 'stone', 0xb7ab92: 'brick', 0x5c3b1c: 'wood',
      0x3d6fa3: 'water', 0x2e5a2a: 'leaves' },
    seekerSpawn: { x: 0, z: -27.5, r: 2.6 }, hiderSpawn: { x: 6, z: 6, r: 3 },
  });
  helpers(m);
  const HEDGE = 0x2f6b2a;
  m.wallX(-H, -H, H, 2.6, HEDGE, [], 1.4); m.wallX(H, -H, H, 2.6, HEDGE, [], 1.4);
  m.wallZ(-H, -H, H, 2.6, HEDGE, [], 1.4); m.wallZ(H, -H, H, 2.6, HEDGE, [], 1.4);
  // Wege
  const PATH = 0xc9b48a;
  m.flat(0, 0, 2 * H, 3, PATH); m.flat(0, 0, 3, 2 * H, PATH);
  m.flat(0, 30, 2 * H, 2.4, PATH, 0.005); m.flat(-30, 0, 2.4, 2 * H, PATH, 0.005);
  // Brunnen
  m.box(0, 0, 6, 6, 0.6, 0xb9b4a8, 0, { shape: 'cyl' });
  m.box(0, 0, 5.2, 5.2, 0.05, 0x4a90c8, 0.6, { shape: 'cyl', noCollide: true });
  m.box(0, 0, 0.8, 0.8, 2.2, 0xb9b4a8, 0.6, { shape: 'cyl' });
  m.box(0, 0, 2, 2, 0.2, 0xb9b4a8, 2.0, { shape: 'cyl' });
  // kleiner Teich
  m.flat(-18, -16, 10, 7, 0x3f7fb5, 0, 0.04);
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
  m.flat(px, pz, 5.7, 5.7, 0xe3cf8f, 0, 0.05);
  m.box(px + 7, pz, 2, 2, 2, 0xd9463b); m.box(px + 7, pz + 1.5, 1.2, 1, 1.4, 0xe0b21f);
  m.box(px + 7, pz - 2.2, 1.2, 2.4, 0.08, 0x3b8ad9, 1.0, { noCollide: true });
  m.box(px + 6.4, pz - 2.2, 0.1, 0.1, 2.2, 0x666666); m.box(px + 7.6, pz - 2.2, 0.1, 0.1, 2.2, 0x666666);
  m.prop('crateSmall', px - 1, pz + 1); m.prop('bench', px, pz - 5);

  // See mit Bootshaus und Steg
  const lx = 31, lz = -31;
  m.flat(lx, lz, 22, 19, 0x3d6fa3, 0, 0.04);
  m.box(lx - 6, lz + 7, 2, 6, 0.35, 0xd6b98a, 0); // Steg
  for (const [x, z] of [[lx - 6.8, lz + 4.4], [lx - 5.2, lz + 4.4]]) m.box(x, z, 0.2, 0.2, 1.0, 0x5c3b1c);
  m.hut(lx - 4, lz + 13.5, 5, 4, 2.8, KW, 0x7a3b2e, 'w');
  m.prop('crateSmall', lx - 5.5, lz + 12.6); m.prop('barrel', lx - 2.3, lz + 14.5); m.prop('tires', lx - 2.3, lz + 12.4);

  // Café mit Terrasse
  const fx = -39, fz = -2;
  m.hut(fx, fz, 8, 10, 3.2, 0xe6dccb, 0x7a3b2e, 'e', 1.6);
  m.box(fx - 1.5, fz + 2.5, 0.7, 4, 1.0, 0x8b5a2b);
  m.prop('fridge', fx - 3.3, fz - 4.2); m.prop('cabinet', fx - 3.6, fz - 1.8, 1); m.prop('table', fx + 1.2, fz - 2.6);
  m.prop('chair', fx + 1.2, fz - 3.4); m.prop('chair', fx + 1.2, fz - 1.8, 2); m.prop('plant', fx + 3.4, fz + 4.4); m.prop('trash', fx + 3.4, fz - 4.4);
  m.flat(-32.4, fz, 4.6, 10, 0xd6b98a, 0, 0.06);
  for (const z of [fz - 3.2, fz, fz + 3.2]) { m.prop('table', -32.5, z); m.prop('chair', -33.3, z, 1); m.prop('chair', -31.7, z, 3); }
  m.prop('plant', -30.6, fz - 5); m.prop('plant', -30.6, fz + 5);

  // Sportplatz (Basketball) mit Zaun
  const sx = 32, sz = 33, sw = 16, sd = 14, MESH = 0x666666;
  m.flat(sx, sz, sw, sd, 0xb5553c, 0, 0.04);
  m.wallX(sz - sd / 2, sx - sw / 2, sx + sw / 2, 3, MESH, [[sx - 4, 1.6]], 0.08);
  m.wallX(sz + sd / 2, sx - sw / 2, sx + sw / 2, 3, MESH, [], 0.08);
  m.wallZ(sx - sw / 2, sz - sd / 2, sz + sd / 2, 3, MESH, [[sz, 1.6]], 0.08);
  m.wallZ(sx + sw / 2, sz - sd / 2, sz + sd / 2, 3, MESH, [], 0.08);
  for (const s of [-1, 1]) { m.box(sx + s * 7.2, sz, 0.18, 0.18, 3.1, MESH); m.box(sx + s * 6.9, sz, 0.1, 1.6, 1.0, 0xe8e8e2, 2.6); }
  m.lines(sx, sx, sz, sd - 1, 1);
  m.prop('bench', sx - 2, sz - sd / 2 - 1.2); m.prop('bench', sx + 3, sz - sd / 2 - 1.2); m.prop('trash', sx - 6, sz - sd / 2 - 1.3);

  // Parkplatz
  m.flat(-35, -38, 18, 11, 0x6a6c70, 0, 0.035);
  m.lines(-42.5, -27.5, -38, 5, 3);
  const cars = ['car', 'carBlue', 'carWhite', 'carGrey'];
  for (const [i, x] of [-41, -38, -32, -29].entries()) m.prop(cars[i], x, -38.2, i % 2 ? 2 : 0);
  m.box(-26.3, -36, 0.4, 0.3, 1.5, 0x666666);

  // Toilettenhäuschen und Gärtnerschuppen
  m.hut(-38, 38, 4, 4, 2.8, 0xb7ab92, 0x5c3b1c, 'e');
  m.hut(10, 40, 5, 4, 2.6, KW, 0x5c3b1c, 's', 1.4);
  m.prop('tires', 8.6, 40.8); m.prop('barrel', 11.6, 41); m.prop('crateSmall', 9.6, 41.1);
  m.flat(16, 41, 4, 4, 0x5c3b1c, 0, 0.05);

  // Bänke, Laternen, Mülleimer
  for (const s of [-1, 1]) {
    for (const d of [8, 18, 26, 38]) {
      m.prop('bench', 2.4, d * s, 1); m.prop('lamppost', -2.2, d * s + 3);
      if (d === 38 && s < 0) continue; // dort steht das Café
      m.prop('bench', d * s, 2.4, 2); m.prop('lamppost', d * s + 3, -2.2);
      m.prop('trash', d * s - 1.6, 2.5);
    }
  }
  for (const x of [-40, -20, 20]) { m.prop('lamppost', x, 28.2); m.prop('bench', x > 0 ? x - 4 : x + 4, 31.8, 2); }
  for (const z of [-20, 14, 22]) { m.prop('lamppost', -28.2, z); m.prop('bench', -31.8, z + 3, 3); }
  for (const [x, z] of [[4, 4], [-4, -4], [4, -4], [-4, 4]]) m.prop('plant', x, z);
  m.prop('hydrant', 3, -12); m.prop('hydrant', -12, 3); m.prop('hydrant', 24, -3); m.prop('hydrant', -27, -32);

  m.quests = [
    { x: 6, z: -6.5, type: 'valve' }, { x: -38.8, z: 2.2, type: 'pc' }, { x: lx - 4, z: lz + 13.5, type: 'radio' },
    { x: -16.6, z: 16.6, type: 'dig' }, { x: sx - 9.6, z: sz + 4, type: 'fuse' }, { x: 22.6, z: 17, type: 'fuse' },
    { x: 16, z: 41, type: 'dig' }, { x: -25.5, z: -38, type: 'radio' },
  ];
  // Bäume, Büsche, Steine zufällig (aber fest)
  const r = rng(42);
  const placed = [...m.props.map(p => [p.x, p.z]), ...m.quests.map(q => [q.x, q.z]), ...m.quests.map(q => [q.x + 1, q.z])];
  const inRect = (x, z, x1, x2, z1, z2) => x > x1 && x < x2 && z > z1 && z < z2;
  const bad = (x, z) =>
    Math.abs(x) < 3 || Math.abs(z) < 3 || Math.hypot(x, z) < 6 || Math.abs(z - 30) < 2.4 || Math.abs(x + 30) < 2.4 ||
    inRect(x, z, kx - 5, kx + 5, kz - 8, kz + 5) || inRect(x, z, px - 5, px + 10, pz - 6, pz + 5) ||
    inRect(x, z, -6, 6, -46, -22) || inRect(x, z, lx - 12, lx + 12, lz - 10, lz + 17) ||
    inRect(x, z, fx - 5, -29, fz - 7, fz + 7) || inRect(x, z, sx - 10, sx + 10, sz - 9.5, sz + 9) ||
    inRect(x, z, -45, -25, -45, -31) || inRect(x, z, -41, -35, 35, 41) || inRect(x, z, 6, 19, 37, 44) ||
    placed.some(([a, b]) => Math.hypot(a - x, b - z) < 2.2);
  const scatter = (type, n, rot = true) => {
    let tries = 0;
    while (n > 0 && tries++ < 6000) {
      const x = (r() * 2 - 1) * (H - 3), z = (r() * 2 - 1) * (H - 3);
      if (bad(x, z)) continue;
      const inPond = x > -23.5 && x < -12.5 && z > -20 && z < -12;
      if (inPond && type !== 'rock') continue;
      m.prop(type, x, z, rot ? Math.floor(r() * 4) : 0); placed.push([x, z]); n--;
    }
  };
  scatter('tree', 58); scatter('bush', 70); scatter('rock', 26); scatter('plant', 6);
  scatter('crateSmall', 4); scatter('cone', 4); scatter('trash', 5);
  // Steine am Seeufer
  for (let a = 0; a < Math.PI * 2; a += 0.45) {
    const x = lx + Math.cos(a) * 11.6, z = lz + Math.sin(a) * 10.1;
    if (Math.abs(x) < H - 2 && Math.abs(z) < H - 2 && !(x > lx - 8 && x < lx - 4 && z > lz + 6)) m.prop('rock', x, z, Math.floor(a * 3) % 4);
  }

  return finish(m);
}

// ---------------------------------------------------------------- VILLA
function villa() {
  const H = 34, G = 22;
  const m = base({
    id: 'villa', name: 'Villa', desc: 'Großes Haus mit Garten, Pool, Gartenhaus und Straße',
    half: H, ground: 0x739f50, groundTex: 'grass', sky: 0xa9d2f0, fog: [80, 280], ambient: 0.8,
    sun: { elev: 42, azim: 210 }, fogColor: 0xcbdcea, grass: true, backdrop: 'suburb',
    tex: { 0xe8e2d3: 'wood', 0xb78a5c: 'planks', 0x8f9296: 'concrete', 0xd8d6cf: 'tiles', 0xbcb3a3: 'stone',
      0xe6dccb: 'plaster', 0xdcd2c0: 'plaster', 0x2f5fa8: 'paint', 0x26508d: 'paint', 0xcfc8bb: 'stone', 0x555555: 'stone',
      0x2f6b2a: 'leaves', 0x6a6c70: 'asphalt', 0xe8e8e2: 'paint', 0xa9abad: 'stone', 0x4fa3d9: 'water', 0x5b4636: 'clay',
      0x9b6b43: 'planks', 0x7a3b2e: 'planks', 0x9c9c94: 'concrete' },
    seekerSpawn: { x: 1, z: -17.5, r: 2.6 }, hiderSpawn: { x: 1, z: 3, r: 2.5 },
  });
  helpers(m);
  // Außengrenze: Hecke. Gartenzaun mit Toren
  m.wallX(-H, -H, H, 2.4, 0x2f6b2a, [], 1.2); m.wallX(H, -H, H, 2.4, 0x2f6b2a, [], 1.2);
  m.wallZ(-H, -H, H, 2.4, 0x2f6b2a, [], 1.2); m.wallZ(H, -H, H, 2.4, 0x2f6b2a, [], 1.2);
  const F = 0xe8e2d3;
  m.wallX(-G, -G, G, 1.4, F, [[1, 3], [-9.5, 4.6]], 0.2); m.wallX(G, -G, G, 1.4, F, [[-10, 2]], 0.2);
  m.wallZ(-G, -G, G, 1.4, F, [[-6, 2]], 0.2); m.wallZ(G, -G, G, 1.4, F, [[0, 2.5]], 0.2);
  // Böden
  m.flat(1, 1, 30, 22, 0xb78a5c, 0, 0.04);
  m.flat(-9.5, -4.5, 11, 11, 0x8f9296, 0, 0.05);
  m.flat(10.5, -4.5, 9, 11, 0xd8d6cf, 0, 0.05);
  m.flat(1, -16, 2, 12, 0xbcb3a3);
  m.flat(-9.5, -17, 5, 14, 0x9c9c94, 0, 0.035);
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
  m.prop('carWhite', -9.5, -16.5);

  // Straße im Süden
  m.flat(0, -29, 2 * H, 7, 0x6a6c70, 0, 0.035);
  m.flat(0, -24.6, 2 * H, 1.6, 0xa9abad, 0, 0.06);
  for (let x = -H + 2; x < H; x += 6) m.flat(x, -29, 3, 0.14, 0xe8e8e2, 0.04, 0.01);
  m.prop('carBlue', -22, -27.2, 1); m.prop('car', 13, -27.2, 1); m.prop('carGrey', 26, -30.8, 3); m.prop('carWhite', -4, -30.8, 3);
  for (const x of [-28, -12, 6, 22]) m.prop('lamppost', x, -24.4);
  m.prop('hydrant', -16, -24.4); m.prop('trash', 9, -24.2); m.prop('trash', 10, -24.2); m.prop('bench', -28, -23.2);

  // Pool im Osten mit Poolhaus
  const qx = 28, qz = 0;
  m.flat(qx, qz, 10, 17, 0xa9abad, 0, 0.05);
  m.flat(qx, qz - 1, 6, 11, 0x4fa3d9, 0.02, 0.05);
  for (const z of [-6, -3, 0, 3]) m.prop('bench', qx + 4.2, z, 1);
  m.prop('plant', qx - 4.3, qz - 7.6); m.prop('plant', qx + 4.3, qz - 7.6); m.prop('table', qx - 3.6, qz + 6.5); m.prop('chair', qx - 3.6, qz + 5.7);
  m.hut(qx, 12.5, 5, 4, 2.7, W, 0x7a3b2e, 's', 1.4);
  m.prop('cabinet', qx + 2, 13.6, 2); m.prop('crateSmall', qx - 1.8, 13.4); m.prop('barrelBlue', qx - 1.8, 11.8);

  // Gartenhaus und Beete im Westen
  m.hut(-29, 6, 4.4, 4.4, 2.6, 0x9b6b43, 0x5b4636, 'e', 1.6);
  m.prop('tires', -30.4, 4.6); m.prop('barrel', -30.4, 7.6); m.prop('crateSmall', -28.4, 7.7);
  for (const z of [-4, -7.5, -11]) { m.flat(-29, z, 7, 2, 0x5b4636, 0, 0.12); for (const x of [-31.5, -29, -26.5]) m.prop('plant', x, z); }
  m.prop('cone', -25, -15); m.prop('barrel', -32, -15); m.prop('crate', -32, 14); m.prop('cardboard', -30.8, 14);
  // Wäldchen im Norden mit Feuerstelle
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) m.prop('rock', 2 + Math.cos(a) * 1.4, 28 + Math.sin(a) * 1.4, Math.floor(a) % 4);
  m.prop('bench', 2, 25.2, 0); m.prop('bench', 2, 30.8, 2);
  for (const [x, z] of [[-30, 30], [-24, 27], [-16, 31], [-10, 26], [-4, 31], [9, 30], [15, 26], [22, 30], [29, 27], [30, 22], [-30, 20], [-27, -20], [30, -18], [-30, -31.5], [31, -31.5]]) m.prop('tree', x, z);
  for (const [x, z] of [[-27, 31], [-20, 28], [-12, 30.5], [6, 27], [12, 31], [19, 28], [26, 31], [-31, 24], [-25.5, 18], [31, 18], [24.5, 25], [-31, -24], [31, -24]]) m.prop('bush', x, z);
  m.prop('rock', -20, 24); m.prop('rock', 26, 23); m.prop('rock', -31, -27);

  m.quests = [
    { x: -13.2, z: -7.6, type: 'fuse' }, { x: 13, z: 10.8, type: 'pc' }, { x: qx - 4.2, z: -9.2, type: 'valve' },
    { x: -25.5, z: -13.2, type: 'dig' }, { x: -29.3, z: 6, type: 'radio' }, { x: 16, z: -23.4, type: 'fuse' },
    { x: -2, z: 9, type: 'radio' },
  ];
  return finish(m);
}

export const MAPS = [lagerhalle(), stadtpark(), villa()];
export const MAP_BY_ID = Object.fromEntries(MAPS.map(m => [m.id, m]));
