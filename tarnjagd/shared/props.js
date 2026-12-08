// Objekte in der Welt, in die sich Verstecker verwandeln können.
// Jedes Objekt besteht aus einfachen Formen (parts). Ursprung = Boden-Mitte.
// size = [Breite, Höhe, Tiefe] für Kollision und Trefferbox.

const B = (w, h, d, x, y, z, c) => ({ s: 'box', w, h, d, x, y, z, c });
const C = (rt, rb, h, x, y, z, c) => ({ s: 'cyl', rt, rb, h, x, y, z, c });
const S = (r, x, y, z, c, sy = 1) => ({ s: 'sph', r, x, y, z, c, sy });
const K = (r, h, x, y, z, c) => ({ s: 'cone', r, h, x, y, z, c });

const WOOD = 0x9c6b3c, WOOD_D = 0x6e4a28, METAL = 0x8c939b, DARK = 0x33363a;
const legs4 = (w, d, h, t, c) => [
  B(t, h, t, -w / 2 + t, h / 2, -d / 2 + t, c), B(t, h, t, w / 2 - t, h / 2, -d / 2 + t, c),
  B(t, h, t, -w / 2 + t, h / 2, d / 2 - t, c), B(t, h, t, w / 2 - t, h / 2, d / 2 - t, c),
];

export const PROPS = {
  crate: { name: 'Kiste', size: [1, 1, 1], parts: [
    B(1, 1, 1, 0, 0.5, 0, WOOD), B(1.02, 0.1, 1.02, 0, 0.12, 0, WOOD_D), B(1.02, 0.1, 1.02, 0, 0.88, 0, WOOD_D),
    B(0.1, 1.02, 1.02, -0.45, 0.5, 0, WOOD_D), B(0.1, 1.02, 1.02, 0.45, 0.5, 0, WOOD_D)] },
  crateSmall: { name: 'Kleine Kiste', size: [0.6, 0.6, 0.6], parts: [
    B(0.6, 0.6, 0.6, 0, 0.3, 0, 0xb5854f), B(0.62, 0.08, 0.62, 0, 0.3, 0, WOOD_D)] },
  cardboard: { name: 'Karton', size: [0.7, 0.5, 0.5], parts: [
    B(0.7, 0.5, 0.5, 0, 0.25, 0, 0xc9a26b), B(0.72, 0.02, 0.12, 0, 0.5, 0, 0xe0d2a8)] },
  barrel: { name: 'Fass', size: [0.9, 1.2, 0.9], parts: [
    C(0.45, 0.45, 1.2, 0, 0.6, 0, 0xb83a2e), C(0.47, 0.47, 0.07, 0, 0.25, 0, DARK), C(0.47, 0.47, 0.07, 0, 0.95, 0, DARK)] },
  barrelBlue: { name: 'Blaues Fass', size: [0.9, 1.2, 0.9], parts: [
    C(0.45, 0.45, 1.2, 0, 0.6, 0, 0x2f5fa8), C(0.47, 0.47, 0.07, 0, 0.25, 0, DARK), C(0.47, 0.47, 0.07, 0, 0.95, 0, DARK)] },
  pallet: { name: 'Palette', size: [1.2, 0.15, 1.0], parts: [
    B(1.2, 0.04, 1.0, 0, 0.13, 0, 0xc49a63), B(1.2, 0.1, 0.12, 0, 0.05, -0.42, WOOD), B(1.2, 0.1, 0.12, 0, 0.05, 0, WOOD), B(1.2, 0.1, 0.12, 0, 0.05, 0.42, WOOD)] },
  cone: { name: 'Pylon', size: [0.5, 0.75, 0.5], parts: [
    B(0.5, 0.05, 0.5, 0, 0.025, 0, 0xe8611a), K(0.22, 0.7, 0, 0.4, 0, 0xf07a22), C(0.13, 0.16, 0.1, 0, 0.42, 0, 0xffffff)] },
  trash: { name: 'Mülltonne', size: [0.7, 1.0, 0.7], parts: [
    C(0.33, 0.3, 0.92, 0, 0.46, 0, 0x4a6b4f), C(0.36, 0.36, 0.08, 0, 0.96, 0, 0x2f4733)] },
  chair: { name: 'Stuhl', size: [0.55, 1.0, 0.55], parts: [
    B(0.55, 0.07, 0.55, 0, 0.47, 0, WOOD), B(0.55, 0.5, 0.07, 0, 0.75, -0.24, WOOD), ...legs4(0.55, 0.55, 0.45, 0.05, WOOD_D)] },
  table: { name: 'Tisch', size: [1.6, 0.78, 0.9], parts: [
    B(1.6, 0.06, 0.9, 0, 0.75, 0, 0xa87a4a), ...legs4(1.6, 0.9, 0.72, 0.07, WOOD_D)] },
  plant: { name: 'Topfpflanze', size: [0.6, 1.1, 0.6], parts: [
    C(0.25, 0.18, 0.4, 0, 0.2, 0, 0xb5562f), S(0.33, 0, 0.72, 0, 0x3f8f3a), S(0.24, 0.05, 0.98, 0.03, 0x4fa548)] },
  lamp: { name: 'Stehlampe', size: [0.5, 1.7, 0.5], parts: [
    C(0.22, 0.22, 0.05, 0, 0.025, 0, DARK), C(0.03, 0.03, 1.5, 0, 0.8, 0, METAL), C(0.15, 0.25, 0.3, 0, 1.55, 0, 0xf3e6c4)] },
  bush: { name: 'Busch', size: [1.3, 1.0, 1.3], parts: [
    S(0.55, 0, 0.5, 0, 0x3b7d32, 0.9), S(0.4, 0.3, 0.55, 0.2, 0x468f3a), S(0.38, -0.3, 0.5, -0.15, 0x356f2c)] },
  rock: { name: 'Stein', size: [1.0, 0.6, 0.9], parts: [
    S(0.5, 0, 0.3, 0, 0x8a8a85, 0.6), S(0.25, 0.25, 0.42, 0.1, 0x9a9a94)] },
  bench: { name: 'Parkbank', size: [1.8, 0.85, 0.6], parts: [
    B(1.8, 0.06, 0.5, 0, 0.45, 0.04, 0x8b5a2b), B(1.8, 0.35, 0.05, 0, 0.67, -0.25, 0x8b5a2b),
    B(0.08, 0.45, 0.5, -0.8, 0.225, 0.04, DARK), B(0.08, 0.45, 0.5, 0.8, 0.225, 0.04, DARK)] },
  sofa: { name: 'Sofa', size: [2.0, 0.9, 0.9], parts: [
    B(2.0, 0.45, 0.9, 0, 0.225, 0, 0x5b6fa8), B(2.0, 0.45, 0.2, 0, 0.675, -0.35, 0x4d5f92),
    B(0.2, 0.25, 0.9, -0.9, 0.575, 0, 0x4d5f92), B(0.2, 0.25, 0.9, 0.9, 0.575, 0, 0x4d5f92)] },
  tv: { name: 'Fernseher', size: [1.2, 1.1, 0.5], parts: [
    B(1.0, 0.45, 0.5, 0, 0.225, 0, WOOD_D), B(1.2, 0.65, 0.06, 0, 0.78, 0, 0x111111), B(1.1, 0.56, 0.01, 0, 0.78, 0.035, 0x1d3a5c)] },
  fridge: { name: 'Kühlschrank', size: [0.8, 1.9, 0.75], parts: [
    B(0.8, 1.9, 0.75, 0, 0.95, 0, 0xe8ecef), B(0.05, 0.5, 0.05, 0.3, 1.3, 0.4, METAL), B(0.82, 0.02, 0.77, 0, 1.25, 0, 0xc2c8cc)] },
  cabinet: { name: 'Schrank', size: [1.2, 2.0, 0.6], parts: [
    B(1.2, 2.0, 0.6, 0, 1.0, 0, 0x7d5636), B(0.02, 1.9, 0.02, 0, 1.0, 0.31, 0x4a321e),
    B(0.04, 0.2, 0.04, -0.08, 1.0, 0.32, METAL), B(0.04, 0.2, 0.04, 0.08, 1.0, 0.32, METAL)] },
  tires: { name: 'Reifenstapel', size: [0.8, 0.9, 0.8], parts: [
    C(0.4, 0.4, 0.28, 0, 0.14, 0, 0x1e1e1e), C(0.4, 0.4, 0.28, 0, 0.44, 0, 0x262626), C(0.4, 0.4, 0.28, 0, 0.74, 0, 0x1e1e1e),
    C(0.18, 0.18, 0.86, 0, 0.44, 0, 0x555555)] },
  hydrant: { name: 'Hydrant', size: [0.4, 0.8, 0.4], parts: [
    C(0.14, 0.16, 0.65, 0, 0.33, 0, 0xc4261d), S(0.14, 0, 0.68, 0, 0xc4261d), C(0.06, 0.06, 0.4, 0, 0.45, 0, 0xc4261d)] },
  bed: { name: 'Bett', size: [1.6, 0.6, 2.1], parts: [
    B(1.6, 0.35, 2.1, 0, 0.175, 0, WOOD_D), B(1.5, 0.18, 2.0, 0, 0.44, 0.03, 0xf2f2f2),
    B(1.6, 0.6, 0.08, 0, 0.3, -1.03, WOOD), B(0.6, 0.12, 0.35, -0.35, 0.58, -0.75, 0xdbe6f5), B(0.6, 0.12, 0.35, 0.35, 0.58, -0.75, 0xdbe6f5)] },
  lamppost: { name: 'Laterne', size: [0.35, 3.4, 0.35], parts: [
    C(0.08, 0.12, 3.2, 0, 1.6, 0, 0x2b2f33), B(0.35, 0.3, 0.35, 0, 3.25, 0, 0xfff3b0)] },
  tree: { name: 'Baum', noTransform: true, size: [0.6, 5, 0.6], parts: [
    C(0.22, 0.3, 2.6, 0, 1.3, 0, 0x6b4a2b), S(1.6, 0, 3.4, 0, 0x2f6e2a, 1.1), S(1.1, 0.6, 4.3, 0.3, 0x3b8233)] },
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
