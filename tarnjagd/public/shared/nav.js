// Wegsuche für COM-Spieler: Raster über die Map + A*-Suche, danach Abkürzen über freie Sicht.
// Läuft auf dem Server und im Browser. Das Raster wird pro Welt einmal gebaut.

const CELL = 0.4;
const grids = new WeakMap();

function buildGrid(world, r = 0.28) {
  const H = world.half, n = Math.ceil((2 * H) / CELL);
  const blocked = new Uint8Array(n * n);
  for (const b of world.boxes) {
    // nur was im Weg steht: höher als eine Stufe und nicht über Kopfhöhe
    if (b.max[1] <= 0.5 || b.min[1] >= 1.75) continue;
    const x0 = Math.max(0, Math.floor((b.min[0] - r + H) / CELL + 1e-6)), x1 = Math.min(n - 1, Math.floor((b.max[0] + r + H) / CELL - 1e-6));
    const z0 = Math.max(0, Math.floor((b.min[2] - r + H) / CELL + 1e-6)), z1 = Math.min(n - 1, Math.floor((b.max[2] + r + H) / CELL - 1e-6));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) blocked[z * n + x] = 1;
  }
  // Rand
  const edge = Math.ceil((r + 0.1) / CELL);
  for (let i = 0; i < n; i++) for (let k = 0; k < edge; k++) {
    blocked[k * n + i] = blocked[(n - 1 - k) * n + i] = blocked[i * n + k] = blocked[i * n + n - 1 - k] = 1;
  }
  return { n, H, blocked };
}

export function navGrid(world) {
  let g = grids.get(world);
  if (!g) { g = buildGrid(world); grids.set(world, g); }
  return g;
}

const toCell = (g, v) => Math.max(0, Math.min(g.n - 1, Math.floor((v + g.H) / CELL)));
const toWorld = (g, c) => c * CELL - g.H + CELL / 2;

// nächste freie Zelle (falls Start/Ziel in einem Hindernis liegt)
function nearestFree(g, cx, cz) {
  if (!g.blocked[cz * g.n + cx]) return [cx, cz];
  for (let rad = 1; rad < 12; rad++) {
    for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue;
      const x = cx + dx, z = cz + dz;
      if (x >= 0 && z >= 0 && x < g.n && z < g.n && !g.blocked[z * g.n + x]) return [x, z];
    }
  }
  return null;
}

// freie Linie im Raster?
function lineFree(g, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) * 2);
  for (let i = 1; i < steps; i++) {
    const x = Math.round(ax + (dx * i) / steps), z = Math.round(az + (dz * i) / steps);
    if (g.blocked[z * g.n + x]) return false;
  }
  return true;
}

// Kleiner Binär-Heap für A*
class Heap {
  constructor() { this.k = []; this.v = []; }
  push(key, val) {
    const k = this.k, v = this.v;
    let i = k.length; k.push(key); v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p]; v[i] = v[p]; i = p;
    }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v, top = v[0];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= k.length) break;
        if (c + 1 < k.length && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c]; v[i] = v[c]; i = c;
      }
      k[i] = lk; v[i] = lv;
    }
    return top;
  }
  get size() { return this.k.length; }
}

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

// Weg von a nach b (Weltkoordinaten [x,y,z]); Rückgabe: Liste von Wegpunkten (ohne Start) oder null
export function findPath(world, a, b, maxNodes = 25000) {
  const g = navGrid(world), n = g.n;
  const s = nearestFree(g, toCell(g, a[0]), toCell(g, a[2]));
  const t = nearestFree(g, toCell(g, b[0]), toCell(g, b[2]));
  if (!s || !t) return null;
  if (lineFree(g, s[0], s[1], t[0], t[1])) return [[b[0], 0, b[2]]];
  const start = s[1] * n + s[0], goal = t[1] * n + t[0];
  const gs = new Float32Array(n * n).fill(Infinity);
  const from = new Int32Array(n * n).fill(-1);
  const closed = new Uint8Array(n * n);
  const h = i => { const dx = Math.abs((i % n) - t[0]), dz = Math.abs(((i / n) | 0) - t[1]); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  const heap = new Heap();
  gs[start] = 0; heap.push(h(start), start);
  let found = false, count = 0;
  while (heap.size) {
    const cur = heap.pop();
    if (closed[cur]) continue;
    if (cur === goal) { found = true; break; }
    closed[cur] = 1;
    if (++count > maxNodes) break;
    const cx = cur % n, cz = (cur / n) | 0;
    for (const [dx, dz, cost] of DIRS) {
      const x = cx + dx, z = cz + dz;
      if (x < 0 || z < 0 || x >= n || z >= n) continue;
      const ni = z * n + x;
      if (g.blocked[ni] || closed[ni]) continue;
      if (dx && dz && (g.blocked[cz * n + x] || g.blocked[z * n + cx])) continue; // keine Ecken schneiden
      const ng = gs[cur] + cost;
      if (ng < gs[ni]) { gs[ni] = ng; from[ni] = cur; heap.push(ng + h(ni), ni); }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let i = goal; i !== -1; i = from[i]) cells.push(i);
  cells.reverse();
  // Abkürzen: nur Punkte behalten, zwischen denen keine freie Linie besteht
  const pts = [];
  let anchor = 0;
  for (let i = 2; i < cells.length; i++) {
    const A = cells[anchor], B = cells[i];
    if (!lineFree(g, A % n, (A / n) | 0, B % n, (B / n) | 0)) { pts.push(cells[i - 1]); anchor = i - 1; }
  }
  const out = pts.map(c => [toWorld(g, c % n), 0, toWorld(g, (c / n) | 0)]);
  out.push([b[0], 0, b[2]]);
  return out;
}

// Ist dieser Punkt begehbar (für zufällige Ziele)?
export function walkable(world, x, z) {
  const g = navGrid(world);
  return !g.blocked[toCell(g, z) * g.n + toCell(g, x)];
}
