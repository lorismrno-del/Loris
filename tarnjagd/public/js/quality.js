// Grafik-Stufen. "Hoch" ist für Gaming-PCs (z. B. GTX 1080), "Niedrig" für Handys.
import { isTouch } from './input.js';
import { store, session } from './storage.js';

const PRESETS = {
  hoch:    { label: 'Hoch',    pr: 1.5,  shadow: 4096, post: true,  grass: 16000, tex: 512, nrm: true,  seg: 2, radial: 24, aniso: 8 },
  mittel:  { label: 'Mittel',  pr: 1.25, shadow: 2048, post: false, grass: 8000,  tex: 512, nrm: true,  seg: 2, radial: 18, aniso: 4 },
  niedrig: { label: 'Niedrig', pr: 1,    shadow: 0,    post: false, grass: 2500,  tex: 256, nrm: false, seg: 1, radial: 12, aniso: 1 },
};

// Ohne Speicher (eingebettet) merkt sich die Seite die Stufe über den Link-Anker (#hoch, #mittel, #niedrig)
const fromHash = location.hash.slice(1);
const saved = PRESETS[fromHash] ? fromHash : store.get('tj-quality');
export const QUALITY = PRESETS[saved] ? saved : (isTouch ? 'niedrig' : 'hoch');
export const Q = PRESETS[QUALITY];
export const QUALITY_LIST = Object.entries(PRESETS).map(([id, p]) => ({ id, label: p.label }));

// mode: 'online' | 'offline' | '' – danach automatisch wieder beitreten
export function setQuality(id, mode = '') {
  if (!PRESETS[id] || id === QUALITY) return;
  store.set('tj-quality', id);
  if (mode) session.set('tj-autojoin', mode);
  if (!store.persistent) location.hash = id;
  location.reload();
}
