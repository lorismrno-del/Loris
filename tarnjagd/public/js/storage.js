// Sicherer Speicher: im eingebetteten Modus (z. B. Handy-Link) kann localStorage fehlen.
const mem = {};
function probe(kind) {
  try { const s = window[kind]; s.setItem('__tj', '1'); s.removeItem('__tj'); return s; } catch { return null; }
}
function wrap(s, prefix) {
  return {
    get(k) { try { if (s) return s.getItem(k); } catch { /* ignorieren */ } return mem[prefix + k] ?? null; },
    set(k, v) { try { if (s) { s.setItem(k, String(v)); return; } } catch { /* ignorieren */ } mem[prefix + k] = String(v); },
    remove(k) { try { s?.removeItem(k); } catch { /* ignorieren */ } delete mem[prefix + k]; },
    persistent: !!s,
  };
}
export const store = wrap(probe('localStorage'), 'l:');
export const session = wrap(probe('sessionStorage'), 's:');
