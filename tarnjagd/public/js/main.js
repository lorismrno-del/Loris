// Tarnjagd – Spiel im Browser
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { CONFIG, ITEMS, HUMAN } from '../shared/config.js';
import { MAPS, MAP_BY_ID } from '../shared/maps.js';
import { PROPS, propAABBYaw } from '../shared/props.js';
import { buildWorld, moveBody, raycastWorld, rayAABB, humanAABB } from '../shared/physics.js';
import { input, consumeInput, initInput, isTouch } from './input.js';
import { buildProp, buildHuman, animateHuman, buildGunView, buildMap, makeLabel, windUniform, FX_LAYER, characterThumbs } from './models.js';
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
  clearOthers(); setSelf(null); gun.visible = false;
  S.team = 'spec'; S.alive = false; S.prop = null; S.items = []; S.effects = {};
  if (toMenu) { $('menuError').textContent = ''; setScreen('menu'); }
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
    socket.emit('join', { name: myName(), char: S.char });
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
  $('playerCount').textContent = `(${l.players.length}/${l.maxPlayers})`;
  $('playerList').innerHTML = l.players.map(p =>
    `<li class="${p.id === S.id ? 'me' : ''}"><img class="av" alt="" src="${charThumb(p.char)}"><span class="nm">${esc(p.name)}${p.id === S.id ? ' (du)' : ''}</span><span>${p.bot ? '🤖 COM' : p.id === l.hostId ? '👑 Host' : ''}</span></li>`).join('');
  $('botCount').textContent = l.bots;
  $('botMinus').disabled = !isHost || l.bots <= 0;
  $('botPlus').disabled = !isHost || l.players.length >= l.maxPlayers;
  $('diffSel').disabled = !isHost;
  if ($('diffSel').value !== l.difficulty) $('diffSel').value = l.difficulty;
  $('lobbyTitle').textContent = S.mode === 'offline' ? 'Gegen COM' : 'Lobby';
  const duel = l.mode === 'duel';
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
    : 'Teams werden zufällig verteilt: die Hälfte Sucher, die Hälfte Verstecker.';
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
$('diffSel').innerHTML = Object.entries(DIFFICULTIES).map(([id, d]) => `<option value="${id}">${d.label}</option>`).join('');
$('diffSel').onchange = () => { store.set('tj-diff', $('diffSel').value); send('difficulty', $('diffSel').value); };
const setBots = n => { if (!S.lobby) return; n = Math.max(0, n); if (S.mode === 'offline') store.set('tj-bots', n); send('bots', n); };
$('botMinus').onclick = () => setBots(S.lobby.bots - 1);
$('botPlus').onclick = () => setBots(S.lobby.bots + 1);

for (const sel of document.querySelectorAll('.qualitySel')) {
  sel.innerHTML = QUALITY_LIST.map(q => `<option value="${q.id}" ${q.id === QUALITY ? 'selected' : ''}>${q.label}</option>`).join('');
  sel.onchange = () => setQuality(sel.value, S.joined ? S.mode : '');
}

if (ONLINE_AVAILABLE) fetch('info').then(r => r.json()).then(info => {
  const urls = new Set([location.origin]);
  for (const ip of info.ips) urls.add(`http://${ip}:${info.port}`);
  $('joinInfo').innerHTML = 'Freunde verbinden sich über: ' + [...urls].map(u => `<code>${esc(u)}</code>`).join(' ');
}).catch(() => {});

function resetToLobby() {
  if (!S.joined) return;
  clearOthers();
  setSelf(null);
  gun.visible = false;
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
  showMsg('Du wurdest gefunden! Du schaust jetzt zu.', true, 3500);
}

function showEnd(d) {
  const win = d.winner === 'seeker' ? '🔫 Die Sucher gewinnen!' : '🎭 Die Verstecker gewinnen!';
  $('endTitle').textContent = win;
  const rows = d.players.sort((a, b) => (a.team > b.team ? 1 : -1) || b.kills - a.kills).map(p =>
    `<tr class="${p.team} ${p.alive ? '' : 'dead'}"><td>${esc(p.name)}${p.id === S.id ? ' (du)' : ''}${p.bot ? ' 🤖' : ''}</td><td>${p.team === 'seeker' ? 'Sucher' : 'Verstecker'}</td>` +
    `<td>${p.team === 'seeker' ? p.kills : (p.alive ? 'überlebt ✔' : 'gefunden')}</td><td>${p.team === 'seeker' ? `${p.hits}/${p.shots}` : ''}</td></tr>`).join('');
  const duelLine = d.score && d.score.length >= 2
    ? `<div id="endScore">${d.score.map(x => `<span>${esc(x.name)}</span><b>${x.wins}</b>`).join('<i>:</i>')}</div>` : '';
  $('endBody').innerHTML = duelLine + `<table><tr><th>Name</th><th>Team</th><th>Gefunden / Status</th><th>Treffer</th></tr>${rows}</table>`;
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
    el.className = 'slot' + (it ? ' full' : '') + (isTouch && it && i === S.itemSel ? ' sel' : '');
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
function updateClickOverlay() {
  const show = !isTouch && S.screen === 'game' && document.pointerLockElement !== canvas;
  $('clickToPlay').classList.toggle('hidden', !show);
}
document.addEventListener('pointerlockchange', updateClickOverlay);
$('clickToPlay').addEventListener('click', () => { unlockAudio(); requestLock(); });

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
  const o = camera.position.clone(), d = forward().clone();
  send('shoot', { o: o.toArray(), d: d.toArray() });
  // Lokaler Treffpunkt nur für die Optik
  let { t: best } = raycastWorld(S.world, o.toArray(), d.toArray());
  for (const ot of S.others.values()) {
    const p = ot.data;
    if (!p.a || p.t !== 'hider') continue;
    const b = (p.pr && !p.ef.disguise) ? propAABBYaw(p.pr, ot.pos.x, ot.pos.y, ot.pos.z, p.py) : humanAABB(ot.pos.x, ot.pos.y, ot.pos.z, HUMAN.radius, HUMAN.height);
    const t = rayAABB(o.toArray(), d.toArray(), b.min, b.max, best);
    if (t !== null && t < best) best = t;
  }
  const muzzle = new THREE.Vector3(0, 0.02, -0.62);
  gun.localToWorld(muzzle);
  addTracer(muzzle, o.clone().addScaledVector(d, best));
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

  let speed = S.team === 'seeker' ? CONFIG.seekerSpeed : CONFIG.hiderSpeed;
  if (active('speed')) speed *= 1.6;
  const sy = Math.sin(S.yaw), cy = Math.cos(S.yaw);
  const mx = input.move.x, mz = input.move.z;
  S.me.vel[0] = frozen ? 0 : (cy * mx - sy * mz) * speed;
  S.me.vel[2] = frozen ? 0 : (-sy * mx - cy * mz) * speed;
  if (input.jump && S.me.onGround && !frozen) S.me.vel[1] = CONFIG.jumpSpeed;

  const h = myHeight();
  const steps = Math.ceil(dt / 0.02);
  for (let i = 0; i < steps; i++) moveBody(S.world, S.me, dt / steps, HUMAN.radius, h);

  if (S.team === 'hider') {
    if (input.lock && S.prop) { S.rotLock = !S.rotLock; showMsg(S.rotLock ? '🔒 Drehung gesperrt' : '🔓 Drehung frei'); $('btnLock').textContent = S.rotLock ? '🔒' : '🔓'; }
    if (!S.rotLock) S.propYaw = S.yaw;
    S.transformTarget = findTransformTarget();
    if (input.act && S.transformTarget && now - S.lastTransform > CONFIG.transformCooldown * 1000) {
      S.prop = S.transformTarget;
      S.lastTransform = now;
      send('transform', { type: S.prop });
      sfx.transform();
      showMsg(`Du bist jetzt: ${PROPS[S.prop].name}`);
    }
  }
  if (S.team === 'seeker' && input.fire) tryShoot(now);
  if (input.item >= 0) useItem(input.item);

  // Kamera
  if (S.team === 'seeker') {
    camera.position.set(S.me.pos[0], S.me.pos[1] + HUMAN.eye, S.me.pos[2]);
    camera.rotation.set(S.pitch, S.yaw, 0);
    gun.visible = true;
    S.recoil = Math.max(0, S.recoil - dt * 10);
    gun.position.set(0.16, -0.15 + S.recoil * 0.008, -0.3 + S.recoil * 0.03);
    gun.rotation.x = S.recoil * 0.12;
    setSelf(null);
  } else {
    gun.visible = false;
    const pivot = tmpV.set(S.me.pos[0], S.me.pos[1] + Math.max(0.9, h * 0.85), S.me.pos[2]);
    const cp = Math.cos(S.pitch);
    const dir = [-sy * cp, Math.sin(S.pitch), -cy * cp];
    let dist = 3.4 + h * 0.5;
    const r = raycastWorld(S.world, pivot.toArray(), dir.map(v => -v), dist);
    if (r.t < dist) dist = Math.max(0.3, r.t - 0.25);
    camera.position.set(pivot.x - dir[0] * dist, pivot.y - dir[1] * dist, pivot.z - dir[2] * dist);
    camera.rotation.set(S.pitch, S.yaw, 0);
    setSelf(appearanceKey('hider', S.prop, active('disguise'), S.char, S.myDc));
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
    $('counts').textContent = `🎭 ${hs.filter(p => p.a).length}/${hs.length} versteckt · 🔫 ${ss.length} Sucher`;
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
  let hint = '';
  if (S.team === 'hider' && S.alive && S.transformTarget && S.transformTarget !== S.prop) {
    hint = `${isTouch ? '🎭' : '[E]'} Verwandeln in: ${PROPS[S.transformTarget].name}`;
  } else if (S.team === 'hider' && S.alive && !S.prop) {
    hint = 'Ziel auf ein Objekt in deiner Nähe, um dich zu verwandeln';
  } else if (!S.alive && S.screen === 'game') {
    hint = isTouch ? 'Zuschauer: frei herumfliegen' : 'Zuschauer: WASD fliegen · Leertaste hoch · Shift runter';
  }
  if ($('hint').textContent !== hint) $('hint').textContent = hint;

  // Punktestand
  const showScore = input.score && S.snap;
  $('score').classList.toggle('hidden', !showScore);
  if (showScore) {
    const rows = S.snap.ps.filter(p => p.t !== 'spec').sort((a, b) => (a.t > b.t ? 1 : -1)).map(p =>
      `<tr class="${p.t} ${p.a ? '' : 'dead'}"><td>${esc(p.n)}${p.id === S.id ? ' (du)' : ''}</td><td>${p.t === 'seeker' ? 'Sucher' : 'Verstecker'}</td><td>${p.a ? (p.t === 'hider' ? 'versteckt' : 'jagt') : 'gefunden'}</td></tr>`).join('');
    $('scoreBody').innerHTML = `<table><tr><th>Name</th><th>Team</th><th>Status</th></tr>${rows}</table>`;
  }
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
      send('st', { p: S.me.pos, y: S.yaw, pi: S.pitch, py: S.propYaw, tp: S.tp });
    }
    updateOthers(dt);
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
