// Objekte in der Welt, in die sich Verstecker verwandeln können.
// Jedes Objekt besteht aus einfachen Formen (parts). Ursprung = Boden-Mitte.
// size = [Breite, Höhe, Tiefe] für Kollision und Trefferbox (gilt für Server und Browser).
// m = Material-Art (siehe public/js/textures.js), e = Leuchtstärke, r = Drehung [x,y,z]

const B = (w, h, d, x, y, z, c, m = 'wood', o = {}) => ({ s: 'box', w, h, d, x, y, z, c, m, ...o });
const C = (rt, rb, h, x, y, z, c, m = 'metal', o = {}) => ({ s: 'cyl', rt, rb, h, x, y, z, c, m, ...o });
const S = (r, x, y, z, c, m = 'plain', o = {}) => ({ s: 'sph', r, x, y, z, c, m, ...o });
const L = (r, x, y, z, c, m = 'leaves', o = {}) => ({ s: 'blob', r, x, y, z, c, m, ...o });
const T = (R, t, x, y, z, c, m = 'rubber', o = {}) => ({ s: 'torus', R, t, x, y, z, c, m, ...o });

const WOOD = 0x9c6b3c, WOOD_D = 0x6e4a28, WOOD_L = 0xc49a63, METAL = 0xa4abb3, DARK = 0x2a2d31, IRON = 0x34383d;
const PI = Math.PI;

function car(color) {
  const GL = 0x1b232b, TR = 0x161616, p = [
    B(1.78, 0.56, 4.1, 0, 0.63, 0, color, 'paint', { rad: 0.14 }),
    B(1.56, 0.52, 2.15, 0, 1.15, 0.2, color, 'paint', { rad: 0.16 }),
    B(1.6, 0.36, 1.98, 0, 1.15, 0.2, GL, 'glass'),
    B(1.82, 0.14, 0.12, 0, 0.5, -2.05, 0x2b2b2b, 'plastic'), B(1.82, 0.14, 0.12, 0, 0.5, 2.05, 0x2b2b2b, 'plastic'),
    B(0.62, 0.16, 0.04, 0, 0.62, -2.06, 0x30343a, 'metal'),
  ];
  for (const s of [-1, 1]) {
    p.push(B(0.32, 0.12, 0.05, 0.6 * s, 0.76, -2.06, 0xfff4d6, 'plastic', { e: 1.2 }), B(0.3, 0.1, 0.05, 0.62 * s, 0.76, 2.06, 0xd0201a, 'plastic', { e: 0.6 }));
    p.push(B(0.1, 0.08, 0.2, 0.86 * s, 1.0, -0.65, color, 'paint'));
    for (const z of [-1.3, 1.3]) {
      p.push(C(0.34, 0.34, 0.24, 0.8 * s, 0.34, z, TR, 'rubber', { r: [0, 0, PI / 2] }), C(0.2, 0.2, 0.25, 0.8 * s, 0.34, z, 0xb9bec4, 'metal', { r: [0, 0, PI / 2] }));
    }
  }
  return p;
}

const corners = (hx, hz) => [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]];

function crate() {
  const p = [B(0.9, 0.9, 0.9, 0, 0.5, 0, 0xb07d4c, 'planks', { rad: 0.01 })];
  for (const [x, z] of corners(0.45, 0.45)) p.push(B(0.1, 1, 0.1, x, 0.5, z, WOOD_D));
  for (const y of [0.05, 0.95]) {
    p.push(B(1, 0.1, 0.1, 0, y, -0.45, WOOD_D), B(1, 0.1, 0.1, 0, y, 0.45, WOOD_D));
    p.push(B(0.1, 0.1, 0.8, -0.45, y, 0, WOOD_D), B(0.1, 0.1, 0.8, 0.45, y, 0, WOOD_D));
  }
  p.push(B(0.08, 1.08, 0.04, 0, 0.5, -0.47, WOOD_D, 'wood', { r: [0, 0, PI / 4] }));
  p.push(B(0.08, 1.08, 0.04, 0, 0.5, 0.47, WOOD_D, 'wood', { r: [0, 0, -PI / 4] }));
  return p;
}

function barrel(color) {
  return [
    C(0.42, 0.42, 1.14, 0, 0.6, 0, color, 'paint'),
    ...[0.05, 0.4, 0.8, 1.15].map(y => C(0.44, 0.44, 0.05, 0, y, 0, color, 'metal')),
    C(0.39, 0.39, 0.02, 0, 1.18, 0, 0x5a5e63, 'metal'),
    C(0.045, 0.045, 0.03, 0.22, 1.19, 0.1, METAL, 'metal'),
  ];
}

function pallet() {
  const p = [];
  for (const z of [-0.42, -0.21, 0, 0.21, 0.42]) p.push(B(1.2, 0.025, 0.15, 0, 0.1375, z, WOOD_L));
  for (const z of [-0.42, 0, 0.42]) p.push(B(1.2, 0.025, 0.14, 0, 0.1125, z, WOOD));
  for (const x of [-0.53, 0, 0.53]) for (const z of [-0.42, 0, 0.42]) p.push(B(0.14, 0.1, 0.14, x, 0.05, z, WOOD_D));
  return p;
}

export const PROPS = {
  crate: { name: 'Kiste', size: [1, 1, 1], parts: crate() },
  crateSmall: { name: 'Kleine Kiste', size: [0.6, 0.6, 0.6], parts: [
    B(0.54, 0.54, 0.54, 0, 0.3, 0, 0xc0905a, 'planks', { rad: 0.01 }),
    B(0.6, 0.07, 0.6, 0, 0.07, 0, WOOD_D), B(0.6, 0.07, 0.6, 0, 0.53, 0, WOOD_D),
    ...corners(0.265, 0.265).map(([x, z]) => B(0.07, 0.6, 0.07, x, 0.3, z, WOOD_D))] },
  cardboard: { name: 'Karton', size: [0.7, 0.5, 0.5], parts: [
    B(0.7, 0.5, 0.5, 0, 0.25, 0, 0xc29a62, 'cardboard', { rad: 0.012 }),
    B(0.12, 0.012, 0.5, 0, 0.5, 0, 0xd9c89a, 'plastic', { rad: 0 }),
    B(0.12, 0.2, 0.012, 0, 0.4, 0.25, 0xd9c89a, 'plastic', { rad: 0 }),
    B(0.2, 0.12, 0.01, 0.18, 0.25, 0.252, 0xf2efe6, 'plain', { rad: 0 })] },
  barrel: { name: 'Fass', size: [0.9, 1.2, 0.9], parts: barrel(0xa8322a) },
  barrelBlue: { name: 'Blaues Fass', size: [0.9, 1.2, 0.9], parts: barrel(0x2a569a) },
  pallet: { name: 'Palette', size: [1.2, 0.15, 1.0], parts: pallet() },
  cone: { name: 'Pylon', size: [0.5, 0.75, 0.5], parts: [
    B(0.5, 0.04, 0.5, 0, 0.02, 0, 0xd8541a, 'plastic', { rad: 0.015 }),
    C(0.03, 0.2, 0.68, 0, 0.38, 0, 0xf07a22, 'plastic'),
    C(0.09, 0.12, 0.12, 0, 0.44, 0, 0xf4f4f4, 'plastic'),
    C(0.058, 0.07, 0.07, 0, 0.62, 0, 0xf4f4f4, 'plastic')] },
  trash: { name: 'Mülltonne', size: [0.7, 1.0, 0.7], parts: [
    C(0.33, 0.29, 0.9, 0, 0.45, 0, 0x3f6b4a, 'plastic'),
    C(0.345, 0.345, 0.04, 0, 0.9, 0, 0x2f5038, 'plastic'),
    C(0.34, 0.34, 0.07, 0, 0.945, 0, 0x2f5038, 'plastic'),
    B(0.2, 0.03, 0.04, 0, 0.99, 0, DARK, 'plastic')] },
  chair: { name: 'Stuhl', size: [0.55, 1.0, 0.55], parts: [
    B(0.5, 0.05, 0.48, 0, 0.465, 0.02, WOOD),
    ...corners(0.21, 0.19).map(([x, z]) => C(0.022, 0.02, 0.44, x, 0.22, z, WOOD_D, 'wood')),
    C(0.022, 0.022, 0.53, -0.21, 0.73, -0.22, WOOD_D, 'wood'), C(0.022, 0.022, 0.53, 0.21, 0.73, -0.22, WOOD_D, 'wood'),
    B(0.46, 0.12, 0.03, 0, 0.92, -0.22, WOOD), B(0.46, 0.06, 0.025, 0, 0.72, -0.22, WOOD)] },
  table: { name: 'Tisch', size: [1.6, 0.78, 0.9], parts: [
    B(1.6, 0.05, 0.9, 0, 0.755, 0, 0xa87a4a, 'wood', { rad: 0.015 }),
    B(1.44, 0.08, 0.03, 0, 0.69, -0.38, WOOD_D), B(1.44, 0.08, 0.03, 0, 0.69, 0.38, WOOD_D),
    B(0.03, 0.08, 0.74, -0.73, 0.69, 0, WOOD_D), B(0.03, 0.08, 0.74, 0.73, 0.69, 0, WOOD_D),
    ...corners(0.74, 0.39).map(([x, z]) => B(0.06, 0.73, 0.06, x, 0.365, z, WOOD_D))] },
  plant: { name: 'Topfpflanze', size: [0.6, 1.1, 0.6], parts: [
    C(0.25, 0.18, 0.4, 0, 0.2, 0, 0xb5562f, 'clay'), C(0.27, 0.27, 0.05, 0, 0.4, 0, 0xa34c28, 'clay'),
    C(0.23, 0.23, 0.02, 0, 0.405, 0, 0x3b2a1c, 'rock'),
    L(0.28, 0, 0.66, 0, 0x3f8f3a, 'leaves', { seed: 1 }), L(0.22, 0.07, 0.9, 0.04, 0x4fa548, 'leaves', { seed: 2 }),
    L(0.17, -0.1, 0.84, -0.06, 0x3a8034, 'leaves', { seed: 3 })] },
  lamp: { name: 'Stehlampe', size: [0.5, 1.7, 0.5], parts: [
    C(0.2, 0.22, 0.04, 0, 0.02, 0, DARK, 'metal'), C(0.018, 0.018, 1.4, 0, 0.74, 0, METAL, 'metal'),
    C(0.14, 0.24, 0.3, 0, 1.53, 0, 0xf3e6c4, 'fabric', { e: 0.9 }), S(0.05, 0, 1.45, 0, 0xfff3c0, 'plain', { e: 8 })] },
  bush: { name: 'Busch', size: [1.3, 1.0, 1.3], parts: [
    L(0.5, 0, 0.46, 0, 0x3b7d32, 'leaves', { seed: 4, sy: 0.9 }), L(0.38, 0.27, 0.5, 0.17, 0x468f3a, 'leaves', { seed: 5 }),
    L(0.36, -0.27, 0.45, -0.14, 0x356f2c, 'leaves', { seed: 6 }), L(0.3, 0.05, 0.7, -0.18, 0x4c9a40, 'leaves', { seed: 7 })] },
  rock: { name: 'Stein', size: [1.0, 0.6, 0.9], parts: [
    L(0.46, 0, 0.27, 0, 0x8a8a85, 'rock', { sy: 0.6, seed: 8, amp: 0.22 }), L(0.23, 0.25, 0.38, 0.1, 0x9a9a94, 'rock', { seed: 9, sy: 0.8 })] },
  bench: { name: 'Parkbank', size: [1.8, 0.85, 0.6], parts: [
    ...[-0.13, 0.02, 0.17].map(z => B(1.8, 0.04, 0.13, 0, 0.45, z, 0x8b5a2b)),
    B(1.8, 0.1, 0.03, 0, 0.62, -0.25, 0x8b5a2b, 'wood', { r: [-0.15, 0, 0] }), B(1.8, 0.1, 0.03, 0, 0.78, -0.27, 0x8b5a2b, 'wood', { r: [-0.15, 0, 0] }),
    B(0.06, 0.43, 0.5, -0.75, 0.215, 0.03, IRON, 'metal'), B(0.06, 0.43, 0.5, 0.75, 0.215, 0.03, IRON, 'metal'),
    B(0.05, 0.42, 0.05, -0.75, 0.64, -0.24, IRON, 'metal'), B(0.05, 0.42, 0.05, 0.75, 0.64, -0.24, IRON, 'metal'),
    B(0.06, 0.04, 0.45, -0.8, 0.64, 0.03, IRON, 'metal'), B(0.06, 0.04, 0.45, 0.8, 0.64, 0.03, IRON, 'metal')] },
  sofa: { name: 'Sofa', size: [2.0, 0.9, 0.9], parts: [
    B(2.0, 0.25, 0.86, 0, 0.2, 0.02, 0x4d5f92, 'fabric', { rad: 0.04 }),
    ...corners(0.92, 0.38).map(([x, z]) => C(0.03, 0.025, 0.08, x, 0.04, z, WOOD_D, 'wood')),
    B(0.8, 0.16, 0.66, -0.41, 0.4, 0.08, 0x5b6fa8, 'fabric', { rad: 0.06 }), B(0.8, 0.16, 0.66, 0.41, 0.4, 0.08, 0x5b6fa8, 'fabric', { rad: 0.06 }),
    B(1.84, 0.5, 0.2, 0, 0.6, -0.33, 0x4d5f92, 'fabric', { rad: 0.07 }),
    B(0.8, 0.34, 0.13, -0.41, 0.62, -0.18, 0x5b6fa8, 'fabric', { rad: 0.06 }), B(0.8, 0.34, 0.13, 0.41, 0.62, -0.18, 0x5b6fa8, 'fabric', { rad: 0.06 }),
    B(0.16, 0.42, 0.86, -0.92, 0.45, 0.02, 0x4d5f92, 'fabric', { rad: 0.07 }), B(0.16, 0.42, 0.86, 0.92, 0.45, 0.02, 0x4d5f92, 'fabric', { rad: 0.07 })] },
  tv: { name: 'Fernseher', size: [1.2, 1.1, 0.5], parts: [
    B(1.0, 0.4, 0.48, 0, 0.2, 0, WOOD_D, 'wood'), B(0.46, 0.3, 0.01, -0.24, 0.2, 0.24, 0x5c3d22, 'wood', { rad: 0 }), B(0.46, 0.3, 0.01, 0.24, 0.2, 0.24, 0x5c3d22, 'wood', { rad: 0 }),
    B(0.3, 0.02, 0.18, 0, 0.41, 0, DARK, 'metal'), B(0.06, 0.06, 0.04, 0, 0.45, 0, DARK, 'metal'),
    B(1.2, 0.66, 0.05, 0, 0.77, 0, 0x151515, 'plastic', { rad: 0.012 }),
    B(1.14, 0.6, 0.004, 0, 0.77, 0.026, 0x1d3a5c, 'glass', { rad: 0, e: 0.25 })] },
  fridge: { name: 'Kühlschrank', size: [0.8, 1.9, 0.75], parts: [
    B(0.8, 1.9, 0.66, 0, 0.95, -0.03, 0xe8ecef, 'plastic', { rad: 0.03 }),
    B(0.78, 1.15, 0.04, 0, 1.31, 0.32, 0xf1f4f6, 'plastic', { rad: 0.015 }), B(0.78, 0.66, 0.04, 0, 0.36, 0.32, 0xf1f4f6, 'plastic', { rad: 0.015 }),
    B(0.03, 0.4, 0.03, 0.32, 1.15, 0.355, METAL, 'metal'), B(0.03, 0.25, 0.03, 0.32, 0.55, 0.355, METAL, 'metal')] },
  cabinet: { name: 'Schrank', size: [1.2, 2.0, 0.6], parts: [
    B(1.2, 1.9, 0.56, 0, 1.0, -0.02, 0x7d5636, 'wood'), B(1.16, 0.08, 0.56, 0, 0.04, -0.02, 0x5c3d22, 'wood'),
    B(1.2, 0.05, 0.6, 0, 1.975, 0, 0x6e4a2b, 'wood'),
    B(0.57, 1.8, 0.03, -0.295, 1.0, 0.27, 0x8a6040, 'wood'), B(0.57, 1.8, 0.03, 0.295, 1.0, 0.27, 0x8a6040, 'wood'),
    B(0.025, 0.22, 0.025, -0.05, 1.0, 0.29, METAL, 'metal'), B(0.025, 0.22, 0.025, 0.05, 1.0, 0.29, METAL, 'metal')] },
  tires: { name: 'Reifenstapel', size: [0.8, 0.9, 0.8], parts:
    [0, 1, 2, 3].flatMap(i => [T(0.28, 0.11, 0, 0.11 + i * 0.225, 0, 0x1c1c1c, 'rubber', { r: [PI / 2, 0, 0] }),
      C(0.18, 0.18, 0.12, 0, 0.11 + i * 0.225, 0, 0x8d949b, 'metal')]) },
  hydrant: { name: 'Hydrant', size: [0.4, 0.8, 0.4], parts: [
    C(0.15, 0.17, 0.06, 0, 0.03, 0, 0xa8211a, 'paint'), C(0.11, 0.12, 0.55, 0, 0.33, 0, 0xc4261d, 'paint'),
    S(0.12, 0, 0.6, 0, 0xc4261d, 'paint', { sy: 0.8 }), C(0.03, 0.04, 0.06, 0, 0.72, 0, 0x9a1d16, 'metal'),
    C(0.05, 0.05, 0.12, -0.13, 0.45, 0, 0xc4261d, 'paint', { r: [0, 0, PI / 2] }), C(0.05, 0.05, 0.12, 0.13, 0.45, 0, 0xc4261d, 'paint', { r: [0, 0, PI / 2] }),
    C(0.06, 0.06, 0.1, 0, 0.4, 0.13, 0xc4261d, 'paint', { r: [PI / 2, 0, 0] })] },
  bed: { name: 'Bett', size: [1.6, 0.6, 2.1], parts: [
    B(1.6, 0.25, 2.06, 0, 0.18, 0.02, WOOD_D, 'wood'),
    ...corners(0.72, 0.96).map(([x, z]) => C(0.04, 0.04, 0.06, x, 0.03, z, WOOD_D, 'wood')),
    B(1.5, 0.2, 1.96, 0, 0.4, 0.04, 0xf2f2f2, 'fabric', { rad: 0.05 }),
    B(1.54, 0.06, 1.3, 0, 0.52, 0.38, 0x4a6fa5, 'fabric', { rad: 0.03 }),
    B(1.6, 0.6, 0.08, 0, 0.3, -1.01, WOOD, 'wood'),
    B(0.6, 0.12, 0.34, -0.36, 0.56, -0.74, 0xdbe6f5, 'fabric', { rad: 0.05 }), B(0.6, 0.12, 0.34, 0.36, 0.56, -0.74, 0xdbe6f5, 'fabric', { rad: 0.05 })] },
  lamppost: { name: 'Laterne', size: [0.35, 3.4, 0.35], parts: [
    C(0.14, 0.17, 0.3, 0, 0.15, 0, IRON, 'metal'), C(0.06, 0.08, 2.75, 0, 1.67, 0, IRON, 'metal'),
    C(0.1, 0.08, 0.06, 0, 3.0, 0, IRON, 'metal'), C(0.13, 0.1, 0.28, 0, 3.17, 0, 0xfff1b0, 'glass', { e: 7 }),
    C(0.02, 0.19, 0.1, 0, 3.35, 0, IRON, 'metal')] },
  car: { name: 'Auto', noTransform: true, size: [1.85, 1.45, 4.2], parts: car(0xa3241c) },
  carBlue: { name: 'Auto', noTransform: true, size: [1.85, 1.45, 4.2], parts: car(0x24508f) },
  carWhite: { name: 'Auto', noTransform: true, size: [1.85, 1.45, 4.2], parts: car(0xd9dbdc) },
  carGrey: { name: 'Auto', noTransform: true, size: [1.85, 1.45, 4.2], parts: car(0x4a4f55) },
  tree: { name: 'Baum', noTransform: true, size: [0.6, 5, 0.6], parts: [
    C(0.16, 0.28, 3.0, 0, 1.5, 0, 0x6b4a2b, 'bark'),
    C(0.05, 0.09, 1.2, 0.35, 2.6, 0, 0x6b4a2b, 'bark', { r: [0, 0, -0.7] }), C(0.05, 0.08, 1.0, -0.3, 2.8, 0.15, 0x6b4a2b, 'bark', { r: [0.3, 0, 0.8] }),
    L(1.45, 0, 3.6, 0, 0x2f6e2a, 'leaves', { seed: 11, sy: 0.85, amp: 0.25 }), L(1.05, 0.7, 4.0, 0.4, 0x3b8233, 'leaves', { seed: 12 }),
    L(1.0, -0.7, 3.9, -0.3, 0x356f2c, 'leaves', { seed: 13 }), L(0.85, 0.1, 4.6, -0.1, 0x418a35, 'leaves', { seed: 14 })] },
};

export const PROP_KEYS = Object.keys(PROPS);

// Achsen-ausgerichtete Box eines Objekts (rot = Vierteldrehungen)
export function propAABB(type, x, y, z, rot = 0) {
  const [w, h, d] = PROPS[type].size;
  const swap = (rot & 1) === 1;
  const hw = (swap ? d : w) / 2, hd = (swap ? w : d) / 2;
  return { min: [x - hw, y, z - hd], max: [x + hw, y + h, z + hd] };
}

// Box für frei gedrehtes Objekt (Spieler-Verwandlung)
export function propAABBYaw(type, x, y, z, yaw) {
  const [w, h, d] = PROPS[type].size;
  const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
  const hw = (c * w + s * d) / 2, hd = (s * w + c * d) / 2;
  return { min: [x - hw, y, z - hd], max: [x + hw, y + h, z + hd] };
}
