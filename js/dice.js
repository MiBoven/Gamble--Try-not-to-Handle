// Gamble — the dice engine: Three.js for rendering, Cannon-es for physics.
// One tray, used by free rolling ('free' mode, 1–20 dice) and by games ('game' mode, 5 dice with
// a strip on the left for the dice that are kept, a frame around tapped dice).
import { t } from './i18n.js';

export const MAX_DICE = 20;
const DIE_HALF = 0.5;          // half-extent of a die in world units
const MIN_TRAY_SIZE = 6;       // inner floor size for up to 5 dice; grows with more
export function traySizeFor(n) { return Math.max(MIN_TRAY_SIZE, Math.round(Math.sqrt(n) * 2.4 * 2) / 2); }
const WALL_HEIGHT = 1.4;
const SETTLE_LIN_THRESHOLD = 0.05;
const SETTLE_ANG_THRESHOLD = 0.05;
const SETTLE_FRAMES_REQUIRED = 40;
const GRID_SPACING = 1.3;      // >1 die-width apart, guarantees no overlap
const OUT_OF_BOUNDS_Y = -3;
const FLAT_DOT = 0.9;          // top face must point this close to straight up (~25°), else the die is stuck
const AUTO_SHAKE_MS = 4000;
const SHAKE_COOLDOWN_MS = 500;
const SHAKE_VISUAL_MS = 420;
const STACKED_Y = DIE_HALF + 0.35;
// Game mode: kept dice stand in a column on the left, a line and an invisible wall separate them.
const GAME_DIVIDER_X = -1.75;
const GAME_KEPT_X = -2.4;
const GAME_ROLL_SHIFT = 0.6;   // the rolling area is the part right of the divider
const KEEP_ANIM_MS = 320;

const SPEED_PRESETS = {
  slow: { timeScale: 0.55, impulseMul: 0.7 },
  normal: { timeScale: 1.0, impulseMul: 1.0 },
  fast: { timeScale: 1.8, impulseMul: 1.4 },
};

function gridSlot(index, total) {
  const cols = Math.ceil(Math.sqrt(total));
  const offset = (cols - 1) / 2;
  const row = Math.floor(index / cols);
  const col = index % cols;
  return { x: (col - offset) * GRID_SPACING, z: (row - offset) * GRID_SPACING };
}

// settings: { speed, instant, cameraAnim } read at each throw.
export function createEngine({ tray, settings, showHint }) {
  const canvas = tray.querySelector('canvas');
  const loadingMsg = tray.querySelector('.loading');
  loadingMsg.textContent = t('tray.loading');

  const api = {
    ready: null,
    rolling: false,
    mode: 'free',
    count: 1,
    onDieTap: null,      // (index) => void, game mode only
    onSettled: null,
  };

  let resolveReady;
  api.ready = new Promise((r) => { resolveReady = r; });

  boot().catch((err) => console.error(err));

  async function boot() {
    let THREE, GLTFLoader, CANNON;
    try {
      const [threeMod, loaderMod, cannonMod] = await Promise.all([
        import('../vendor/three.module.js'),
        import('../vendor/GLTFLoader.js'),
        import('../vendor/cannon-es.js'),
      ]);
      THREE = threeMod;
      GLTFLoader = loaderMod.GLTFLoader;
      CANNON = cannonMod;
    } catch (err) {
      console.error('Failed to load Three.js/Cannon-es from ./vendor/:', err);
      loadingMsg.textContent = t('tray.engineFail');
      return;
    }

    // Local-axis -> pip value, measured from the D6.glb geometry (opposite faces sum to 7).
    const FACE_MAP = [
      { axis: new THREE.Vector3(1, 0, 0), value: 3 },
      { axis: new THREE.Vector3(-1, 0, 0), value: 4 },
      { axis: new THREE.Vector3(0, 1, 0), value: 2 },
      { axis: new THREE.Vector3(0, -1, 0), value: 5 },
      { axis: new THREE.Vector3(0, 0, 1), value: 6 },
      { axis: new THREE.Vector3(0, 0, -1), value: 1 },
    ];
    const WORLD_UP = new THREE.Vector3(0, 1, 0);

    let traySize = MIN_TRAY_SIZE;
    let paused = false;
    let settleStreak = 0;
    let stuckSince = 0;
    let pending = null;        // { resolve, thrown: [indices] }
    let throwDiceList = [];    // dice in the current throw

    // ---------- Scene ----------
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x184a30);

    function defaultCamPos() { return new THREE.Vector3(0, 7.2, 6.4).multiplyScalar(traySize / MIN_TRAY_SIZE); }
    const DEFAULT_LOOK = new THREE.Vector3(0, 0, 0);
    // Game mode: straight above the tray, shifted so the bottom of the picture is free for the numbers.
    const GAME_CAM_POS = new THREE.Vector3(0, 12.4, 1.6);
    const GAME_LOOK = new THREE.Vector3(0, 0, 0.55);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.copy(defaultCamPos());
    let lookTarget = DEFAULT_LOOK.clone();
    camera.lookAt(lookTarget);

    let camAnim = null;
    function animateCameraTo(toPos, toLook, duration) {
      camAnim = { fromPos: camera.position.clone(), toPos: toPos.clone(), fromLook: lookTarget.clone(), toLook: toLook.clone(), start: performance.now(), duration };
    }
    function homeCamera(duration = 450) {
      if (api.mode === 'game') animateCameraTo(GAME_CAM_POS, GAME_LOOK, duration);
      else animateCameraTo(defaultCamPos(), DEFAULT_LOOK, duration);
    }
    function updateCameraAnim() {
      if (!camAnim) return;
      const k = Math.min(1, (performance.now() - camAnim.start) / camAnim.duration);
      const eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, eased);
      lookTarget.lerpVectors(camAnim.fromLook, camAnim.toLook, eased);
      camera.lookAt(lookTarget);
      if (k >= 1) camAnim = null;
    }

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene.add(new THREE.AmbientLight(0xffffff, 0.55));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(3, 8, 4);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    scene.add(dirLight);

    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x1f5a37, roughness: 0.9 }));
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    const trayGroup = new THREE.Group();
    scene.add(trayGroup);
    trayGroup.add(floorMesh);

    // Game mode divider: a light line on the floor.
    const dividerMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.06, MIN_TRAY_SIZE - 0.2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    dividerMesh.rotation.x = -Math.PI / 2;
    dividerMesh.position.set(GAME_DIVIDER_X, 0.005, 0);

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
      const size = tray.clientWidth;
      if (!size) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(size, size, false);
      camera.aspect = 1;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(tray);

    // ---------- Physics ----------
    const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
    world.broadphase = new CANNON.SAPBroadphase(world);
    world.allowSleep = true;
    const dieMaterial = new CANNON.Material('die');
    const groundMaterial = new CANNON.Material('ground');
    world.addContactMaterial(new CANNON.ContactMaterial(dieMaterial, groundMaterial, { friction: 0.45, restitution: 0.25 }));
    world.addContactMaterial(new CANNON.ContactMaterial(dieMaterial, dieMaterial, { friction: 0.3, restitution: 0.35 }));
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
    // Invisible wall between the kept dice and the rolling area (game mode).
    const dividerBody = new CANNON.Body({ mass: 0, material: groundMaterial });
    dividerBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, WALL_HEIGHT * 2, MIN_TRAY_SIZE / 2)));
    dividerBody.position.set(GAME_DIVIDER_X - 0.05, WALL_HEIGHT, 0);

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

    // ---------- Dice ----------
    const dicePool = []; // { mesh, body, frame, shown, inWorld, kept, selected, slide }
    const frameMat = new THREE.MeshBasicMaterial({ color: 0x4f8cff, depthTest: false, transparent: true });
    function makeFrame() {
      // A square frame around the top of a die, turned like the die, drawn on top of everything.
      const g = new THREE.Group();
      const L = 1.24, W = 0.1, H = 0.02;
      [[L, W, 0, -L / 2 + W / 2], [L, W, 0, L / 2 - W / 2], [W, L, -L / 2 + W / 2, 0], [W, L, L / 2 - W / 2, 0]].forEach(([w, d, x, z]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), frameMat);
        m.position.set(x, 0, z);
        m.renderOrder = 10;
        g.add(m);
      });
      g.visible = false;
      scene.add(g);
      return g;
    }
    const axisX = new THREE.Vector3();
    function placeFrame(die) {
      const b = die.body;
      axisX.set(1, 0, 0).applyQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w));
      if (Math.abs(axisX.y) > 0.7) axisX.set(0, 0, 1).applyQuaternion(new THREE.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w));
      die.frame.position.set(b.position.x, b.position.y + DIE_HALF + 0.02, b.position.z);
      die.frame.rotation.set(0, Math.atan2(-axisX.z, axisX.x), 0);
    }
    function createDie(templateMesh, index) {
      const mesh = templateMesh.clone();
      mesh.scale.setScalar(DIE_HALF);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.dieIndex = index;
      const body = new CANNON.Body({
        mass: 1, material: dieMaterial,
        shape: new CANNON.Box(new CANNON.Vec3(DIE_HALF, DIE_HALF, DIE_HALF)),
        angularDamping: 0.3, linearDamping: 0.05,
      });
      return { index, mesh, body, frame: makeFrame(), shown: false, inWorld: false, kept: false, selected: false, slide: null };
    }
    function setInWorld(die, on) {
      if (on && !die.inWorld) { world.addBody(die.body); die.inWorld = true; }
      else if (!on && die.inWorld) { world.removeBody(die.body); die.inWorld = false; }
    }
    function setShown(die, on) {
      if (on && !die.shown) { scene.add(die.mesh); die.shown = true; }
      else if (!on && die.shown) { scene.remove(die.mesh); die.shown = false; die.frame.visible = false; }
      setInWorld(die, on && !die.kept);
    }
    const shownDice = () => dicePool.slice(0, api.count);

    function rollSlot(index, total) {
      const s = gridSlot(index, total);
      if (api.mode === 'game') s.x += GAME_ROLL_SHIFT;
      return s;
    }
    function placeIdle(die, index, total) {
      if (die.lockUntil) unlockTurn(die);
      const slot = rollSlot(index, total || MAX_DICE);
      die.body.position.set(slot.x, DIE_HALF + 0.02, slot.z);
      die.body.velocity.set(0, 0, 0);
      die.body.angularVelocity.set(0, 0, 0);
      const q = new CANNON.Quaternion();
      q.setFromEuler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      die.body.quaternion.copy(q);
      die.body.sleep();
    }

    function launchDie(die, index, total) {
      if (die.lockUntil) unlockTurn(die);
      const preset = SPEED_PRESETS[settings.speed] || SPEED_PRESETS.normal;
      const slot = rollSlot(index, total);
      die.body.wakeUp();
      die.body.position.set(slot.x + (Math.random() - 0.5) * 0.2, 2.0 + (index % 3) * 0.35 + Math.random() * 0.3, slot.z + (Math.random() - 0.5) * 0.2);
      const q = new CANNON.Quaternion();
      q.setFromEuler(Math.random() * Math.PI * 2, Math.random() * Math.PI * 2, Math.random() * Math.PI * 2);
      die.body.quaternion.copy(q);
      die.body.velocity.set((Math.random() - 0.5) * 2.5 * preset.impulseMul, -2 * preset.impulseMul, (Math.random() - 0.5) * 2.5 * preset.impulseMul);
      die.body.angularVelocity.set((Math.random() - 0.5) * 18 * preset.impulseMul, (Math.random() - 0.5) * 18 * preset.impulseMul, (Math.random() - 0.5) * 18 * preset.impulseMul);
    }

    function quaternionForValue(value) {
      const entry = FACE_MAP.find((f) => f.value === value);
      const align = new THREE.Quaternion().setFromUnitVectors(entry.axis.clone().normalize(), WORLD_UP);
      const spin = new THREE.Quaternion().setFromAxisAngle(WORLD_UP, Math.random() * Math.PI * 2);
      return spin.multiply(align);
    }
    function setValue(die, value) {
      const q3 = quaternionForValue(value);
      die.body.quaternion.set(q3.x, q3.y, q3.z, q3.w);
    }

    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    function getTop(cq) {
      q.set(cq.x, cq.y, cq.z, cq.w);
      let best = FACE_MAP[0].value;
      let bestDot = -Infinity;
      for (const f of FACE_MAP) {
        v.copy(f.axis).applyQuaternion(q);
        if (v.y > bestDot) { bestDot = v.y; best = f.value; }
      }
      return { value: best, dot: bestDot };
    }
    const valueOf = (die) => getTop(die.body.quaternion).value;

    // ---------- Kept dice (game mode) ----------
    // Kept dice leave the physics world and stand in a column on the left, sorted by number.
    function layoutKept(animate = true) {
      const kept = shownDice().filter((d) => d.kept).sort((a, b) => valueOf(a) - valueOf(b) || a.index - b.index);
      kept.forEach((die, i) => {
        const to = { x: GAME_KEPT_X, z: -2.4 + i * 1.2 };
        const p = die.body.position;
        if (animate) die.slide = { fx: p.x, fz: p.z, fy: p.y, tx: to.x, tz: to.z, start: performance.now() };
        else { p.set(to.x, DIE_HALF + 0.001, to.z); die.slide = null; }
      });
    }
    function updateSlides() {
      const now = performance.now();
      dicePool.forEach((die) => {
        const s = die.slide;
        if (!s) return;
        const k = Math.min(1, (now - s.start) / KEEP_ANIM_MS);
        const e = 1 - Math.pow(1 - k, 3);
        const hop = Math.sin(k * Math.PI) * 0.5;
        die.body.position.set(s.fx + (s.tx - s.fx) * e, s.fy + (DIE_HALF + 0.001 - s.fy) * e + hop, s.fz + (s.tz - s.fz) * e);
        if (k >= 1) die.slide = null;
      });
    }
    // Keeps upright: a kept die keeps its number but lies perfectly flat.
    function straighten(die) { setValue(die, valueOf(die)); }

    // ---------- Model ----------
    const loader = new GLTFLoader();
    loader.load('./models/D6.glb', (gltf) => {
      let templateMesh = null;
      gltf.scene.traverse((child) => { if (child.isMesh && !templateMesh) templateMesh = child; });
      if (!templateMesh) { loadingMsg.textContent = t('tray.noMesh'); return; }
      for (let i = 0; i < MAX_DICE; i++) dicePool.push(createDie(templateMesh, i));
      applyCount(api.count, true);
      resize();
      loadingMsg.hidden = true;
      animate();
      resolveReady();
    }, undefined, (err) => {
      console.error(err);
      loadingMsg.textContent = t('tray.modelFail');
    });

    // ---------- Count and mode ----------
    function applyCount(n, regrid) {
      api.count = n;
      traySize = api.mode === 'game' ? MIN_TRAY_SIZE : traySizeFor(n);
      buildTray(traySize);
      dicePool.forEach((die, i) => {
        const show = i < n;
        if (!show) { die.kept = false; die.selected = false; }
        setShown(die, show);
        if (show && regrid) placeIdle(die, i, n);
      });
      homeCamera();
    }
    api.setDiceCount = (n) => {
      if (api.rolling || !dicePool.length) { api.count = n; return; }
      if (n === api.count) return;
      applyCount(n, true);
    };
    api.setMode = (mode, n) => {
      if (api.rolling) abortNow();
      api.mode = mode;
      if (mode === 'game') {
        world.addBody(dividerBody);
        trayGroup.add(dividerMesh);
      } else {
        world.removeBody(dividerBody);
        trayGroup.remove(dividerMesh);
      }
      dicePool.forEach((d) => { d.kept = false; d.selected = false; d.slide = null; });
      if (dicePool.length) applyCount(n, true); else api.count = n;
      updateFrames();
    };

    // ---------- Selection frames (game mode) ----------
    function updateFrames() {
      dicePool.forEach((d) => { d.frame.visible = d.shown && d.selected; });
    }
    api.setSelected = (indices) => {
      const set = new Set(indices);
      dicePool.forEach((d) => { d.selected = set.has(d.index); });
      updateFrames();
    };

    // ---------- Values ----------
    api.values = () => shownDice().map(valueOf);
    api.keptFlags = () => shownDice().map((d) => d.kept);

    // Back to a fresh start: all shown dice in the middle, none kept.
    api.resetIdle = () => {
      if (!dicePool.length) return;
      if (api.rolling) abortNow();
      const dice = shownDice();
      dice.forEach((d, i) => { d.kept = false; d.selected = false; d.slide = null; setInWorld(d, true); placeIdle(d, i, dice.length); });
      updateFrames();
      homeCamera();
    };

    // Puts given numbers on the dice (to continue a saved game). kept: which dice stand on the left.
    api.placeValues = (values, kept = []) => {
      if (!dicePool.length) return;
      const dice = shownDice();
      let r = 0;
      const rolled = dice.filter((d, i) => !kept[i]).length;
      dice.forEach((d, i) => {
        d.kept = !!kept[i];
        d.selected = false;
        d.slide = null;
        setInWorld(d, !d.kept);
        d.body.velocity.set(0, 0, 0);
        d.body.angularVelocity.set(0, 0, 0);
        if (!d.kept) {
          const s = rollSlot(r++, rolled);
          d.body.position.set(s.x, DIE_HALF + 0.02, s.z);
        }
        setValue(d, values[i]);
        d.body.sleep();
      });
      layoutKept(false);
      updateFrames();
      homeCamera();
    };

    // ---------- Throw ----------
    // indices: the dice to throw (default: all shown). In game mode the others are kept on the left.
    // Resolves with { values (all shown dice), thrown, thrownValues, stacked } or { aborted: true }.
    api.throwDice = (indices) => new Promise((resolve) => {
      if (!dicePool.length || api.rolling) { resolve({ aborted: true }); return; }
      const dice = shownDice();
      const thrownSet = new Set(indices ?? dice.map((d) => d.index));
      if (api.mode === 'game') {
        let keptChanged = false;
        dice.forEach((d) => {
          const keep = !thrownSet.has(d.index);
          if (keep !== d.kept) keptChanged = true;
          if (keep && !d.kept) straighten(d);
          d.kept = keep;
          d.selected = false;
          setInWorld(d, !keep);
        });
        if (keptChanged) layoutKept(true);
        updateFrames();
      }
      throwDiceList = dice.filter((d) => thrownSet.has(d.index));
      pending = { resolve, thrown: throwDiceList.map((d) => d.index) };

      if (settings.instant) {
        throwDiceList.forEach((die, i) => {
          const slot = rollSlot(i, throwDiceList.length);
          die.body.position.set(slot.x, DIE_HALF + 0.02, slot.z);
          die.body.velocity.set(0, 0, 0);
          die.body.angularVelocity.set(0, 0, 0);
          setValue(die, Math.floor(Math.random() * 6) + 1);
          die.body.sleep();
        });
        finishRoll();
        return;
      }
      api.rolling = true;
      paused = false;
      settleStreak = 0;
      stuckSince = 0;
      if (api.mode !== 'game') homeCamera();
      throwDiceList.forEach((die, i) => launchDie(die, i, throwDiceList.length));
    });

    function finishRoll() {
      api.rolling = false;
      paused = false;
      const dice = shownDice();
      const stacked = throwDiceList.filter((die) => die.body.position.y > STACKED_Y).length;
      const result = {
        values: dice.map(valueOf),
        thrown: pending.thrown,
        thrownValues: throwDiceList.map(valueOf),
        stacked,
      };
      if (api.mode !== 'game') moveCameraOverDice(throwDiceList);
      const p = pending;
      pending = null;
      p.resolve(result);
    }

    function abortNow() {
      throwDiceList.forEach((die, i) => placeIdle(die, i, throwDiceList.length));
      api.rolling = false;
      paused = false;
      settleStreak = 0;
      if (pending) { const p = pending; pending = null; p.resolve({ aborted: true }); }
    }
    api.pause = (on) => { paused = on; };
    api.abort = abortNow;

    const TAN_HALF_FOV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    function moveCameraOverDice(dice) {
      if (!settings.cameraAnim || !dice.length) return;
      const centroid = new THREE.Vector3();
      dice.forEach((die) => centroid.add(die.body.position));
      centroid.divideScalar(dice.length);
      let reach = 0;
      dice.forEach((die) => { reach = Math.max(reach, Math.abs(die.body.position.x - centroid.x), Math.abs(die.body.position.z - centroid.z)); });
      reach += 0.8;
      const look = new THREE.Vector3(centroid.x, 0, centroid.z + reach * 0.2);
      const height = Math.max(3.4, (reach * 1.25) / TAN_HALF_FOV + 2 * DIE_HALF);
      animateCameraTo(new THREE.Vector3(look.x, height, look.z + 0.01), look, 1100);
    }

    // ---------- Shaking the tray ----------
    let lastShakeAt = 0;
    let shakeVisualStart = 0;
    const SPREAD_RANGE = 1.8, WALL_RANGE = 1.1, SPREAD_SPEED = 2.4, MAX_SLIDE = 2.6;
    const FLAT_MAX_SLIDE = 1.1, FLAT_LOCK_MS = 900;
    function unlockTurn(die) {
      die.lockUntil = 0;
      const w = die.body.angularVelocity;
      w.set(0, w.y, 0);
      die.body.angularFactor.set(1, 1, 1);
    }
    function shakeTray(onlyDice) {
      if (!api.rolling || paused) return;
      const now = performance.now();
      if (now - lastShakeAt < SHAKE_COOLDOWN_MS) return;
      lastShakeAt = now;
      shakeVisualStart = now;
      settleStreak = 0;
      stuckSince = 0;
      const all = throwDiceList;
      const inner = traySize / 2 - DIE_HALF;
      const left = api.mode === 'game' ? GAME_DIVIDER_X + DIE_HALF : -inner;
      const kicks = (onlyDice || all).map((die) => {
        const p = die.body.position;
        let px = 0, pz = 0;
        all.forEach((other) => {
          if (other === die) return;
          let dx = p.x - other.body.position.x;
          let dz = p.z - other.body.position.z;
          let d = Math.hypot(dx, dz);
          if (d >= SPREAD_RANGE) return;
          if (d < 0.05) { const a = Math.random() * Math.PI * 2; dx = Math.cos(a); dz = Math.sin(a); d = 1; } else { dx /= d; dz /= d; }
          px += dx * (SPREAD_RANGE - d);
          pz += dz * (SPREAD_RANGE - d);
        });
        px -= Math.max(0, p.x - (inner - WALL_RANGE)) - Math.max(0, (left + WALL_RANGE) - p.x);
        pz -= Math.max(0, p.z - (inner - WALL_RANGE)) - Math.max(0, -(inner - WALL_RANGE) - p.z);
        let vx = px * SPREAD_SPEED, vz = pz * SPREAD_SPEED;
        const speed = Math.hypot(vx, vz);
        if (speed > MAX_SLIDE) { vx *= MAX_SLIDE / speed; vz *= MAX_SLIDE / speed; }
        const leaning = getTop(die.body.quaternion).dot < FLAT_DOT || p.y > STACKED_Y;
        return { die, vx, vz, leaning };
      });
      kicks.forEach(({ die, vx, vz, leaning }) => {
        const b = die.body;
        b.wakeUp();
        if (leaning) {
          b.velocity.set(vx, 1.8, vz);
          b.angularVelocity.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2);
        } else {
          // A die lying flat must keep its number: it only slides a little, and for a moment it can
          // turn around the vertical axis only, so a bump cannot tip it over.
          const sp = Math.hypot(vx, vz);
          const k = sp > FLAT_MAX_SLIDE ? FLAT_MAX_SLIDE / sp : 1;
          b.velocity.set(vx * k, 0.25, vz * k);
          b.angularVelocity.set(0, 0, 0);
          b.angularFactor.set(0, 1, 0);
          die.lockUntil = now + FLAT_LOCK_MS;
        }
      });
      if (!onlyDice) navigator.vibrate?.(40);
    }
    api.shake = () => shakeTray();
    function updateShakeVisual() {
      if (!shakeVisualStart) return;
      const k = (performance.now() - shakeVisualStart) / SHAKE_VISUAL_MS;
      if (k >= 1) { trayGroup.position.set(0, 0, 0); shakeVisualStart = 0; return; }
      const amp = 0.07 * (1 - k);
      trayGroup.position.set(Math.sin(k * 38) * amp, 0, Math.cos(k * 31) * amp);
    }

    // ---------- Taps: the rim shakes while rolling, a die is picked in game mode ----------
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const RIM_BAND = 0.12;
    function pointerRay(e) {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      ndc.set(x * 2 - 1, -(y * 2 - 1));
      raycaster.setFromCamera(ndc, camera);
      return { x, y };
    }
    function isRimHit(e) {
      const { x, y } = pointerRay(e);
      if (x < RIM_BAND || x > 1 - RIM_BAND || y < RIM_BAND || y > 1 - RIM_BAND) return true;
      return raycaster.intersectObjects(wallMeshes, false).length > 0;
    }
    function dieAt(e) {
      pointerRay(e);
      const meshes = shownDice().map((d) => d.mesh);
      const hit = raycaster.intersectObjects(meshes, true)[0];
      if (hit) {
        let o = hit.object;
        while (o && o.userData.dieIndex === undefined) o = o.parent;
        if (o) return o.userData.dieIndex;
      }
      // A little help on small screens: the nearest die within its frame counts too.
      const pt = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(new THREE.Plane(WORLD_UP, -DIE_HALF * 2), pt)) return null;
      let best = null, bestD = 0.85;
      shownDice().forEach((d) => {
        const dd = Math.hypot(d.body.position.x - pt.x, d.body.position.z - pt.z);
        if (dd < bestD) { bestD = dd; best = d.index; }
      });
      return best;
    }
    canvas.addEventListener('click', (e) => {
      if (api.rolling) { if (isRimHit(e)) shakeTray(); return; }
      if (api.mode === 'game' && api.onDieTap) {
        const idx = dieAt(e);
        if (idx !== null) api.onDieTap(idx);
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      let pointer = false;
      if (api.rolling) pointer = isRimHit(e);
      else if (api.mode === 'game' && api.onDieTap && api.canTap?.()) pointer = dieAt(e) !== null;
      canvas.style.cursor = pointer ? 'pointer' : '';
    });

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
    let motionAsked = false;
    api.askForMotion = () => {
      if (motionAsked) return;
      motionAsked = true;
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        DeviceMotionEvent.requestPermission().catch(() => {});
      }
    };

    // ---------- Loop ----------
    const clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      if (!tray.isConnected || tray.offsetParent === null) { clock.getDelta(); return; } // not on screen
      updateCameraAnim();
      updateShakeVisual();
      updateSlides();

      if (!paused) {
        const dt = Math.min(clock.getDelta(), 1 / 30) * (SPEED_PRESETS[settings.speed] || SPEED_PRESETS.normal).timeScale;
        world.step(1 / 60, dt, 8);
        const nowMs = performance.now();
        dicePool.forEach((die) => { if (die.lockUntil && nowMs > die.lockUntil) unlockTurn(die); });
        if (api.rolling) {
          let anyReset = false;
          throwDiceList.forEach((die, i) => {
            const p = die.body.position;
            const outXZ = traySize / 2 + 1.5;
            if (Math.abs(p.x) > outXZ || Math.abs(p.z) > outXZ || p.y < OUT_OF_BOUNDS_Y) {
              launchDie(die, i, throwDiceList.length);
              anyReset = true;
            }
          });
          if (anyReset) { showHint(t('tray.flewOff')); settleStreak = 0; }
          const allSlow = throwDiceList.every((die) => die.body.velocity.length() < SETTLE_LIN_THRESHOLD && die.body.angularVelocity.length() < SETTLE_ANG_THRESHOLD);
          settleStreak = allSlow ? settleStreak + 1 : 0;
          if (settleStreak >= SETTLE_FRAMES_REQUIRED) {
            const stuck = throwDiceList.filter((die) => getTop(die.body.quaternion).dot < FLAT_DOT);
            if (!stuck.length) finishRoll();
            else if (!stuckSince) { stuckSince = performance.now(); showHint(t('tray.stuck'), AUTO_SHAKE_MS); }
            else if (performance.now() - stuckSince > AUTO_SHAKE_MS) shakeTray(stuck);
          }
        }
      } else {
        clock.getDelta();
      }

      dicePool.forEach((die) => {
        if (!die.shown) return;
        die.mesh.position.copy(die.body.position);
        die.mesh.quaternion.copy(die.body.quaternion);
        if (die.frame.visible) placeFrame(die);
      });
      renderer.render(scene, camera);
    }
  }

  return api;
}
