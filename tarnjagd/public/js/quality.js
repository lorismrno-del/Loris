// Grafik-Stufen. "Auto" erkennt die Grafikkarte und wählt passend;
// zusätzlich senkt das Spiel die Auflösung automatisch, wenn die FPS fallen.
import { isTouch } from './input.js';
import { store, session } from './storage.js';

// shadowBox: halbe Seitenlänge des Schattenbereichs um die Kamera (m), target: Ziel-FPS
const PRESETS = {
  ultra:   { label: 'Ultra',   pr: 1.5,  shadow: 4096, shadowBox: 42, post: true,  grass: 16000, tex: 512, nrm: true,  seg: 2, radial: 24, aniso: 8, leaf: 26, target: 58 },
  hoch:    { label: 'Hoch',    pr: 1.25, shadow: 2048, shadowBox: 34, post: false, grass: 10000, tex: 512, nrm: true,  seg: 2, radial: 18, aniso: 4, leaf: 20, target: 55 },
  mittel:  { label: 'Mittel',  pr: 1,    shadow: 1024, shadowBox: 24, post: false, grass: 5000,  tex: 512, nrm: true,  seg: 1, radial: 14, aniso: 2, leaf: 14, target: 45 },
  niedrig: { label: 'Niedrig', pr: 1,    shadow: 0,    shadowBox: 0,  post: false, grass: 1800,  tex: 256, nrm: false, seg: 1, radial: 10, aniso: 1, leaf: 8, target: 30 },
};

// Grafikkarte erkennen (z. B. "NVIDIA GeForce GTX 1080", "Intel(R) UHD Graphics 620", "Apple GPU", "Adreno (TM) 650")
export function gpuName() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return String(name || '');
  } catch { return ''; }
}

function autoTier() {
  const g = gpuName();
  if (/swiftshader|llvmpipe|software/i.test(g)) return 'niedrig';
  if (isTouch) {
    // starke Handys/Tablets: iPhone/iPad, neuere Snapdragon (Adreno 640+), Mali-G7x/G7xx, Samsung Xclipse
    if (/Apple GPU|Adreno \(TM\) (6[4-9]\d|7\d\d|8\d\d)|Mali-G(7[1-9]|[6-9]\d\d)|Immortalis|Xclipse/i.test(g)) return 'mittel';
    return 'niedrig';
  }
  // starke Grafikkarten (wie GTX 1080) → Ultra
  if (/RTX|GTX (9[7-9]0|10[6-8]0|16\d\d)|Radeon (RX|Pro) ?(5[5-9]\d\d|6\d\d\d|7\d\d\d|9\d\d\d|Vega)|Apple M\d (Pro|Max|Ultra)|Arc\(TM\) A[57]/i.test(g)) return 'ultra';
  // Laptop-Grafik in Prozessoren: neuere schaffen "Hoch", ältere Intel HD/UHD "Mittel"
  if (/Intel.*(UHD|HD) Graphics|Mali|Adreno|PowerVR|Intel\(R\) Graphics$/i.test(g)) return 'mittel';
  if (/Iris|Apple M\d|Radeon\(TM\) Graphics|Radeon Graphics|Radeon Vega|MX ?\d\d\d|Arc/i.test(g)) return 'hoch';
  return 'hoch';
}

const KEY = 'tj-q2';
const fromHash = location.hash.slice(1);
const saved = (PRESETS[fromHash] || fromHash === 'auto') ? fromHash : store.get(KEY);
export const QUALITY = (PRESETS[saved] || saved === 'auto') ? saved : 'auto';
export const TIER = QUALITY === 'auto' ? autoTier() : QUALITY;
export const Q = PRESETS[TIER];
export const QUALITY_LIST = [
  { id: 'auto', label: `Auto (${PRESETS[QUALITY === 'auto' ? TIER : autoTier()].label})` },
  ...Object.entries(PRESETS).map(([id, p]) => ({ id, label: p.label })),
];

// mode: 'online' | 'offline' | '' – danach automatisch wieder beitreten
export function setQuality(id, mode = '') {
  if ((!PRESETS[id] && id !== 'auto') || id === QUALITY) return;
  store.set(KEY, id);
  if (mode) session.set('tj-autojoin', mode);
  if (!store.persistent) location.hash = id;
  location.reload();
}
