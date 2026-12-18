// Gamble - Try not to Handle
// 3D physically simulated dice. Three.js for rendering, Cannon-es for physics.
//
// SETUP: see README.md for the vendor/ file layout.
// The die model lives in ./models/D6.glb.

export const VERSION = '0.7.0';
const $ = (id) => document.getElementById(id);

// ---------- Theme, menu, modals, toast (work even if Three.js/Cannon-es fail to load) ----------
const root = document.documentElement;
function applyTheme(t) {
  root.dataset.theme = t;
  $('themeLabel').textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
  document.querySelector('meta[name="theme-color"]').content = t === 'dark' ? '#131313' : '#f4f4f2';
}
let savedTheme = 'dark';
try { savedTheme = localStorage.getItem('gamble-theme') || 'dark'; } catch (e) { /* private mode */ }
applyTheme(savedTheme);

const menu = $('menu');
function closeMenu() { menu.hidden = true; }
$('menuBtn').onclick = (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; };
document.addEventListener('click', (e) => { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });

$('themeItem').onclick = () => {
  const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('gamble-theme', t); } catch (e) { /* private mode */ }
  applyTheme(t);
  closeMenu();
};

function openModal(id) { closeMenu(); $(id).hidden = false; }
function closeModal(el) { el.hidden = true; }
function openModals() { return [...document.querySelectorAll('.modal-bg')].filter((m) => !m.hidden); }
document.querySelectorAll('.modal-bg').forEach((bg) => {
  bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) closeModal(bg); });
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { const m = openModals(); if (m.length) closeModal(m[m.length - 1]); else closeMenu(); }
});
$('helpItem').onclick = () => openModal('helpModal');
$('aboutItem').onclick = () => { $('aboutVersion').textContent = VERSION; openModal('aboutModal'); };

let toastTimer = 0;
function toast(msg, ms = 3600) {
  const t = $('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}

$('fullscreenBtn').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else root.requestFullscreen?.().catch(() => toast('Fullscreen is not available here.'));
};

// The brand goes back to the top of the page (the tray and the Throw button).
function goHome() { window.scrollTo({ top: 0, behavior: 'smooth' }); }
$('brand').onclick = goHome;
$('brand').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goHome(); } };

// ---------- Offline support and updates ----------
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  // A new version took over while this page runs: offer to reload (a roll may be going on).
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) $('updateBar').hidden = false;
  });
  $('updateReload').onclick = () => location.reload();
  $('updateLater').onclick = () => { $('updateBar').hidden = true; };
}

// ---------- Constants ----------
const DIE_HALF = 0.5;          // half-extent of a die in world units
const MAX_DICE = 20;
const MIN_TRAY_SIZE = 6;       // inner floor size for up to 5 dice; grows with more
// Tray size for n dice: about the same floor area per die as 5 dice on 6 × 6, in steps of half a unit.
function traySizeFor(n) { return Math.max(MIN_TRAY_SIZE, Math.round(Math.sqrt(n) * 2.4 * 2) / 2); }
let traySize = MIN_TRAY_SIZE;
const COMPACT_RESULT_FROM = 7; // from this many dice the tray shows counts per number instead of every die
const WALL_HEIGHT = 1.4;
const SETTLE_LIN_THRESHOLD = 0.05;
const SETTLE_ANG_THRESHOLD = 0.05;
const SETTLE_FRAMES_REQUIRED = 40;
const GRID_SPACING = 1.3;      // >1 die-width apart, guarantees no overlap
const OUT_OF_BOUNDS_Y = -3;
const FLAT_DOT = 0.9;          // top face must point this close to straight up (~25°), else the die is stuck
const AUTO_SHAKE_MS = 4000;    // a stuck die gets a shake by itself after this long
const SHAKE_COOLDOWN_MS = 500;
const SHAKE_VISUAL_MS = 420;
const STACKED_Y = DIE_HALF + 0.35; // a die whose centre is this high lies on top of another one

const SPEED_PRESETS = {
  slow: { timeScale: 0.55, impulseMul: 0.7 },
  normal: { timeScale: 1.0, impulseMul: 1.0 },
  fast: { timeScale: 1.8, impulseMul: 1.4 },
};

// ---------- State ----------
let pipMode = 6;      // 6 = standard 1-6, 3 = doubled 1-3
let diceCount = 1;
let speedKey = 'normal';
let rolling = false;
let paused = false;
let settleStreak = 0;
let lastPhysicalValues = [];
let stuckSince = 0;

// ---------- UI elements ----------
const dieTypeToggle = document.getElementById('dieTypeToggle');
const pipModeToggle = document.getElementById('pipModeToggle');
const pipModeHint = document.getElementById('pipModeHint');
const diceCountRange = document.getElementById('diceCountRange');
const diceCountValue = document.getElementById('diceCountValue');
const diceCountMinus = document.getElementById('diceCountMinus');
const diceCountPlus = document.getElementById('diceCountPlus');
const speedToggle = document.getElementById('speedToggle');
const instantThrowToggle = document.getElementById('instantThrowToggle');
const cameraAnimToggle = document.getElementById('cameraAnimToggle');
const throwBtn = document.getElementById('throwBtn');
const loadingMsg = document.getElementById('loadingMsg');
const hintBanner = document.getElementById('hintBanner');
const resultCard = document.getElementById('resultCard');
const diceValuesEl = document.getElementById('diceValues');
const diceSumEl = document.getElementById('diceSum');
const sceneResult = document.getElementById('sceneResult');
const stackNotice = document.getElementById('stackNotice');
const stackNoticeText = document.getElementById('stackNoticeText');
const stackRerollBtn = document.getElementById('stackRerollBtn');
const canvas = document.getElementById('scene');
const trayWrap = document.querySelector('.tray-wrap');
const statsToggle = document.getElementById('statsToggle');
const statsChev = document.getElementById('statsChev');
const statsBody = document.getElementById('statsBody');
const statsSummary = document.getElementById('statsSummary');
const statsBars = document.getElementById('statsBars');
const statsResetBtn = document.getElementById('statsResetBtn');

function hideResults() {
  resultCard.style.display = 'none';
  sceneResult.hidden = true;
  stackNotice.hidden = true;
}

let hintTimer = null;
function showHint(text, duration = 3000) {
  hintBanner.textContent = text;
  hintBanner.style.display = 'block';
  hintBanner.style.opacity = '1';
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    hintBanner.style.opacity = '0';
    setTimeout(() => { hintBanner.style.display = 'none'; }, 250);
  }, duration);
}

dieTypeToggle.addEventListener('click', () => {
  // Only D6 exists for now; kept as a no-op hook for future die types.
});

pipModeToggle.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn) return;
  pipModeToggle.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  pipMode = parseInt(btn.dataset.mode, 10);
  pipModeHint.textContent = pipMode === 6
    ? 'Standard die: each number 1–6 appears once.'
    : 'Each number 1–3 appears twice (physical roll shown in parentheses).';
  if (lastPhysicalValues.length && window.gambleRenderResults) window.gambleRenderResults(lastPhysicalValues);
});

function showDiceCount() {
  diceCountRange.value = diceCount;
  diceCountValue.textContent = diceCount;
  diceCountMinus.disabled = diceCount <= 1;
  diceCountPlus.disabled = diceCount >= MAX_DICE;
}
function changeDiceCount(n) {
  n = Math.min(MAX_DICE, Math.max(1, n));
  if (rolling || n === diceCount) { showDiceCount(); return; }
  diceCount = n;
  showDiceCount();
  if (window.gambleSetDiceCount) window.gambleSetDiceCount(diceCount);
  hideResults();
  lastPhysicalValues = [];
}
diceCountRange.addEventListener('input', () => changeDiceCount(parseInt(diceCountRange.value, 10)));
diceCountMinus.addEventListener('click', () => changeDiceCount(diceCount - 1));
diceCountPlus.addEventListener('click', () => changeDiceCount(diceCount + 1));
showDiceCount();

speedToggle.addEventListener('click', (e) => {
  const btn = e.target.closest('.seg-btn');
  if (!btn || rolling) return;
  speedToggle.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  speedKey = btn.dataset.speed;
});

// ---------- Statistics (persisted in localStorage, independent of 3D load) ----------
const STATS_KEY = 'gamble-stats';
function loadStats() {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) { /* ignore corrupt data */ }
  return { totalThrows: 0, totalDice: 0, counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 } };
}
let statsData = loadStats();

function saveStats() {
  localStorage.setItem(STATS_KEY, JSON.stringify(statsData));
}

let lastRecorded = null; // values of the last throw counted, so a stacked throw can be taken back
function recordStats(physicalValues) {
  statsData.totalThrows += 1;
  statsData.totalDice += physicalValues.length;
  physicalValues.forEach((v) => { statsData.counts[v] = (statsData.counts[v] || 0) + 1; });
  lastRecorded = physicalValues.slice();
  saveStats();
  renderStats();
}
function unrecordLastStats() {
  if (!lastRecorded) return;
  statsData.totalThrows = Math.max(0, statsData.totalThrows - 1);
  statsData.totalDice = Math.max(0, statsData.totalDice - lastRecorded.length);
  lastRecorded.forEach((v) => { statsData.counts[v] = Math.max(0, (statsData.counts[v] || 0) - 1); });
  lastRecorded = null;
  saveStats();
  renderStats();
}

function renderStats() {
  const max = Math.max(1, ...Object.values(statsData.counts));
  statsBars.innerHTML = '';
  for (let v = 1; v <= 6; v++) {
    const count = statsData.counts[v] || 0;
    const row = document.createElement('div');
    row.className = 'stat-row';
    row.innerHTML = `
      <span class="stat-label">${v}</span>
      <span class="stat-track"><span class="stat-fill" style="width:${(count / max) * 100}%"></span></span>
      <span class="stat-count">${count}</span>
    `;
    statsBars.appendChild(row);
  }
  statsSummary.textContent = statsData.totalDice > 0
    ? `${statsData.totalThrows} throw${statsData.totalThrows === 1 ? '' : 's'} · ${statsData.totalDice} dice rolled in total (physical face distribution, unaffected by pip mode).`
    : 'No rolls yet.';
}
renderStats();

statsToggle.addEventListener('click', () => {
  const open = statsBody.style.display !== 'none';
  statsBody.style.display = open ? 'none' : 'block';
  statsChev.classList.toggle('open', !open);
});

statsResetBtn.addEventListener('click', () => {
  if (!confirm('Reset all statistics? This cannot be undone.')) return;
  statsData = { totalThrows: 0, totalDice: 0, counts: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 } };
  lastRecorded = null;
  saveStats();
  renderStats();
});

// ---------- Warn before an accidental reload/navigation ----------
window.addEventListener('beforeunload', (e) => {
  if (statsData.totalThrows > 0) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// ---------- Shared grid layout (guarantees dice never spawn overlapping) ----------
function gridSlot(index, total) {
  const cols = Math.ceil(Math.sqrt(total));
  const offset = (cols - 1) / 2;
  const row = Math.floor(index / cols);
  const col = index % cols;
  return { x: (col - offset) * GRID_SPACING, z: (row - offset) * GRID_SPACING };
}

// ---------- 3D boot (Three.js + Cannon-es), loaded dynamically ----------
async function boot() {
  let THREE, GLTFLoader, CANNON;
  try {
    const [threeMod, loaderMod, cannonMod] = await Promise.all([
      import('./vendor/three.module.js'),
      import('./vendor/GLTFLoader.js'),
      import('./vendor/cannon-es.js'),
    ]);
    THREE = threeMod;
    GLTFLoader = loaderMod.GLTFLoader;
    CANNON = cannonMod;
  } catch (err) {
    console.error('Failed to load Three.js/Cannon-es from ./vendor/:', err);
    loadingMsg.textContent = 'Could not load the 3D engine from ./vendor/ — check that all 4 files (three.module.js, GLTFLoader.js, BufferGeometryUtils.js, cannon-es.js) are present, then reload.';
    return;
  }

  // Local-axis -> pip value, measured directly from the D6.glb geometry
  // (opposite faces sum to 7, as on a real die).
  const FACE_MAP = [
    { axis: new THREE.Vector3(1, 0, 0), value: 3 },
    { axis: new THREE.Vector3(-1, 0, 0), value: 4 },
    { axis: new THREE.Vector3(0, 1, 0), value: 2 },
    { axis: new THREE.Vector3(0, -1, 0), value: 5 },
    { axis: new THREE.Vector3(0, 0, 1), value: 6 },
    { axis: new THREE.Vector3(0, 0, -1), value: 1 },
  ];
  const WORLD_UP = new THREE.Vector3(0, 1, 0);

  // ---------- Three.js setup ----------
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x184a30);

  // Overview of the whole tray; moves out as the tray grows.
  function defaultCamPos() { return new THREE.Vector3(0, 7.2, 6.4).multiplyScalar(traySize / MIN_TRAY_SIZE); }
  const DEFAULT_LOOK = new THREE.Vector3(0, 0, 0);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.copy(defaultCamPos());
  let lookTarget = DEFAULT_LOOK.clone();
  camera.lookAt(lookTarget);

  // Simple camera tween: { fromPos, toPos, fromLook, toLook, start, duration }
  let camAnim = null;
  function animateCameraTo(toPos, toLook, duration) {
    camAnim = {
      fromPos: camera.position.clone(),
      toPos: toPos.clone(),
      fromLook: lookTarget.clone(),
      toLook: toLook.clone(),
      start: performance.now(),
      duration,
    };
  }
  function updateCameraAnim() {
    if (!camAnim) return;
    const t = Math.min(1, (performance.now() - camAnim.start) / camAnim.duration);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // easeInOutQuad
    camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, eased);
    lookTarget.lerpVectors(camAnim.fromLook, camAnim.toLook, eased);
    camera.lookAt(lookTarget);
    if (t >= 1) camAnim = null;
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
  dirLight.position.set(3, 8, 4);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  scene.add(dirLight);

  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1), // scaled to the tray size in buildTray()
    new THREE.MeshStandardMaterial({ color: 0x1f5a37, roughness: 0.9 })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  // Floor and walls move together when the tray is shaken (visual only; the dice get the kick).
  const trayGroup = new THREE.Group();
  scene.add(trayGroup);
  trayGroup.add(floorMesh);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1c, roughness: 0.8 });
  const wallMeshes = [];
  function addWallMesh(w, h, d, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    trayGroup.add(m);
    wallMeshes.push(m);
  }

  function resize() {
    const size = trayWrap.clientWidth;
    renderer.setSize(size, size, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    camera.aspect = 1;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  // ---------- Cannon-es physics setup ----------
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;

  const dieMaterial = new CANNON.Material('die');
  const groundMaterial = new CANNON.Material('ground');
  world.addContactMaterial(new CANNON.ContactMaterial(dieMaterial, groundMaterial, {
    friction: 0.45, restitution: 0.25,
  }));
  world.addContactMaterial(new CANNON.ContactMaterial(dieMaterial, dieMaterial, {
    friction: 0.3, restitution: 0.35,
  }));

  const floorBody = new CANNON.Body({ mass: 0, material: groundMaterial });
  floorBody.addShape(new CANNON.Plane());
  floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floorBody);

  const wallBodies = [];
  function addWallBody(w, h, d, x, y, z) {
    const body = new CANNON.Body({ mass: 0, material: groundMaterial });
    body.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
    body.position.set(x, y, z);
    world.addBody(body);
    wallBodies.push(body);
  }

  // (Re)builds floor, walls and shadow area for a tray of the given inner size.
  let builtTraySize = 0;
  function buildTray(size) {
    if (size === builtTraySize) return;
    builtTraySize = size;
    wallMeshes.splice(0).forEach((m) => { trayGroup.remove(m); m.geometry.dispose(); });
    wallBodies.splice(0).forEach((b) => world.removeBody(b));
    floorMesh.scale.set(size, size, 1);
    const half = size / 2;
    const walls = [
      [size + 0.3, WALL_HEIGHT, 0.3, 0, WALL_HEIGHT / 2, -half - 0.15],
      [size + 0.3, WALL_HEIGHT, 0.3, 0, WALL_HEIGHT / 2, half + 0.15],
      [0.3, WALL_HEIGHT, size + 0.3, -half - 0.15, WALL_HEIGHT / 2, 0],
      [0.3, WALL_HEIGHT, size + 0.3, half + 0.15, WALL_HEIGHT / 2, 0],
    ];
    walls.forEach((w) => { addWallMesh(...w); addWallBody(...w); });
    const reach = half + 2;
    const sc = dirLight.shadow.camera;
    sc.left = -reach; sc.right = reach; sc.top = reach; sc.bottom = -reach;
    sc.updateProjectionMatrix();
  }
  buildTray(traySize);

  // ---------- Dice pool ----------
  const dicePool = []; // { mesh, body, inScene }

  function createDie(templateMesh) {
    const mesh = templateMesh.clone();
    mesh.scale.setScalar(DIE_HALF); // model spans -1..1, scale to half-extent 0.5
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const body = new CANNON.Body({
      mass: 1,
      material: dieMaterial,
      shape: new CANNON.Box(new CANNON.Vec3(DIE_HALF, DIE_HALF, DIE_HALF)),
      angularDamping: 0.3,
      linearDamping: 0.05,
    });

    return { mesh, body, inScene: false };
  }

  function placeIdle(die, index, total) {
    const slot = gridSlot(index, total || MAX_DICE);
    die.body.position.set(slot.x, DIE_HALF + 0.02, slot.z);
    die.body.velocity.set(0, 0, 0);
    die.body.angularVelocity.set(0, 0, 0);
    const q = new CANNON.Quaternion();
    q.setFromEuler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    die.body.quaternion.copy(q);
    die.body.sleep();
  }

  function setDiceCount(n) {
    traySize = traySizeFor(n);
    buildTray(traySize);
    for (let i = 0; i < MAX_DICE; i++) {
      const die = dicePool[i];
      if (!die) continue;
      const shouldShow = i < n;
      if (shouldShow && !die.inScene) {
        scene.add(die.mesh);
        world.addBody(die.body);
        die.inScene = true;
        placeIdle(die, i, n);
      } else if (shouldShow) {
        placeIdle(die, i, n); // regrid the dice that were already there, for the new tray
      } else if (die.inScene) {
        scene.remove(die.mesh);
        world.removeBody(die.body);
        die.inScene = false;
      }
    }
    animateCameraTo(defaultCamPos(), DEFAULT_LOOK, 450);
  }
  window.gambleSetDiceCount = setDiceCount;

  // Launches (or re-launches, for out-of-bounds recovery) a single die.
  function launchDie(die, index, total) {
    const preset = SPEED_PRESETS[speedKey];
    const slot = gridSlot(index, total);
    die.body.wakeUp();
    die.body.position.set(
      slot.x + (Math.random() - 0.5) * 0.2,
      2.0 + (index % 3) * 0.35 + Math.random() * 0.3, // the grid keeps them apart; a little height variety
      slot.z + (Math.random() - 0.5) * 0.2
    );
    const q = new CANNON.Quaternion();
    q.setFromEuler(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2);
    die.body.quaternion.copy(q);
    die.body.velocity.set(
      (Math.random() - 0.5) * 2.5 * preset.impulseMul,
      -2 * preset.impulseMul,
      (Math.random() - 0.5) * 2.5 * preset.impulseMul
    );
    die.body.angularVelocity.set(
      (Math.random() - 0.5) * 18 * preset.impulseMul,
      (Math.random() - 0.5) * 18 * preset.impulseMul,
      (Math.random() - 0.5) * 18 * preset.impulseMul
    );
  }

  // Builds a quaternion that shows `value` face-up, with a random spin
  // around the vertical axis so repeated instant rolls don't look identical.
  function quaternionForValue(value) {
    const entry = FACE_MAP.find((f) => f.value === value);
    const localAxis = entry.axis.clone().normalize();
    const align = new THREE.Quaternion().setFromUnitVectors(localAxis, WORLD_UP);
    const spin = new THREE.Quaternion().setFromAxisAngle(WORLD_UP, Math.random() * Math.PI * 2);
    return spin.multiply(align);
  }

  // ---------- Load model ----------
  const loader = new GLTFLoader();
  loader.load('./models/D6.glb', (gltf) => {
    let templateMesh = null;
    gltf.scene.traverse((child) => {
      if (child.isMesh && !templateMesh) templateMesh = child;
    });
    if (!templateMesh) {
      loadingMsg.textContent = 'Could not find a mesh inside D6.glb.';
      return;
    }
    for (let i = 0; i < MAX_DICE; i++) {
      dicePool.push(createDie(templateMesh));
    }
    setDiceCount(diceCount);
    resize();
    loadingMsg.style.display = 'none';
    throwBtn.disabled = false;
    animate();
  }, undefined, (err) => {
    console.error(err);
    loadingMsg.textContent = 'Failed to load models/D6.glb — check that the file is committed at exactly that path (case-sensitive) and reload.';
  });

  // ---------- Face-up detection ----------
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  // Returns the face pointing up and how straight up it points (1 = lying flat).
  function getTop(cannonQuaternion) {
    q.set(cannonQuaternion.x, cannonQuaternion.y, cannonQuaternion.z, cannonQuaternion.w);
    let best = FACE_MAP[0].value;
    let bestDot = -Infinity;
    for (const f of FACE_MAP) {
      v.copy(f.axis).applyQuaternion(q);
      if (v.y > bestDot) { bestDot = v.y; best = f.value; }
    }
    return { value: best, dot: bestDot };
  }
  function getTopValue(cannonQuaternion) { return getTop(cannonQuaternion).value; }

  function remap(physicalValue) {
    if (pipMode === 6) return physicalValue;
    return ((physicalValue - 1) % 3) + 1;
  }

  window.gambleRenderResults = function renderResults(physicalValues) {
    diceValuesEl.innerHTML = '';
    let sum = 0;
    physicalValues.forEach((pv) => {
      const logical = remap(pv);
      sum += logical;
      const chip = document.createElement('div');
      chip.className = 'die-value';
      chip.textContent = pipMode === 6 ? `${logical}` : `${logical} (${pv})`;
      diceValuesEl.appendChild(chip);
    });
    // How often each counted number came up (used with many dice).
    const counts = {};
    physicalValues.forEach((pv) => { const l = remap(pv); counts[l] = (counts[l] || 0) + 1; });
    const compact = physicalValues.length >= COMPACT_RESULT_FROM;
    const countText = Object.keys(counts).sort((a, b) => a - b).map((k) => `${counts[k]}× ${k}`).join(' · ');
    diceSumEl.innerHTML = `Sum: <strong>${sum}</strong>${compact ? ` &nbsp;·&nbsp; ${countText}` : ''}`;
    resultCard.style.display = 'block';

    // Same result inside the tray, at the bottom of the scene. With many dice only the
    // count per number, so the result stays one short line and the dice stay visible.
    sceneResult.innerHTML = '';
    if (compact) {
      Object.keys(counts).sort((a, b) => a - b).forEach((k) => {
        const chip = document.createElement('span');
        chip.className = 'sr-die sr-count';
        chip.textContent = k;
        const small = document.createElement('small');
        small.textContent = `×${counts[k]}`;
        chip.appendChild(small);
        sceneResult.appendChild(chip);
      });
    } else {
      physicalValues.forEach((pv) => {
        const chip = document.createElement('span');
        chip.className = 'sr-die';
        chip.textContent = `${remap(pv)}`;
        if (pipMode !== 6) {
          const small = document.createElement('small');
          small.textContent = `(${pv})`;
          chip.appendChild(small);
        }
        sceneResult.appendChild(chip);
      });
    }
    if (physicalValues.length > 1) {
      const total = document.createElement('span');
      total.className = 'sr-sum';
      total.textContent = `= ${sum}`;
      sceneResult.appendChild(total);
    }
    sceneResult.hidden = false;
  };

  // Top-down view over the dice, high enough that every die is in view.
  // The view is shifted a little so the dice sit above the result shown at the bottom of the tray.
  const TAN_HALF_FOV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  function moveCameraOverDice(activeDice) {
    if (!cameraAnimToggle.checked) return;
    const centroid = new THREE.Vector3();
    activeDice.forEach((die) => centroid.add(die.body.position));
    centroid.divideScalar(activeDice.length);
    let reach = 0; // farthest die from the centre along x or z
    activeDice.forEach((die) => {
      reach = Math.max(reach, Math.abs(die.body.position.x - centroid.x), Math.abs(die.body.position.z - centroid.z));
    });
    reach += 0.8; // half a die across its diagonal, plus a margin
    const look = new THREE.Vector3(centroid.x, 0, centroid.z + reach * 0.2);
    // Half the visible width at the dice tops (y = 1) must cover 1.25 x reach.
    const height = Math.max(3.4, (reach * 1.25) / TAN_HALF_FOV + 2 * DIE_HALF);
    const target = new THREE.Vector3(look.x, height, look.z + 0.01);
    animateCameraTo(target, look, 1100);
  }

  function finishRoll(activeDice) {
    rolling = false;
    paused = false;
    throwBtn.textContent = 'Throw';
    throwBtn.disabled = false;
    lastPhysicalValues = activeDice.map((die) => getTopValue(die.body.quaternion));
    window.gambleRenderResults(lastPhysicalValues);
    recordStats(lastPhysicalValues);
    moveCameraOverDice(activeDice);

    // Dice lying flat on top of others were counted, but say so and offer a new throw.
    const stacked = activeDice.filter((die) => die.body.position.y > STACKED_Y).length;
    if (stacked) {
      stackNoticeText.textContent = stacked === 1
        ? 'A die lies on top of another one — its top number was counted.'
        : `${stacked} dice lie on top of others — their top numbers were counted.`;
      stackNotice.hidden = false;
    }
  }

  // ---------- Throw / Cancel / Instant roll ----------
  function startPhysicalThrow() {
    rolling = true;
    paused = false;
    settleStreak = 0;
    stuckSince = 0;
    throwBtn.textContent = 'Abort';
    hideResults();
    animateCameraTo(defaultCamPos(), DEFAULT_LOOK, 450);

    const activeDice = dicePool.slice(0, diceCount);
    activeDice.forEach((die, i) => launchDie(die, i, diceCount));
  }

  function doInstantThrow() {
    hideResults();
    const activeDice = dicePool.slice(0, diceCount);
    const values = activeDice.map(() => Math.floor(Math.random() * 6) + 1);
    activeDice.forEach((die, i) => {
      const slot = gridSlot(i, diceCount);
      die.body.position.set(slot.x, DIE_HALF + 0.02, slot.z);
      die.body.velocity.set(0, 0, 0);
      die.body.angularVelocity.set(0, 0, 0);
      const threeQ = quaternionForValue(values[i]);
      die.body.quaternion.set(threeQ.x, threeQ.y, threeQ.z, threeQ.w);
      die.body.sleep();
    });
    lastPhysicalValues = values;
    window.gambleRenderResults(values);
    recordStats(values);
    moveCameraOverDice(activeDice);
  }

  function requestAbort() {
    paused = true;
    const reallyAbort = confirm('Really cancel this throw?');
    if (reallyAbort) {
      const activeDice = dicePool.slice(0, diceCount);
      activeDice.forEach((die, i) => placeIdle(die, i, diceCount));
      rolling = false;
      paused = false;
      settleStreak = 0;
      throwBtn.textContent = 'Throw';
      hideResults();
    } else {
      paused = false;
    }
  }

  // ---------- Shaking the tray (unsticks dice leaning on a wall or another die) ----------
  let lastShakeAt = 0;
  let shakeVisualStart = 0;
  // A jolt of the tray floor. It does not roll the dice again: each die hops a little and slides
  // away from its neighbours and from the walls, without spin, so a die that lies flat keeps its
  // number; a leaning die loses its support and falls flat. The automatic shake for a stuck die
  // only nudges the stuck dice.
  const SPREAD_RANGE = 1.8;   // dice closer than this (centre to centre) push each other apart
  const WALL_RANGE = 1.1;     // dice closer than this to a wall are pushed away from it
  const SPREAD_SPEED = 2.4;
  const MAX_SLIDE = 2.6;
  function shakeTray(onlyDice) {
    if (!rolling || paused) return;
    const now = performance.now();
    if (now - lastShakeAt < SHAKE_COOLDOWN_MS) return;
    lastShakeAt = now;
    shakeVisualStart = now;
    settleStreak = 0;
    stuckSince = 0;
    const all = dicePool.slice(0, diceCount);
    const inner = traySize / 2 - DIE_HALF; // farthest a die centre can be from the middle
    const kicks = (onlyDice || all).map((die) => {
      const p = die.body.position;
      let px = 0;
      let pz = 0;
      all.forEach((other) => {
        if (other === die) return;
        let dx = p.x - other.body.position.x;
        let dz = p.z - other.body.position.z;
        let d = Math.hypot(dx, dz);
        if (d >= SPREAD_RANGE) return;
        if (d < 0.05) { const a = Math.random() * Math.PI * 2; dx = Math.cos(a); dz = Math.sin(a); d = 1; } // exactly on top
        else { dx /= d; dz /= d; }
        px += dx * (SPREAD_RANGE - d);
        pz += dz * (SPREAD_RANGE - d);
      });
      px -= Math.max(0, p.x - (inner - WALL_RANGE)) - Math.max(0, -(inner - WALL_RANGE) - p.x);
      pz -= Math.max(0, p.z - (inner - WALL_RANGE)) - Math.max(0, -(inner - WALL_RANGE) - p.z);
      let vx = px * SPREAD_SPEED;
      let vz = pz * SPREAD_SPEED;
      const speed = Math.hypot(vx, vz);
      if (speed > MAX_SLIDE) { vx *= MAX_SLIDE / speed; vz *= MAX_SLIDE / speed; }
      const leaning = getTop(die.body.quaternion).dot < FLAT_DOT || p.y > STACKED_Y;
      return { die, vx, vz, leaning };
    });
    // Apply after measuring, so every die is pushed from where the dice were before the jolt.
    kicks.forEach(({ die, vx, vz, leaning }) => {
      const b = die.body;
      b.wakeUp();
      b.velocity.set(vx, leaning ? 1.8 : 1.1, vz);
      if (leaning) {
        b.angularVelocity.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2);
      } else {
        b.angularVelocity.set(0, 0, 0);
      }
    });
    if (!onlyDice) navigator.vibrate?.(40);
  }
  function updateShakeVisual() {
    if (!shakeVisualStart) return;
    const t = (performance.now() - shakeVisualStart) / SHAKE_VISUAL_MS;
    if (t >= 1) { trayGroup.position.set(0, 0, 0); shakeVisualStart = 0; return; }
    const amp = 0.07 * (1 - t);
    trayGroup.position.set(Math.sin(t * 38) * amp, 0, Math.cos(t * 31) * amp);
  }

  // A tap or click on the rim: the outer band of the tray picture, or a wall.
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const RIM_BAND = 0.12;
  function isRimHit(e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    if (x < RIM_BAND || x > 1 - RIM_BAND || y < RIM_BAND || y > 1 - RIM_BAND) return true;
    ndc.set(x * 2 - 1, -(y * 2 - 1));
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObjects(wallMeshes, false).length > 0;
  }
  canvas.addEventListener('click', (e) => { if (isRimHit(e)) shakeTray(); });
  canvas.addEventListener('pointermove', (e) => {
    canvas.style.cursor = rolling && e.pointerType === 'mouse' && isRimHit(e) ? 'pointer' : '';
  });

  // Shaking the phone.
  window.addEventListener('devicemotion', (e) => {
    const a = e.acceleration;
    let strength;
    if (a && a.x != null) strength = Math.hypot(a.x, a.y, a.z);
    else {
      const g = e.accelerationIncludingGravity;
      if (!g || g.x == null) return;
      strength = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81);
    }
    if (strength > 13) shakeTray();
  });
  // iOS only reports motion after asking, and only from a tap: ask once, on the first throw.
  let motionAsked = false;
  function askForMotion() {
    if (motionAsked) return;
    motionAsked = true;
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      DeviceMotionEvent.requestPermission().catch(() => {});
    }
  }

  throwBtn.addEventListener('click', () => {
    askForMotion();
    if (rolling) { requestAbort(); return; }
    if (instantThrowToggle.checked) { doInstantThrow(); return; }
    startPhysicalThrow();
  });

  // New throw after dice landed on top of each other: the stacked result leaves the statistics.
  stackRerollBtn.addEventListener('click', () => {
    if (rolling) return;
    unrecordLastStats();
    if (instantThrowToggle.checked) doInstantThrow();
    else startPhysicalThrow();
  });

  // ---------- Animation loop ----------
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    updateCameraAnim();
    updateShakeVisual();

    const activeDice = dicePool.slice(0, diceCount);

    if (!paused) {
      const dt = Math.min(clock.getDelta(), 1 / 30) * SPEED_PRESETS[speedKey].timeScale;
      world.step(1 / 60, dt, 8);

      if (rolling) {
        // Safety net: a die that somehow clears the tray walls gets a fresh
        // re-roll instead of being lost, with a short on-screen notice.
        let anyReset = false;
        activeDice.forEach((die, i) => {
          const p = die.body.position;
          const outXZ = traySize / 2 + 1.5;
          if (Math.abs(p.x) > outXZ || Math.abs(p.z) > outXZ || p.y < OUT_OF_BOUNDS_Y) {
            launchDie(die, i, diceCount);
            anyReset = true;
          }
        });
        if (anyReset) {
          showHint('A die flew off the tray and was reset.');
          settleStreak = 0;
        }

        const allSlow = activeDice.every((die) =>
          die.body.velocity.length() < SETTLE_LIN_THRESHOLD &&
          die.body.angularVelocity.length() < SETTLE_ANG_THRESHOLD
        );
        settleStreak = allSlow ? settleStreak + 1 : 0;
        if (settleStreak >= SETTLE_FRAMES_REQUIRED) {
          // All dice are still. One that leans on a wall or another die has no clear top face:
          // wait for a shake instead of reading a wrong number.
          const stuck = activeDice.filter((die) => getTop(die.body.quaternion).dot < FLAT_DOT);
          if (!stuck.length) {
            finishRoll(activeDice);
          } else if (!stuckSince) {
            stuckSince = performance.now();
            showHint('A die is stuck — tap the rim of the tray or shake your phone.', AUTO_SHAKE_MS);
          } else if (performance.now() - stuckSince > AUTO_SHAKE_MS) {
            shakeTray(stuck);
          }
        }
      }
    } else {
      clock.getDelta(); // keep the clock from jumping once resumed
    }

    activeDice.forEach((die) => {
      die.mesh.position.copy(die.body.position);
      die.mesh.quaternion.copy(die.body.quaternion);
    });

    renderer.render(scene, camera);
  }
}

boot();
