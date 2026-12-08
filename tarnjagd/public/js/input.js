// Steuerung für Tastatur/Maus und Touch (Handy).
export const isTouch = (('ontouchstart' in window) || navigator.maxTouchPoints > 0) && matchMedia('(pointer: coarse)').matches;

export const input = {
  move: { x: 0, z: 0 }, lookX: 0, lookY: 0,
  fire: false, jumpHeld: false, jump: false, act: false, actHeld: false, lock: false, item: -1, score: false, up: false, down: false,
  sprint: false, wheel: 0, useSel: false, view: false, menu: false,
  enabled: false,
};

const keys = new Set();
const MOUSE_SENS = 0.0022, TOUCH_SENS = 0.0065;

export function consumeInput() {
  input.lookX = 0; input.lookY = 0;
  input.jump = false; input.act = false; input.lock = false; input.item = -1;
  input.wheel = 0; input.useSel = false; input.view = false; input.menu = false;
}

function updateMoveFromKeys() {
  if (isTouch) return;
  let x = 0, z = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) z += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) z -= 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  const l = Math.hypot(x, z) || 1;
  input.move.x = x / l; input.move.z = z / l;
  input.up = keys.has('Space');
  input.down = keys.has('KeyC') || keys.has('ControlLeft');
  input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  input.actHeld = keys.has('KeyE');
}

export function initInput(canvas, onItemSlot) {
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'Tab') { e.preventDefault(); input.score = true; return; }
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') { input.jump = true; e.preventDefault(); }
    if (e.code === 'KeyE') input.act = true;
    if (e.code === 'KeyF') input.lock = true;
    if (e.code === 'KeyQ') input.useSel = true;
    if (e.code === 'KeyV') input.view = true;
    if (e.code === 'Digit1') input.item = 0;
    if (e.code === 'Digit2') input.item = 1;
    if (e.code === 'Digit3') input.item = 2;
    updateMoveFromKeys();
  });
  addEventListener('keyup', e => {
    if (e.code === 'Tab') input.score = false;
    keys.delete(e.code);
    updateMoveFromKeys();
  });
  addEventListener('blur', () => { keys.clear(); input.fire = false; input.score = false; updateMoveFromKeys(); });

  canvas.addEventListener('mousedown', e => {
    if (document.pointerLockElement !== canvas) return;
    if (e.button === 0) input.fire = true;
    if (e.button === 1 || e.button === 2) { e.preventDefault(); input.useSel = true; } // Mausrad-Klick oder rechte Taste: Item einsetzen
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('wheel', e => {
    if (!input.enabled || document.pointerLockElement !== canvas) return;
    input.wheel += Math.sign(e.deltaY);
  }, { passive: true });
  addEventListener('mouseup', e => { if (e.button === 0) input.fire = false; });
  addEventListener('mousemove', e => {
    if (document.pointerLockElement !== canvas) return;
    input.lookX += e.movementX * MOUSE_SENS;
    input.lookY += e.movementY * MOUSE_SENS;
  });

  if (isTouch) initTouch(onItemSlot);
}

function initTouch() {
  document.body.classList.add('touch');
  const base = document.getElementById('joyBase'), knob = document.getElementById('joyKnob');
  let joyId = null, joyOrigin = null;
  const looks = new Map(); // touchId -> {x,y}
  const R = 55;

  const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };

  addEventListener('touchstart', e => {
    if (!input.enabled) return;
    for (const t of e.changedTouches) {
      const onBtn = t.target.closest && t.target.closest('.tbtn, .slot, button, input, .screen');
      if (onBtn) continue;
      if (t.clientX < innerWidth * 0.42 && joyId === null) {
        joyId = t.identifier; joyOrigin = { x: t.clientX, y: t.clientY };
        base.style.left = (t.clientX - 65) + 'px'; base.style.top = (t.clientY - 65) + 'px'; base.style.bottom = 'auto';
        base.style.opacity = 1; setKnob(0, 0);
      } else {
        looks.set(t.identifier, { x: t.clientX, y: t.clientY });
      }
    }
  }, { passive: true });

  addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        let dx = t.clientX - joyOrigin.x, dy = t.clientY - joyOrigin.y;
        const l = Math.hypot(dx, dy);
        if (l > R) { dx = dx / l * R; dy = dy / l * R; }
        setKnob(dx, dy);
        input.move.x = dx / R; input.move.z = -dy / R;
        input.sprint = l > R * 0.95; // Joystick ganz nach außen = rennen
      } else if (looks.has(t.identifier)) {
        const prev = looks.get(t.identifier);
        input.lookX += (t.clientX - prev.x) * TOUCH_SENS;
        input.lookY += (t.clientY - prev.y) * TOUCH_SENS;
        prev.x = t.clientX; prev.y = t.clientY;
      }
    }
    if (input.enabled) e.preventDefault();
  }, { passive: false });

  const end = e => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        joyId = null; input.move.x = 0; input.move.z = 0; input.sprint = false; setKnob(0, 0);
        base.style.opacity = 0.6; base.style.left = '40px'; base.style.top = 'auto'; base.style.bottom = '40px';
      }
      looks.delete(t.identifier);
    }
  };
  addEventListener('touchend', end);
  addEventListener('touchcancel', end);

  // Knöpfe: Schießen-Knopf dreht beim Ziehen auch die Kamera
  const fire = document.getElementById('btnFire');
  fire.addEventListener('touchstart', e => {
    e.preventDefault(); input.fire = true;
    for (const t of e.changedTouches) looks.set(t.identifier, { x: t.clientX, y: t.clientY });
  }, { passive: false });
  const fireEnd = e => { e.preventDefault(); input.fire = false; for (const t of e.changedTouches) looks.delete(t.identifier); };
  fire.addEventListener('touchend', fireEnd); fire.addEventListener('touchcancel', fireEnd);

  const tap = (id, fn) => document.getElementById(id).addEventListener('touchstart', e => { e.preventDefault(); fn(); }, { passive: false });
  const jumpBtn = document.getElementById('btnJump');
  jumpBtn.addEventListener('touchstart', e => { e.preventDefault(); input.jump = true; input.up = true; }, { passive: false });
  jumpBtn.addEventListener('touchend', e => { e.preventDefault(); input.up = false; });
  const act = document.getElementById('btnAct');
  act.addEventListener('touchstart', e => { e.preventDefault(); input.act = true; input.actHeld = true; }, { passive: false });
  const actEnd = e => { e.preventDefault(); input.actHeld = false; };
  act.addEventListener('touchend', actEnd); act.addEventListener('touchcancel', actEnd);
  tap('btnView', () => { input.view = true; });
  tap('btnLock', () => { input.lock = true; });
  tap('btnScore', () => { input.menu = true; });
  tap('btnFull', () => {
    const d = document.documentElement;
    if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d)?.catch?.(() => {});
    else document.exitFullscreen?.();
    try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch { /* egal */ }
  });
}
