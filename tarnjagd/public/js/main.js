// Tarnjagd – Spiel im Browser
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { CONFIG, ITEMS, HUMAN, QUESTS } from '../shared/config.js';
import { MAPS, MAP_BY_ID } from '../shared/maps.js';
import { PROPS, propAABBYaw } from '../shared/props.js';
import { buildWorld, moveBody, raycastWorld, rayAABB, humanAABB } from '../shared/physics.js';
import { input, consumeInput, initInput, isTouch } from './input.js';
import { buildProp, buildHuman, animateHuman, buildGunView, buildMap, makeLabel, windUniform, FX_LAYER, characterThumbs, buildQuestStation, buildGhost } from './models.js';
import { CHARACTERS } from '../shared/characters.js';
import { DIFFICULTIES } from '../shared/bots.js';
import { ONLINE_AVAILABLE, onlineSocket, LocalSocket } from './net.js';
import { store, session } from './storage.js';
import { setAnisotropy } from './textures.js';
import { Q, QUALITY, QUALITY_LIST, setQuality } from './quality.js';
import { sfx, unlockAudio } from './audio.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const canvas = $('game');

// ------------------------------------------------------------------ Grafik
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !Q.post, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.pr));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.5;
const SHADOWS = Q.shadow > 0;
renderer.shadowMap.enabled = SHADOWS;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
setAnisotropy(renderer);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 2000);
camera.rotation.order = 'YXZ';
camera.layers.enable(FX_LAYER);
scene.add(camera);
const hemi = new THREE.HemisphereLight(0xcfe2ff, 0x5d5444, 0.5);
const sun = new THREE.DirectionalLight(0xfff0dc, 5.2);
scene.add(hemi, sun, sun.target);
if (SHADOWS) {
  sun.castShadow = true;
  sun.shadow.mapSize.set(Q.shadow, Q.shadow);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
}

// Himmel mit echter Sonne + Spiegelungen
const sky = new Sky();
sky.scale.setScalar(1500);
scene.add(sky);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
const sunDir = new THREE.Vector3();
let shadowHalf = 40;
// Schattenbereich folgt der Kamera, in ganzen Schatten-Pixeln verschoben (kein Flimmern)
const _lr = new THREE.Vector3(), _lu = new THREE.Vector3(), _ld = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Vector3();
function followShadow() {
  if (!SHADOWS) return;
  camera.getWorldDirection(_f); _f.y = 0;
  if (_f.lengthSq() < 1e-6) _f.set(0, 0, -1);
  _f.normalize();
  if (S.screen === 'game') { _c.copy(camera.position).addScaledVector(_f, shadowHalf * 0.45); _c.y = 0; }
  else _c.set(0, 0, 0);
  _ld.copy(sunDir).negate();
  _lr.crossVectors(_ld, THREE.Object3D.DEFAULT_UP).normalize();
  _lu.crossVectors(_lr, _ld);
  const texel = (shadowHalf * 2) / Q.shadow;
  const a = Math.round(_c.dot(_lr) / texel) * texel, b = Math.round(_c.dot(_lu) / texel) * texel, d = _c.dot(_ld);
  _c.copy(_lr).multiplyScalar(a).addScaledVector(_lu, b).addScaledVector(_ld, d);
  sun.target.position.copy(_c);
  sun.position.copy(_c).addScaledVector(sunDir, 120);
}
function setupSky(map) {
  const { elev, azim } = map.sun;
  sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elev), THREE.MathUtils.degToRad(azim));
  const set = u => {
    u.turbidity.value = 2.2; u.rayleigh.value = 2.4; u.mieCoefficient.value = 0.003; u.mieDirectionalG.value = 0.85;
    u.sunPosition.value.copy(sunDir);
  };
  set(sky.material.uniforms);
  const envScene = new THREE.Scene();
  const envSky = new Sky(); envSky.scale.setScalar(1500); set(envSky.material.uniforms);
  envScene.add(envSky);
  envRT?.dispose();
  envRT = pmrem.fromScene(envScene, 0, 0.1, 3000);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.6;
  // Schatten nur im Bereich um die Kamera (schärfer und schneller als die ganze Map)
  const h = Math.min(Q.shadowBox || 40, map.half * 1.45 + 6);
  sun.position.copy(sunDir).multiplyScalar(120);
  sun.target.position.set(0, 0, 0);
  const sc = sun.shadow.camera;
  sc.left = -h; sc.right = h; sc.top = h; sc.bottom = -h; sc.near = 10; sc.far = 260;
  sc.updateProjectionMatrix();
  shadowHalf = h;
  scene.fog = new THREE.Fog(map.fogColor, map.fog[0], map.fog[1]);
}

// Effekte (nur Stufe "Hoch"): Umgebungsverdeckung + leichtes Leuchten
let composer = null, gtao = null, bloom = null;
class LayerPass extends Pass {
  constructor(on) { super(); this.on = on; this.needsSwap = false; }
  render() { if (this.on) camera.layers.enable(FX_LAYER); else camera.layers.disable(FX_LAYER); }
}
if (Q.post) {
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new LayerPass(false));
  gtao = new GTAOPass(scene, camera, innerWidth, innerHeight);
  gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.5, scale: 1.1, samples: 12 });
  gtao.blendIntensity = 0.9;
  composer.addPass(gtao);
  composer.addPass(new LayerPass(true));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.35, 0.4, 3.5);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}

const gun = buildGunView();
gun.visible = false;
camera.add(gun);

// Auflösung passt sich automatisch an: fallen die FPS unter das Ziel, wird intern kleiner gerendert
const basePR = Math.min(devicePixelRatio || 1, Q.pr);
let dynScale = 1, dynFrames = 0, dynTime = performance.now();
function updateDynamicResolution(now) {
  dynFrames++;
  const span = now - dynTime;
  if (span < 1500) return;
  const fps = dynFrames * 1000 / span;
  dynFrames = 0; dynTime = now;
  if (document.hidden) return;
  let next = dynScale;
  if (fps < Q.target * 0.88) next = Math.max(0.6, dynScale * (fps < Q.target * 0.6 ? 0.78 : 0.88));
  else if (dynScale < 1 && (fps >= Math.min(57, Q.target * 1.2))) next = Math.min(1, dynScale * 1.07);
  if (Math.abs(next - dynScale) > 0.01) {
    dynScale = next;
    renderer.setPixelRatio(basePR * dynScale);
    resize();
  }
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (composer) {
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(innerWidth, innerHeight);
  }
}
addEventListener('resize', resize);
resize();

// ------------------------------------------------------------------ Zustand
const S = {
  id: null, joined: false, lobby: null, screen: 'menu', phase: 'lobby',
  team: 'spec', alive: false,
  mapId: null, map: null, world: null, mapGroup: null,
  me: { pos: [0, 0, 0], vel: [0, 0, 0], onGround: true },
  yaw: 0, pitch: 0, prop: null, propYaw: 0, rotLock: false,
  tp: 0, shotSeq: 0, srvShotSeq: 0, srvAmmo: CONFIG.maxAmmo, hp: CONFIG.maxHp,
  items: [], effects: {}, lastShot: 0, lastEmpty: 0, lastTransform: 0, lastSend: 0,
  snap: null, others: new Map(), self: { model: null, key: '' },
  spec: new THREE.Vector3(0, 8, 0), timeLeft: 0, hideLeft: 0, nextItem: -1,
  orbit: 0, recoil: 0, transformTarget: null,
};
const active = k => (S.effects[k] || 0) > performance.now();
const ammoLeft = () => Math.max(0, S.srvAmmo - Math.max(0, S.shotSeq - S.srvShotSeq));
const myHeight = () => (S.prop && !active('disguise')) ? Math.max(0.3, PROPS[S.prop].size[1]) : HUMAN.height;
const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ------------------------------------------------------------------ Map
function loadMap(id) {
  if (S.mapId === id) return;
  if (S.mapGroup) {
    scene.remove(S.mapGroup);
    S.mapGroup.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  }
  S.mapId = id;
  S.map = MAP_BY_ID[id];
  S.world = buildWorld(S.map);
  S.mapGroup = buildMap(S.map, SHADOWS);
  scene.add(S.mapGroup);
  setupSky(S.map);
}
loadMap(MAPS[0].id);

// ------------------------------------------------------------------ Netzwerk
// mode 'online' = eigener Server (mit Freunden), 'offline' = alles im Browser gegen COM
let socket = null;
S.mode = '';
S.char = Math.max(0, Math.min(CHARACTERS.length - 1, Number(store.get('tj-char')) || 0));
S.teamPref = ['auto', 'seeker', 'hider'].includes(store.get('tj-team')) ? store.get('tj-team') : 'auto';
S.tpv = store.get('tj-tpv') === '1'; // Sucher: Ansicht von hinten (Third Person)
S.stamina = CONFIG.staminaMax;

$('nameInput').value = store.get('tj-name') || '';
function myName() {
  const name = $('nameInput').value.trim();
  store.set('tj-name', name);
  return name || (S.mode === 'offline' ? 'Spieler' : '');
}

function startMode(mode) {
  unlockAudio();
  if (socket) leaveGame(false);
  S.mode = mode;
  $('menuError').textContent = mode === 'online' ? 'Verbinde …' : '';
  if (mode === 'online') {
    socket = onlineSocket();
    socket.on('connect_error', () => { $('menuError').textContent = 'Keine Verbindung zum Server …'; });
    socket.on('disconnect', () => {
      if (S.joined && S.mode === 'online') { showMsg('Verbindung verloren – lade neu …', true, 5000); setTimeout(() => location.reload(), 2500); }
    });
  } else {
    const bots = Number(store.get('tj-bots') ?? 5);
    socket = new LocalSocket({ bots: Number.isFinite(bots) ? bots : 5, difficulty: store.get('tj-diff') || 'normal' });
  }
  for (const [ev, fn] of Object.entries(handlers)) socket.on(ev, fn);
}

function leaveGame(toMenu = true) {
  const s = socket;
  socket = null;
  S.joined = false; S.id = null; S.lobby = null;
  if (s) s.disconnect();
  clearOthers(); setSelf(null); gun.visible = false; clearQuests();
  S.team = 'spec'; S.alive = false; S.prop = null; S.items = []; S.effects = {};
  if (toMenu) { $('menuError').textContent = ''; setScreen('menu'); }
  updateClickOverlay();
}
const send = (ev, d) => socket?.emit(ev, d);

$('onlineBtn').onclick = () => startMode('online');
$('offlineBtn').onclick = () => startMode('offline');
$('nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') startMode(ONLINE_AVAILABLE ? 'online' : 'offline'); });
$('leaveBtn').onclick = () => leaveGame(true);
if (!ONLINE_AVAILABLE) {
  $('onlineBtn').classList.add('hidden');
  $('onlineNote').classList.remove('hidden');
}

const handlers = {
  connect: () => {
    $('menuError').textContent = '';
    socket.emit('join', { name: myName(), char: S.char, team: S.teamPref });
  },
  full: () => { $('menuError').textContent = `Das Spiel ist voll (max. ${CONFIG.maxPlayers} Spieler).`; },
  welcome: d => { S.id = d.id; S.joined = true; },
  lobby: l => {
    S.lobby = l;
    if (l.phase === 'lobby' && (S.screen === 'menu' || S.screen === 'lobby') && S.joined) showLobby();
    renderLobby();
  },
  toLobby: () => { resetToLobby(); },
  roundStart: d => startLocalRound(d),
  snap: d => onSnap(d),
  msg: d => showMsg(d.text, d.big),
  hit: d => { hitmarker(d.kill); sfx.hit(); },
  hurt: () => { flashEl('hurt', 180); sfx.hurt(); },
  refilled: () => { sfx.refill(); showMsg('Munition aufgefüllt'); },
  gotItem: d => { sfx.item(); showMsg(`Neues Item: ${ITEMS[d.item].icon} ${ITEMS[d.item].name}`); },
  itemUsed: d => { sfx.use(); if (d.item !== 'swap') showMsg(`${ITEMS[d.item].icon} ${ITEMS[d.item].name} aktiv!`); },
  tp: d => {
    S.me.pos = [...d.p]; S.me.vel = [0, 0, 0]; S.tp = d.tp;
    flashEl('flash', 120); sfx.tp(); showMsg(d.text);
  },
  killed: d => {
    addFeed(d.kn ? `🎯 ${esc(d.kn)} hat ${esc(d.vn)} gefunden` : `💀 ${esc(d.vn)} ist raus`);
    if (d.k === S.id) { sfx.kill(); }
    if (d.v === S.id) die();
  },
  left: d => addFeed(`🚪 ${esc(d.name)} hat das Spiel verlassen`),
  shot: d => {
    const o = new THREE.Vector3(...d.o); o.y -= 0.25;
    addTracer(o, new THREE.Vector3(...d.e));
    const dist = camera.position.distanceTo(o);
    sfx.shot(Math.max(0.08, 1 - dist / 50));
  },
  roundEnd: d => showEnd(d),
  questDone: d => { sfx.refill(); addFeed(`🛠 Aufgabe erledigt (${d.n}/${d.all})`); },
  revived: d => revived(d),
};

// ------------------------------------------------------------------ Charakterwahl
let thumbs = null;
function charThumb(i) {
  thumbs ||= characterThumbs();
  return thumbs[i] || '';
}
function renderCharPicker(el) {
  el.innerHTML = CHARACTERS.map((c, i) =>
    `<button class="charBtn ${i === S.char ? 'sel' : ''}" data-i="${i}" title="${esc(c.name)}"><img alt="" src="${charThumb(i)}"><span>${esc(c.name)}</span></button>`).join('');
  for (const b of el.querySelectorAll('.charBtn')) b.onclick = () => pickChar(Number(b.dataset.i));
}
function pickChar(i) {
  S.char = i;
  store.set('tj-char', i);
  for (const el of document.querySelectorAll('.charPicker')) {
    for (const b of el.querySelectorAll('.charBtn')) b.classList.toggle('sel', Number(b.dataset.i) === i);
  }
  if (S.joined) send('char', i);
}
for (const el of document.querySelectorAll('.charPicker')) renderCharPicker(el);


// ------------------------------------------------------------------ Lobby / Bildschirme
function setScreen(name) {
  S.screen = name;
  $('menu').classList.toggle('hidden', name !== 'menu');
  $('lobby').classList.toggle('hidden', name !== 'lobby');
  $('hud').classList.toggle('hidden', name !== 'game');
  $('end').classList.toggle('hidden', name !== 'end');
  $('touch').classList.toggle('hidden', !(isTouch && name === 'game'));
  input.enabled = name === 'game';
  if (name !== 'game') { $('blind').classList.add('hidden'); $('score').classList.add('hidden'); input.fire = false; }
  if (name !== 'game' && document.pointerLockElement) document.exitPointerLock();
  updateClickOverlay();
}

function showLobby() { setScreen('lobby'); }

function renderLobby() {
  const l = S.lobby;
  if (!l) return;
  const isHost = l.hostId === S.id;
  const duel = l.mode === 'duel';
  $('playerCount').textContent = `(${l.players.length}/${l.maxPlayers})`;
  $('playerList').innerHTML = l.players.map(p =>
    `<li class="${p.id === S.id ? 'me' : ''}"><img class="av" alt="" src="${charThumb(p.char)}"><span class="nm">${esc(p.name)}${p.id === S.id ? ' (du)' : ''}</span>` +
    `<span class="pref" title="Team-Wunsch">${!duel && p.pref === 'seeker' ? '🔫' : !duel && p.pref === 'hider' ? '🎭' : ''}</span><span>${p.bot ? '🤖 COM' : p.id === l.hostId ? '👑 Host' : ''}</span></li>`).join('');
  for (const b of document.querySelectorAll('.teamBtn')) b.classList.toggle('sel', b.dataset.team === S.teamPref);
  $('teamBox').classList.toggle('hidden', duel);
  $('invite').classList.toggle('hidden', S.mode !== 'online');
  $('botCount').textContent = l.bots;
  $('botMinus').disabled = !isHost || l.bots <= 0;
  $('botPlus').disabled = !isHost || l.players.length >= l.maxPlayers;
  $('diffSel').disabled = !isHost;
  if ($('diffSel').value !== l.difficulty) $('diffSel').value = l.difficulty;
  $('lobbyTitle').textContent = S.mode === 'offline' ? 'Gegen COM' : 'Lobby';
  for (const b of document.querySelectorAll('.modeBtn')) {
    b.classList.toggle('sel', b.dataset.mode === l.mode);
    b.disabled = !isHost;
  }
  $('botRow').classList.toggle('hidden', duel);
  const humans = l.players.filter(p => !p.bot);
  $('teamInfo').textContent = duel
    ? (humans.length >= 2
      ? `1 gegen 1: ${humans[0].name} gegen ${humans[1].name}. Jede Runde wird getauscht, wer sucht. Runde ${fmt(l.rules.roundTime)} Min., Verstecken ${fmt(l.rules.hideTime)} Min.` + (humans.length > 2 ? ' Alle anderen schauen zu.' : '')
      : `1 gegen 1: Warte auf einen zweiten Spieler, oder spiel gegen einen COM-Gegner. Runde ${fmt(l.rules.roundTime)} Min., Verstecken ${fmt(l.rules.hideTime)} Min.`)
    : 'Die Hälfte sucht, die Hälfte versteckt sich. Unter „Dein Team“ kannst du dir eine Seite wünschen.';
  const sc = Object.entries(l.score || {}).map(([id, n]) => ({ p: l.players.find(p => p.id === id), n })).filter(x => x.p);
  $('duelScore').classList.toggle('hidden', !duel || sc.length < 2);
  if (duel && sc.length >= 2) $('duelScore').innerHTML = sc.map(x => `<span>${esc(x.p.name)}</span><b>${x.n}</b>`).join('<i>:</i>');
  $('mapList').innerHTML = MAPS.map(m =>
    `<button class="mapBtn ${m.id === l.mapId ? 'sel' : ''}" data-id="${m.id}" ${isHost ? '' : 'disabled'}><b>${m.name}</b><span>${m.desc}</span></button>`).join('');
  for (const b of document.querySelectorAll('.mapBtn')) b.onclick = () => send('map', b.dataset.id);
  $('startBtn').classList.toggle('hidden', !isHost);
  $('waitHost').classList.toggle('hidden', isHost);
  if (S.screen === 'lobby' || S.screen === 'menu') loadMap(l.mapId);
}
$('startBtn').onclick = () => { unlockAudio(); send('start'); };
for (const b of document.querySelectorAll('.modeBtn')) b.onclick = () => send('mode', b.dataset.mode);
for (const b of document.querySelectorAll('.teamBtn')) b.onclick = () => {
  S.teamPref = b.dataset.team; store.set('tj-team', S.teamPref); send('team', S.teamPref); renderLobby();
};
$('diffSel').innerHTML = Object.entries(DIFFICULTIES).map(([id, d]) => `<option value="${id}">${d.label}</option>`).join('');
$('diffSel').onchange = () => { store.set('tj-diff', $('diffSel').value); send('difficulty', $('diffSel').value); };
const setBots = n => { if (!S.lobby) return; n = Math.max(0, n); if (S.mode === 'offline') store.set('tj-bots', n); send('bots', n); };
$('botMinus').onclick = () => setBots(S.lobby.bots - 1);
$('botPlus').onclick = () => setBots(S.lobby.bots + 1);

for (const sel of document.querySelectorAll('.qualitySel')) {
  sel.innerHTML = QUALITY_LIST.map(q => `<option value="${q.id}" ${q.id === QUALITY ? 'selected' : ''}>${q.label}</option>`).join('');
  sel.onchange = () => setQuality(sel.value, S.joined ? S.mode : '');
}

// Einladen: Adressen im WLAN und (mit "Online starten") ein Internet-Link
let inviteKey = '';
function loadInvite() {
  if (!ONLINE_AVAILABLE) return;
  fetch('info').then(r => r.json()).then(info => {
    const lan = [];
    for (const ip of info.ips) lan.push(`http://${ip}:${info.port}`);
    if (!/^(localhost|127\.)/.test(location.hostname) && !lan.includes(location.origin)) lan.unshift(location.origin);
    $('joinInfo').innerHTML = 'Freunde verbinden sich über: ' + [...new Set([info.tunnel, ...lan].filter(Boolean))].map(u => `<code>${esc(u)}</code>`).join(' ');
    const key = info.tunnel + lan.join();
    if (key === inviteKey) return;
    inviteKey = key;
    const row = (label, url) => `<div class="invRow"><span class="lbl">${label}</span><code>${esc(url)}</code>` +
      `<button class="small copyBtn" data-url="${esc(url)}">📋 Kopieren</button>` +
      `<a class="small waBtn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Spiel mit mir Tarnjagd: ' + url)}">💬 WhatsApp</a></div>`;
    $('inviteList').innerHTML = (info.tunnel ? row('🌐 Internet', info.tunnel) : '') + lan.slice(0, 2).map(u => row('🏠 WLAN', u)).join('');
    $('inviteNote').textContent = info.tunnel ? 'Den Internet-Link können Freunde von überall öffnen (am Handy oder PC).'
      : 'Im gleichen WLAN: Adresse am Handy/Laptop öffnen. Für Freunde über das Internet "Online starten" benutzen.';
    for (const b of document.querySelectorAll('.copyBtn')) b.onclick = () => {
      const done = () => { b.textContent = '✔ Kopiert'; setTimeout(() => { b.textContent = '📋 Kopieren'; }, 1500); };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(b.dataset.url).then(done, () => prompt('Link kopieren:', b.dataset.url));
      else prompt('Link kopieren:', b.dataset.url);
    };
  }).catch(() => {});
}
loadInvite();
setInterval(() => { if (S.screen === 'lobby' || S.screen === 'menu') loadInvite(); }, 5000);

function resetToLobby() {
  if (!S.joined) return;
  clearOthers();
  setSelf(null);
  gun.visible = false;
  clearQuests();
  S.team = 'spec'; S.alive = false; S.prop = null; S.items = []; S.effects = {};
  showLobby();
  renderLobby();
}

function startLocalRound(d) {
  loadMap(d.mapId);
  S.team = d.team;
  S.alive = d.team === 'seeker' || d.team === 'hider';
  S.me = { pos: [...d.pos], vel: [0, 0, 0], onGround: true };
  S.yaw = d.yaw || 0; S.pitch = 0; S.prop = null; S.propYaw = S.yaw; S.rotLock = false;
  S.tp = d.tp; S.shotSeq = 0; S.srvShotSeq = 0; S.srvAmmo = CONFIG.maxAmmo; S.hp = CONFIG.maxHp;
  S.items = []; S.effects = {}; S.phase = 'hide';
  S.timeLeft = d.roundTime; S.hideLeft = d.hideTime; S.nextItem = -1;
  S.spec.set(d.pos[0], 6, d.pos[2]);
  clearOthers(); setSelf(null);
  buildQuests(d.quests || []);
  S.questsNeed = d.questsNeed || 0;
  S.stamina = CONFIG.staminaMax; S.exhausted = false; S.paused = false;
  $('killfeed').innerHTML = '';
  setScreen('game');
  const badge = $('roleBadge');
  badge.className = S.team;
  badge.textContent = S.team === 'seeker' ? '🔫 SUCHER' : S.team === 'hider' ? '🎭 VERSTECKER' : '👀 ZUSCHAUER';
  if (S.team === 'seeker') showMsg('Du bist SUCHER – warte im Spawn!', true, 3500);
  else if (S.team === 'hider') showMsg(isTouch ? 'Du bist VERSTECKER – ziel auf ein Objekt und drück 🎭' : 'Du bist VERSTECKER – ziel auf ein Objekt und drück E', true, 4000);
  else showMsg(d.mode === 'duel' ? '1 gegen 1 läuft – du schaust zu' : 'Runde läuft schon – du schaust zu', true, 3500);
  $('btnFire').classList.toggle('hidden', S.team !== 'seeker');
  $('btnAct').classList.toggle('hidden', S.team !== 'hider');
  $('btnLock').classList.toggle('hidden', S.team !== 'hider');
  $('crosshair').className = S.team === 'seeker' ? '' : 'dot';
  $('hpBox').classList.toggle('hidden', S.team !== 'hider');
  $('ammoBox').classList.toggle('hidden', S.team !== 'seeker');
  $('btnView').classList.toggle('hidden', S.team !== 'seeker');
  $('staminaBar').classList.toggle('hidden', !S.alive);
  renderItems();
  sfx.start();
  requestLock();
}

function die() {
  if (!S.alive) return;
  S.alive = false;
  S.spec.copy(camera.position);
  setSelf(null);
  gun.visible = false;
  S.items = []; renderItems();
  $('roleBadge').className = 'spec';
  $('roleBadge').textContent = '👀 ZUSCHAUER';
  $('hpBox').classList.add('hidden');
  $('btnAct').classList.add('hidden'); $('btnLock').classList.add('hidden'); $('btnFire').classList.add('hidden');
  $('btnView').classList.add('hidden'); $('staminaBar').classList.add('hidden');
  const canRevive = S.team === 'hider' && (S.snap?.ps.some(p => p.t === 'hider' && p.a && p.id !== S.id));
  showMsg(canRevive ? 'Du wurdest gefunden! Ein Mitspieler kann dich bei deinem Geist 👻 zurückholen.' : 'Du wurdest gefunden! Du schaust jetzt zu.', true, 4000);
}

// Ein Mitspieler hat mich zurückgeholt
function revived(d) {
  S.alive = true; S.team = 'hider';
  S.me = { pos: [...d.p], vel: [0, 0, 0], onGround: true };
  S.tp = d.tp; S.hp = d.hp; S.prop = null; S.items = []; S.effects = {}; S.stamina = CONFIG.staminaMax;
  $('roleBadge').className = 'hider';
  $('roleBadge').textContent = '🎭 VERSTECKER';
  $('hpBox').classList.remove('hidden'); $('staminaBar').classList.remove('hidden');
  $('btnAct').classList.remove('hidden'); $('btnLock').classList.remove('hidden');
  $('crosshair').className = 'dot';
  renderItems();
  flashEl('flash', 160); sfx.refill();
  showMsg(`💚 ${d.by ? d.by + ' hat dich' : 'Du wurdest'} zurückgeholt! Versteck dich schnell wieder.`, true, 3500);
}

// ------------------------------------------------------------------ Aufgaben & Geister
S.quests = []; S.questObjs = new Map(); S.ghosts = new Map();
const questGroup = new THREE.Group();
scene.add(questGroup);
function disposeFx(o) {
  questGroup.remove(o.g);
  o.g.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.material.isMeshBasicMaterial) m.material.dispose(); } });
  if (o.label) { o.label.material.map.dispose(); o.label.material.dispose(); }
}
function clearQuests() {
  for (const o of [...S.questObjs.values(), ...S.ghosts.values()]) {
    disposeFx(o);
  }
  S.questObjs.clear(); S.ghosts.clear(); S.quests = [];
}
function buildQuests(list) {
  clearQuests();
  S.quests = list;
  for (const q of list) {
    const g = buildQuestStation(q.type);
    g.position.set(q.x, 0, q.z);
    g.rotation.y = Math.atan2(q.x, q.z); // Vorderseite zur Map-Mitte
    const label = makeLabel(`${QUESTS[q.type].icon} ${QUESTS[q.type].name}`, '#ffd166');
    label.position.set(0, 2.2, 0); label.scale.set(2, 0.5, 1);
    g.add(label);
    questGroup.add(g);
    S.questObjs.set(q.i, { g, label, done: false, prog: 0, q });
  }
}
function updateQuestVisuals(now) {
  const qs = S.snap?.qs || [];
  for (const [i, prog, done] of qs) {
    const o = S.questObjs.get(i);
    if (!o) continue;
    o.prog = prog;
    if (done && !o.done) {
      o.done = true;
      for (const k of ['beam', 'ring']) o.g.userData[k].material.color.set(0x4cff8a);
      o.label.material.map.dispose(); o.label.material.dispose(); o.g.remove(o.label);
      o.label = makeLabel(`✔ ${QUESTS[o.q.type].name}`, '#7bed9f'); o.label.position.set(0, 2.2, 0); o.label.scale.set(2, 0.5, 1); o.g.add(o.label);
    }
    const u = o.g.userData;
    // nah dran wird die Lichtsäule fast unsichtbar (sonst steht man in einer weißen Wand)
    const near = Math.min(1, Math.max(0.1, (Math.hypot(camera.position.x - o.q.x, camera.position.z - o.q.z) - 2) / 10));
    u.beam.material.opacity = (o.done ? 0.05 : 0.1 + 0.05 * Math.sin(now / 400 + i)) * near;
    u.ring.material.opacity = o.done ? 0.25 : 0.45 + 0.25 * Math.sin(now / 250 + i);
  }
  // Geister gefundener Verstecker
  const cs = S.snap?.cs || [];
  const seen = new Set();
  for (const [id, name, x, y, z, prog] of cs) {
    seen.add(id);
    let o = S.ghosts.get(id);
    if (!o) {
      const g = buildGhost();
      const label = makeLabel(`👻 ${name}`, '#8fe9ff');
      label.position.y = 2.2; g.add(label);
      questGroup.add(g);
      o = { g, label };
      S.ghosts.set(id, o);
    }
    o.g.position.set(x, y + 0.08 * Math.sin(now / 350), z);
    o.g.userData.mat.opacity = 0.25 + 0.15 * Math.sin(now / 200) + prog * 0.4;
    o.g.userData.ring.scale.setScalar(1 - prog * 0.5);
  }
  for (const [id, o] of [...S.ghosts]) if (!seen.has(id)) { disposeFx(o); S.ghosts.delete(id); }
}
// Woran kann ich als Verstecker gerade arbeiten? (Geist zurückholen hat Vorrang)
function findWorkTarget() {
  if (S.team !== 'hider' || !S.alive || S.phase !== 'seek' || !S.snap) return null;
  const [x, , z] = S.me.pos;
  for (const [id, name, cx, , cz, prog] of S.snap.cs || []) {
    if (id !== S.id && Math.hypot(cx - x, cz - z) < CONFIG.reviveRange - 0.1) return { kind: 'revive', name, prog };
  }
  for (const [i, prog, done] of S.snap.qs || []) {
    const o = S.questObjs.get(i);
    if (!o || done) continue;
    if (Math.hypot(o.q.x - x, o.q.z - z) < CONFIG.questRange - 0.1) return { kind: 'quest', type: o.q.type, prog };
  }
  return null;
}

function showEnd(d) {
  const win = d.winner === 'seeker' ? '🔫 Die Sucher gewinnen!' : '🎭 Die Verstecker gewinnen!';
  $('endTitle').textContent = win;
  const why = { quests: '🛠 Alle Aufgaben erledigt!', 'quests-missing': `⏱ Zeit um – aber nur ${d.quests?.[0]} von ${d.quests?.[1]} Aufgaben erledigt (${d.quests?.[2]} wären nötig gewesen).`, time: '⏱ Die Zeit ist um – die Verstecker haben durchgehalten.' }[d.reason]
    || (d.winner === 'seeker' ? '🎯 Alle Verstecker wurden gefunden.' : '');
  const rows = d.players.sort((a, b) => (a.team > b.team ? 1 : -1) || b.kills - a.kills).map(p =>
    `<tr class="${p.team} ${p.alive ? '' : 'dead'}"><td>${esc(p.name)}${p.id === S.id ? ' (du)' : ''}${p.bot ? ' 🤖' : ''}</td><td>${p.team === 'seeker' ? 'Sucher' : 'Verstecker'}</td>` +
    `<td>${p.team === 'seeker' ? p.kills : (p.alive ? 'überlebt ✔' : 'gefunden')}</td><td>${p.team === 'seeker' ? `${p.hits}/${p.shots}` : `🛠 ${p.quests || 0}${p.revives ? ` · 💚 ${p.revives}` : ''}`}</td></tr>`).join('');
  const duelLine = d.score && d.score.length >= 2
    ? `<div id="endScore">${d.score.map(x => `<span>${esc(x.name)}</span><b>${x.wins}</b>`).join('<i>:</i>')}</div>` : '';
  $('endBody').innerHTML = (why ? `<p class="why">${esc(why)}</p>` : '') + duelLine + `<table><tr><th>Name</th><th>Team</th><th>Gefunden / Status</th><th>Treffer / Aufgaben</th></tr>${rows}</table>`;
  setScreen('end');
}

// ------------------------------------------------------------------ HUD-Helfer
let msgTimer = 0;
function showMsg(text, big = false, dur = 2200) {
  const m = $('msg');
  m.textContent = text;
  m.className = 'show' + (big ? ' big' : '');
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => { m.className = big ? 'big' : ''; }, dur);
}
function flashEl(id, ms) {
  const e = $(id);
  e.classList.add('show');
  setTimeout(() => e.classList.remove('show'), ms);
}
function hitmarker(kill) {
  const h = $('hitmarker');
  h.className = '';
  void h.offsetWidth;
  h.className = 'show' + (kill ? ' kill' : '');
}
function addFeed(html) {
  const f = $('killfeed'), d = document.createElement('div');
  d.innerHTML = html;
  f.prepend(d);
  while (f.children.length > 5) f.lastChild.remove();
  setTimeout(() => d.remove(), 7000);
}
// Handy: Leiste unten wählt das Item aus, der eigene Item-Knopf rechts setzt es ein.
// PC: Klick auf das Feld oder Taste 1/2/3 setzt es direkt ein.
S.itemSel = 0;
function renderItems() {
  const box = $('items');
  box.innerHTML = '';
  if (S.itemSel >= S.items.length) S.itemSel = Math.max(0, S.items.length - 1);
  renderItemButton();
  if (!S.alive) return;
  for (let i = 0; i < CONFIG.maxItems; i++) {
    const it = S.items[i];
    const el = document.createElement('div');
    el.className = 'slot' + (it ? ' full' : '') + (it && i === S.itemSel && (isTouch || S.items.length > 1) ? ' sel' : '');
    el.title = it ? `${ITEMS[it].name}: ${ITEMS[it].desc}` : '';
    el.innerHTML = `<span class="k">${i + 1}</span>${it ? ITEMS[it].icon : ''}`;
    if (isTouch) {
      el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); if (it) { S.itemSel = i; renderItems(); } }, { passive: false });
    } else {
      el.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); useItem(i); });
    }
    box.appendChild(el);
  }
}
function renderItemButton() {
  const b = $('btnItem');
  const it = S.alive ? S.items[S.itemSel] : null;
  b.classList.toggle('hidden', !it || S.screen !== 'game');
  b.classList.toggle('seekerPos', S.team === 'seeker');
  if (it) b.innerHTML = `${ITEMS[it].icon}${S.items.length > 1 ? `<span class="cnt">${S.items.length}</span>` : ''}`;
}
function useItem(slot) {
  if (!S.alive || !S.items[slot]) return;
  send('item', { slot });
}
$('btnItem').addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); useItem(S.itemSel); }, { passive: false });
$('btnItem').addEventListener('click', () => useItem(S.itemSel));

// ------------------------------------------------------------------ Maus fangen (PC)
function requestLock() {
  if (isTouch || S.screen !== 'game') return;
  try { const r = canvas.requestPointerLock?.(); r?.catch?.(() => {}); } catch { /* braucht Klick */ }
}
// Pause-Menü: am PC sobald die Maus frei ist (ESC), am Handy über den ⏸-Knopf. Das Spiel läuft weiter.
S.paused = false;
function updateClickOverlay() {
  const show = S.screen === 'game' && (isTouch ? S.paused : document.pointerLockElement !== canvas);
  $('pause').classList.toggle('hidden', !show);
  if (show) renderScoreTable($('pauseScore'));
}
document.addEventListener('pointerlockchange', updateClickOverlay);
$('resumeBtn').onclick = () => { unlockAudio(); S.paused = false; requestLock(); updateClickOverlay(); };
$('leaveGameBtn').onclick = () => { S.paused = false; leaveGame(true); };
$('pause').addEventListener('click', e => { if (e.target.id === 'pause' && !isTouch) { unlockAudio(); requestLock(); } });

// ------------------------------------------------------------------ Spieler-Modelle
// Schlüssel fürs Aussehen: 'seeker:<char>', 'hider:<char>' oder 'prop:<typ>'
function appearanceKey(team, prop, disguised, char, dchar) {
  if (disguised) return 'seeker:' + (dchar ?? 0);
  if (team === 'seeker') return 'seeker:' + (char ?? 0);
  return prop ? 'prop:' + prop : 'hider:' + (char ?? 0);
}
function buildAppearance(key) {
  const [kind, arg] = key.split(':');
  if (kind === 'prop') return buildProp(arg, true);
  return buildHuman(Number(arg) || 0, kind);
}
function disposeModel(m) {
  m.traverse(o => { if (o.isMesh) { o.material.dispose(); if (o.userData.merged) o.geometry.dispose(); } });
}
function keyHeight(key) {
  return key.startsWith('prop:') ? PROPS[key.slice(5)].size[1] : HUMAN.height;
}

function setSelf(key) {
  const s = S.self;
  if (s.key === key) return;
  if (s.model) { scene.remove(s.model); disposeModel(s.model); s.model = null; }
  s.key = key || '';
  if (key) { s.model = buildAppearance(key); scene.add(s.model); }
}

function clearOthers() {
  for (const id of [...S.others.keys()]) removeOther(id);
}
function removeOther(id) {
  const o = S.others.get(id);
  if (!o) return;
  scene.remove(o.group);
  if (o.model) disposeModel(o.model);
  if (o.label) { o.label.material.map.dispose(); o.label.material.dispose(); }
  S.others.delete(id);
}

function onSnap(s) {
  S.phase = s.ph; S.timeLeft = s.tl; S.hideLeft = s.hl; S.nextItem = s.ni; S.snap = s;
  const seen = new Set();
  for (const p of s.ps) {
    if (p.id === S.id) { applySelf(p); continue; }
    seen.add(p.id);
    let o = S.others.get(p.id);
    if (!o) {
      o = { group: new THREE.Group(), model: null, key: '', label: null, labelKey: '', pos: new THREE.Vector3(...p.p), yaw: p.y, glow: false };
      scene.add(o.group);
      S.others.set(p.id, o);
    }
    o.data = p;
  }
  for (const id of [...S.others.keys()]) if (!seen.has(id)) removeOther(id);
}

function applySelf(p) {
  S.hp = p.hp; S.srvAmmo = p.am; S.srvShotSeq = p.ss; S.myDc = p.dc; S.char = p.c ?? S.char;
  if (p.it.join() !== S.items.join() && S.alive) { S.items = p.it.slice(); renderItems(); }
  const t = performance.now();
  S.effects = {};
  for (const [k, v] of Object.entries(p.ef)) S.effects[k] = t + v * 1000;
  if (S.alive && !p.a && (S.team === 'hider' || S.team === 'seeker')) die();
}

function updateOthers(dt) {
  const now = performance.now();
  const vision = S.team === 'seeker' && S.alive && active('vision');
  const pulse = 0.55 + 0.45 * Math.sin(now / 120);
  for (const o of S.others.values()) {
    const d = o.data;
    const visible = d.a && (d.t === 'seeker' || d.t === 'hider');
    o.group.visible = visible;
    if (!visible) continue;
    const disguised = !!d.ef.disguise;
    const key = appearanceKey(d.t, d.pr, disguised, d.c, d.dc);
    if (key !== o.key) {
      if (o.model) { o.group.remove(o.model); disposeModel(o.model); }
      o.model = buildAppearance(key);
      o.group.add(o.model);
      o.key = key; o.glow = false;
    }
    const target = new THREE.Vector3(...d.p);
    if (o.pos.distanceTo(target) > 6) o.pos.copy(target);
    else o.pos.lerp(target, 1 - Math.exp(-dt * 14));
    const moved = Math.hypot(o.pos.x - o.group.position.x, o.pos.z - o.group.position.z);
    o.speed = (o.speed || 0) * 0.8 + (dt > 0 ? Math.min(12, moved / dt) : 0) * 0.2;
    o.group.position.copy(o.pos);
    const wantYaw = key.startsWith('prop:') ? d.py : d.y;
    let dy = wantYaw - o.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    o.yaw += dy * (1 - Math.exp(-dt * 14));
    o.model.rotation.y = o.yaw;
    o.model.position.y = 0;
    animateHuman(o.model, o.speed, dt);

    // Namensschild
    let text = '', color = '#ffffff';
    const viewerSeeker = S.team === 'seeker' && S.alive;
    if (d.t === 'seeker') { text = d.n; color = '#ff8a7a'; }
    else if (disguised) { text = viewerSeeker ? d.dn : `${d.n} (getarnt)`; color = viewerSeeker ? '#ff8a7a' : '#7fffd4'; }
    else if (!viewerSeeker) { text = d.n; color = '#7fffd4'; }
    const lk = text + color;
    if (lk !== o.labelKey) {
      if (o.label) { o.group.remove(o.label); o.label.material.map.dispose(); o.label.material.dispose(); o.label = null; }
      if (text) { o.label = makeLabel(text, color); o.group.add(o.label); }
      o.labelKey = lk;
    }
    if (o.label) o.label.position.y = keyHeight(key) + 0.45;

    // Versteck-Visier: Verstecker leuchten rot
    const glow = vision && d.t === 'hider';
    if (glow || o.glow) {
      const k = glow ? pulse : 0;
      o.model.traverse(m => { if (m.isMesh) m.material.emissive.setRGB(k, glow ? k * 0.05 : 0, 0); });
      o.glow = glow;
    }
  }
}

// ------------------------------------------------------------------ Schüsse & Effekte
const tracers = [];
const tracerMat = new THREE.LineBasicMaterial({ color: new THREE.Color(3, 2.4, 1.2), transparent: true, opacity: 0.9 });
const sparkGeo = new THREE.SphereGeometry(0.06, 6, 4);
function addTracer(a, b) {
  const g = new THREE.BufferGeometry().setFromPoints([a, b]);
  const line = new THREE.Line(g, tracerMat.clone());
  const spark = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true }));
  spark.position.copy(b);
  line.layers.set(FX_LAYER); spark.layers.set(FX_LAYER);
  scene.add(line, spark);
  tracers.push({ line, spark, life: 0.12 });
}
function updateTracers(dt) {
  for (let i = tracers.length - 1; i >= 0; i--) {
    const t = tracers[i];
    t.life -= dt;
    t.line.material.opacity = Math.max(0, t.life / 0.12);
    t.spark.material.opacity = Math.max(0, t.life / 0.12);
    if (t.life <= 0) {
      scene.remove(t.line, t.spark);
      t.line.geometry.dispose(); t.line.material.dispose(); t.spark.material.dispose();
      tracers.splice(i, 1);
    }
  }
}

const fwd = new THREE.Vector3();
function forward() { return fwd.set(0, 0, -1).applyQuaternion(camera.quaternion); }

function tryShoot(now) {
  if (!(S.team === 'seeker' && S.alive && S.phase === 'seek')) return;
  if (now - S.lastShot < CONFIG.fireInterval * 1000) return;
  const unlimited = active('ammo');
  if (!unlimited && ammoLeft() <= 0) {
    if (now - S.lastEmpty > 700) { sfx.empty(); S.lastEmpty = now; showMsg('Keine Munition – zurück zum gelben Spawn!'); }
    return;
  }
  S.lastShot = now;
  if (!unlimited) S.shotSeq++;
  // Zielpunkt über die Kamera bestimmen (klappt auch in der Ansicht von hinten), Schuss startet am Auge
  const aimHit = (o, d) => {
    let { t: best } = raycastWorld(S.world, o.toArray(), d.toArray());
    for (const ot of S.others.values()) {
      const p = ot.data;
      if (!p.a || p.t !== 'hider') continue;
      const b = (p.pr && !p.ef.disguise) ? propAABBYaw(p.pr, ot.pos.x, ot.pos.y, ot.pos.z, p.py) : humanAABB(ot.pos.x, ot.pos.y, ot.pos.z, HUMAN.radius, HUMAN.height);
      const t = rayAABB(o.toArray(), d.toArray(), b.min, b.max, best);
      if (t !== null && t < best) best = t;
    }
    return best;
  };
  const cam = camera.position.clone(), cd = forward().clone();
  const target = cam.clone().addScaledVector(cd, aimHit(cam, cd));
  const o = new THREE.Vector3(S.me.pos[0], S.me.pos[1] + HUMAN.eye, S.me.pos[2]);
  const d = target.clone().sub(o);
  if (d.lengthSq() < 0.01) d.copy(cd); else d.normalize();
  send('shoot', { o: o.toArray(), d: d.toArray() });
  const end = o.clone().addScaledVector(d, aimHit(o, d));
  let muzzle;
  if (S.tpv) {
    muzzle = new THREE.Vector3(S.me.pos[0] + Math.cos(S.yaw) * 0.08 - Math.sin(S.yaw) * 0.7, S.me.pos[1] + 1.32, S.me.pos[2] - Math.sin(S.yaw) * 0.08 - Math.cos(S.yaw) * 0.7);
  } else { muzzle = new THREE.Vector3(0, 0.02, -0.62); gun.localToWorld(muzzle); }
  addTracer(muzzle, end);
  gun.userData.flash.visible = true;
  gun.userData.flash.rotation.z = Math.random() * Math.PI;
  gun.userData.light.intensity = 6;
  setTimeout(() => { gun.userData.flash.visible = false; gun.userData.light.intensity = 0; }, 45);
  S.recoil = 1;
  sfx.shot(0.8);
}

function findTransformTarget() {
  if (S.team !== 'hider' || !S.alive) return null;
  const o = camera.position.toArray(), d = forward().toArray();
  const r = raycastWorld(S.world, o, d, 40);
  if (!r.hit || !r.hit.prop || PROPS[r.hit.type].noTransform) return null;
  const hx = o[0] + d[0] * r.t, hz = o[2] + d[2] * r.t;
  if (Math.hypot(hx - S.me.pos[0], hz - S.me.pos[2]) > CONFIG.transformRange) return null;
  return r.hit.type;
}

// ------------------------------------------------------------------ Spiel-Schleife
const clock = new THREE.Clock();
const tmpV = new THREE.Vector3();

function controlPlayer(dt, now) {
  const frozen = S.team === 'seeker' && S.phase === 'hide';
  S.yaw -= input.lookX;
  S.pitch = Math.max(-1.45, Math.min(1.45, S.pitch - input.lookY));

  // Laufen + Rennen (Shift / Joystick ganz außen) mit Ausdauer
  let speed = S.team === 'seeker' ? CONFIG.seekerSpeed : CONFIG.hiderSpeed;
  if (active('speed')) speed *= 1.6;
  const mx = input.move.x, mz = input.move.z;
  const moving = Math.hypot(mx, mz) > 0.1 && !frozen;
  S.sprinting = input.sprint && moving && mz > 0.2 && S.stamina > 1 && !(S.prop && !active('disguise') && S.team === 'hider' && PROPS[S.prop].size[1] > 1.6);
  if (S.sprinting) { speed *= CONFIG.sprintMul; S.stamina = Math.max(0, S.stamina - CONFIG.sprintDrain * dt); }
  else S.stamina = Math.min(CONFIG.staminaMax, S.stamina + CONFIG.staminaRegen * dt * (moving ? 0.7 : 1));
  if (S.stamina <= 1) S.exhausted = true;
  if (S.exhausted) { if (S.stamina > 25) S.exhausted = false; else if (S.sprinting) { speed /= CONFIG.sprintMul; S.sprinting = false; } }

  // Arbeiten (E halten an Aufgabe oder Geist): stehen bleiben
  S.working = S.team === 'hider' && input.actHeld && !!S.workTarget;
  if (S.working) { S.sprinting = false; S.prop = null; }
  const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw);
  const still = frozen || S.working;
  S.me.vel[0] = still ? 0 : (cy * mx - sy * mz) * speed;
  S.me.vel[2] = still ? 0 : (-sy * mx - cy * mz) * speed;
  if (input.jump && S.me.onGround && !frozen) S.me.vel[1] = CONFIG.jumpSpeed;

  const h = myHeight();
  const steps = Math.ceil(dt / 0.02);
  for (let i = 0; i < steps; i++) moveBody(S.world, S.me, dt / steps, HUMAN.radius, h);

  // Items: Mausrad wählt, Rechtsklick / Mausrad-Klick / Q setzt ein, 1-2-3 direkt
  if (input.wheel && S.items.length) {
    S.itemSel = ((S.itemSel + Math.sign(input.wheel)) % S.items.length + S.items.length) % S.items.length;
    renderItems();
    showMsg(`${ITEMS[S.items[S.itemSel]].icon} ${ITEMS[S.items[S.itemSel]].name} gewählt – Rechtsklick zum Einsetzen`, false, 1400);
  }
  if (input.useSel) useItem(S.itemSel);
  if (input.item >= 0) useItem(input.item);

  if (S.team === 'hider') {
    if (input.lock && S.prop) { S.rotLock = !S.rotLock; showMsg(S.rotLock ? '🔒 Drehung gesperrt' : '🔓 Drehung frei'); $('btnLock').textContent = S.rotLock ? '🔒' : '🔓'; }
    if (!S.rotLock) S.propYaw = S.yaw;
    S.workTarget = findWorkTarget();
    S.transformTarget = S.workTarget ? null : findTransformTarget();
    if (input.act && !S.workTarget && S.transformTarget && now - S.lastTransform > CONFIG.transformCooldown * 1000) {
      S.prop = S.transformTarget;
      S.lastTransform = now;
      send('transform', { type: S.prop });
      sfx.transform();
      showMsg(`Du bist jetzt: ${PROPS[S.prop].name}`);
    }
  }
  if (S.team === 'seeker') {
    if (input.view) { S.tpv = !S.tpv; store.set('tj-tpv', S.tpv ? '1' : '0'); showMsg(S.tpv ? '🎥 Ansicht von hinten' : '🎯 Ich-Ansicht'); }
    if (input.fire) tryShoot(now);
  }

  // Kamera
  if (S.team === 'seeker' && !S.tpv) {
    camera.position.set(S.me.pos[0], S.me.pos[1] + HUMAN.eye, S.me.pos[2]);
    camera.rotation.set(S.pitch, S.yaw, 0);
    gun.visible = true;
    S.recoil = Math.max(0, S.recoil - dt * 10);
    const bob = S.me.onGround ? Math.sin(now / (S.sprinting ? 85 : 130)) * Math.min(1, Math.hypot(S.me.vel[0], S.me.vel[2]) / 5) : 0;
    gun.position.set(0.16 + bob * 0.006, -0.15 + S.recoil * 0.008 + Math.abs(bob) * 0.006 - (S.sprinting ? 0.03 : 0), -0.3 + S.recoil * 0.03);
    gun.rotation.set(S.recoil * 0.12 + (S.sprinting ? 0.25 : 0), S.sprinting ? 0.35 : 0, 0);
    setSelf(null);
  } else {
    // Third Person: nah über der Schulter
    gun.visible = false;
    S.recoil = Math.max(0, S.recoil - dt * 10);
    const human = S.team === 'seeker' || !S.prop || active('disguise');
    const pivot = tmpV.set(S.me.pos[0], S.me.pos[1] + (human ? 1.55 : Math.max(0.8, h * 0.85)), S.me.pos[2]);
    const shoulder = human ? 0.42 : 0;
    pivot.x += cy * shoulder; pivot.z -= sy * shoulder;
    const cp = Math.cos(S.pitch);
    const dir = [-sy * cp, Math.sin(S.pitch), -cy * cp];
    let dist = human ? 2.0 : 2.0 + h * 0.45;
    const r = raycastWorld(S.world, pivot.toArray(), dir.map(v => -v), dist);
    if (r.t < dist) dist = Math.max(0.3, r.t - 0.25);
    camera.position.set(pivot.x - dir[0] * dist, pivot.y - dir[1] * dist, pivot.z - dir[2] * dist);
    camera.rotation.set(S.pitch, S.yaw, 0);
    const key = S.team === 'seeker' ? appearanceKey('seeker', null, false, S.char) : appearanceKey('hider', S.prop, active('disguise'), S.char, S.myDc);
    setSelf(key);
    const m = S.self.model;
    m.position.set(S.me.pos[0], S.me.pos[1], S.me.pos[2]);
    m.rotation.y = S.self.key.startsWith('prop:') ? S.propYaw : S.yaw;
    animateHuman(m, Math.hypot(S.me.vel[0], S.me.vel[2]), dt);
  }
}

function spectate(dt) {
  S.yaw -= input.lookX;
  S.pitch = Math.max(-1.5, Math.min(1.5, S.pitch - input.lookY));
  camera.rotation.set(S.pitch, S.yaw, 0);
  const f = forward().clone();
  const right = tmpV.set(Math.cos(S.yaw), 0, -Math.sin(S.yaw));
  const sp = 11 * dt;
  S.spec.addScaledVector(f, input.move.z * sp).addScaledVector(right, input.move.x * sp);
  if (input.up) S.spec.y += sp;
  if (input.down) S.spec.y -= sp;
  const H = S.map.half;
  S.spec.x = Math.max(-H, Math.min(H, S.spec.x));
  S.spec.z = Math.max(-H, Math.min(H, S.spec.z));
  S.spec.y = Math.max(0.5, Math.min(40, S.spec.y));
  camera.position.copy(S.spec);
}

function renderScoreTable(el) {
  if (!S.snap) { el.innerHTML = ''; return; }
  const rows = S.snap.ps.filter(p => p.t !== 'spec').sort((a, b) => (a.t > b.t ? 1 : -1)).map(p =>
    `<tr class="${p.t} ${p.a ? '' : 'dead'}"><td>${esc(p.n)}${p.id === S.id ? ' (du)' : ''}${p.b ? ' 🤖' : ''}</td><td>${p.t === 'seeker' ? 'Sucher' : 'Verstecker'}</td><td>${p.a ? (p.t === 'hider' ? 'versteckt' : 'jagt') : 'gefunden'}</td></tr>`).join('');
  const html = `<table><tr><th>Name</th><th>Team</th><th>Status</th></tr>${rows}</table>`;
  if (el.innerHTML !== html) el.innerHTML = html;
}

let lastHud = 0;
function updateHud(now) {
  if (now - lastHud < 100) return;
  lastHud = now;
  const hiding = S.phase === 'hide';
  $('phaseLabel').textContent = hiding ? 'VERSTECKPHASE' : 'JAGD';
  $('phaseLabel').style.color = hiding ? '#7fffd4' : '#ff8a7a';
  $('timer').textContent = fmt(hiding ? S.hideLeft : S.timeLeft);
  if (S.snap) {
    const hs = S.snap.ps.filter(p => p.t === 'hider'), ss = S.snap.ps.filter(p => p.t === 'seeker');
    const qd = (S.snap.qs || []).filter(q => q[2]).length, qn = (S.snap.qs || []).length;
    $('counts').textContent = `🎭 ${hs.filter(p => p.a).length}/${hs.length} versteckt · 🔫 ${ss.length} Sucher` + (qn ? ` · 🛠 ${qd}/${qn} Aufgaben${qd < S.questsNeed ? ` (mind. ${S.questsNeed})` : ' ✔'}` : '');
  }
  $('nextItem').textContent = S.nextItem >= 0 ? `Nächstes Item in ${fmt(S.nextItem)}` : '';
  const blind = S.team === 'seeker' && S.alive && hiding;
  $('blind').classList.toggle('hidden', !blind);
  if (blind) $('blindTimer').textContent = fmt(S.hideLeft);

  if (S.team === 'hider' && S.alive) {
    $('hpFill').style.width = `${(S.hp / CONFIG.maxHp) * 100}%`;
    $('hpFill').style.background = S.hp > 50 ? 'linear-gradient(90deg,#2ecc71,#7bed9f)' : S.hp > 25 ? 'linear-gradient(90deg,#f39c12,#f7c46c)' : 'linear-gradient(90deg,#e74c3c,#ff7f6e)';
    $('hpText').textContent = S.hp;
  }
  if (S.team === 'seeker') {
    const a = ammoLeft();
    $('ammoText').textContent = active('ammo') ? '∞' : a;
    $('ammoBox').classList.toggle('empty', a === 0 && !active('ammo'));
  }
  const eff = Object.entries(S.effects).filter(([, v]) => v > now)
    .map(([k, v]) => `<div class="eff">${ITEMS[k].icon} ${ITEMS[k].name} ${Math.ceil((v - now) / 1000)}s</div>`).join('');
  $('effects').innerHTML = eff;
  $('staminaFill').style.width = `${(S.stamina / CONFIG.staminaMax) * 100}%`;
  $('staminaBar').classList.toggle('low', !!S.exhausted);
  const wt = S.workTarget;
  $('workBox').classList.toggle('hidden', !wt);
  if (wt) {
    $('workLabel').textContent = (wt.kind === 'revive' ? `💚 ${wt.name} zurückholen` : `${QUESTS[wt.type].icon} ${QUESTS[wt.type].name}`) +
      (S.working ? ` … ${Math.floor(wt.prog * 100)}%` : ` – ${isTouch ? '🔧 gedrückt halten' : 'E gedrückt halten'}`);
    $('workFill').style.width = `${wt.prog * 100}%`;
  }
  $('btnAct').textContent = wt ? '🔧' : '🎭';
  let hint = '';
  if (wt) hint = '';
  else if (S.team === 'hider' && S.alive && S.transformTarget && S.transformTarget !== S.prop) {
    hint = `${isTouch ? '🎭' : '[E]'} Verwandeln in: ${PROPS[S.transformTarget].name}`;
  } else if (S.team === 'hider' && S.alive && !S.prop) {
    hint = S.phase === 'seek' && S.quests.length ? 'Verwandle dich in ein Objekt – oder erledige Aufgaben bei den gelben Lichtsäulen' : 'Ziel auf ein Objekt in deiner Nähe, um dich zu verwandeln';
  } else if (!S.alive && S.screen === 'game') {
    hint = isTouch ? 'Zuschauer: frei herumfliegen' : 'Zuschauer: WASD fliegen · Leertaste hoch · Shift runter';
  }
  if ($('hint').textContent !== hint) $('hint').textContent = hint;

  // Punktestand
  const showScore = input.score && S.snap;
  $('score').classList.toggle('hidden', !showScore);
  if (showScore) renderScoreTable($('scoreBody'));
  if (!$('pause').classList.contains('hidden')) renderScoreTable($('pauseScore'));
}

let fpsFrames = 0, fpsTime = performance.now();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, clock.getDelta());
  const now = performance.now();

  if (S.screen === 'game' && S.world) {
    if (S.alive) controlPlayer(dt, now);
    else { spectate(dt); gun.visible = false; }
    if (S.alive && now - S.lastSend > 1000 / CONFIG.netRate && (S.phase === 'hide' || S.phase === 'seek')) {
      S.lastSend = now;
      send('st', { p: S.me.pos, y: S.yaw, pi: S.pitch, py: S.propYaw, tp: S.tp, w: S.working ? 1 : 0, s: S.sprinting ? 1 : 0 });
    }
    if (input.menu) { S.paused = !S.paused; updateClickOverlay(); }
    updateOthers(dt);
    updateQuestVisuals(now);
    updateHud(now);
  } else if (S.screen === 'end') {
    updateOthers(dt);
  } else {
    // Lobby: Kamera kreist über der Map
    S.orbit += dt * 0.08;
    const H = S.map.half;
    camera.position.set(Math.cos(S.orbit) * H * 1.05, H * 0.75, Math.sin(S.orbit) * H * 1.05);
    camera.lookAt(0, 0, 0);
    gun.visible = false;
  }
  if (S.mapGroup?.userData.spawnRing) S.mapGroup.userData.spawnRing.material.opacity = 0.6 + 0.3 * Math.sin(now / 300);
  updateTracers(dt);
  consumeInput();
  windUniform.value = now / 1000;
  followShadow();
  if (composer) composer.render(); else renderer.render(scene, camera);
  updateDynamicResolution(now);
  fpsFrames++;
  if (now - fpsTime > 1000) { $('fps').textContent = `${Math.round(fpsFrames * 1000 / (now - fpsTime))} FPS · Grafik ${QUALITY === 'auto' ? 'Auto/' : ''}${Q.label}${dynScale < 0.99 ? ` · Auflösung ${Math.round(dynScale * 100)}%` : ''}`; fpsFrames = 0; fpsTime = now; }
}

initInput(canvas);
setScreen('menu');
frame();
{
  const auto = session.get('tj-autojoin');
  session.remove('tj-autojoin');
  if (auto === 'online' && ONLINE_AVAILABLE) startMode('online');
  else if (auto === 'offline') startMode('offline');
}

// Für Tests im Browser
window.__tj = S;
S.net = () => socket;
S.gl = renderer;
