// Grafik-Stufen. "Hoch" ist für Gaming-PCs (z. B. GTX 1080), "Niedrig" für Handys.
import { isTouch } from './input.js';

const PRESETS = {
  hoch:    { label: 'Hoch',    pr: 1.5,  shadow: 4096, post: true,  grass: 16000, tex: 512, nrm: true,  seg: 2, radial: 24, aniso: 8 },
  mittel:  { label: 'Mittel',  pr: 1.25, shadow: 2048, post: false, grass: 8000,  tex: 512, nrm: true,  seg: 2, radial: 18, aniso: 4 },
  niedrig: { label: 'Niedrig', pr: 1,    shadow: 0,    post: false, grass: 2500,  tex: 256, nrm: false, seg: 1, radial: 12, aniso: 1 },
};

const saved = localStorage.getItem('tj-quality');
export const QUALITY = PRESETS[saved] ? saved : (isTouch ? 'niedrig' : 'hoch');
export const Q = PRESETS[QUALITY];
export const QUALITY_LIST = Object.entries(PRESETS).map(([id, p]) => ({ id, label: p.label }));

export function setQuality(id) {
  if (!PRESETS[id] || id === QUALITY) return;
  localStorage.setItem('tj-quality', id);
  sessionStorage.setItem('tj-autojoin', '1');
  location.reload();
}
