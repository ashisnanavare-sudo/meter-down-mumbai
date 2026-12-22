import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { SoundEngine } from './audio.js';
import {
  createRoadTexture,
  createAutoMesh,
  createBestBusMesh,
  createTaxiMesh,
  createScooterMesh,
  createPotholeMesh,
  createBoostPickupMesh,
  createPalmTreeMesh,
  createGantrySign,
  createFinishArch,
  createGatewayOfIndiaMesh,
  createCstStationMesh,
} from './models.js';

const LAP_LENGTH = 3200;
const ROAD_WIDTH = 19.5;
const LANE_CENTERS = [-7.2, -3.6, 0, 3.6, 7.2];
const MAX_X = 8.1;
const RAMP_Z = -2920;
const RAMP_LEN = 30;
const RAMP_HEIGHT = 4.2;
const PB_KEY = 'meter_down_mumbai_pb_v1';

const DIFFICULTIES = {
  easy: { label: 'Easy', trafficStep: 46, doubleChance: 0.25, potholeChance: 0.24, rivalMult: 0.88 },
  standard: { label: 'Standard', trafficStep: 34, doubleChance: 0.42, potholeChance: 0.4, rivalMult: 1.0 },
  rush: { label: 'Rush Hour', trafficStep: 25, doubleChance: 0.62, potholeChance: 0.56, rivalMult: 1.1 },
};

const ZONES = [
  { start: 0, name: 'MARINE DRIVE' },
  { start: 900, name: 'BANDRA-WORLI SEA LINK' },
  { start: 1850, name: 'BANDRA BANDSTAND' },
  { start: 2650, name: 'FLYOVER RAMP' },
];

const RIVAL_DEFS = [
  { name: 'Raju Bhai', stripe: 0xef4444, startZ: -12, lane: 0, baseSpeed: 39.5 },
  { name: 'Pintya', stripe: 0x0ea5e9, startZ: -20, lane: 1, baseSpeed: 41.2 },
  { name: 'Chhotu', stripe: 0x22c55e, startZ: -28, lane: 2, baseSpeed: 42.5 },
  { name: 'Anna', stripe: 0xa855f7, startZ: -36, lane: 3, baseSpeed: 43.8 },
  { name: 'Sallu', stripe: 0xf97316, startZ: -44, lane: 4, baseSpeed: 45.0 },
];

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const t = Math.floor((sec % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${t}`;
}

function ordinal(n) {
  if (n === 1) return '1ST';
  if (n === 2) return '2ND';
  if (n === 3) return '3RD';
  return `${n}TH`;
}

// DOM Elements
const canvas = document.getElementById('game-canvas');
const startOverlay = document.getElementById('start-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const finishOverlay = document.getElementById('finish-overlay');
const hud = document.getElementById('hud');
const hudPos = document.getElementById('hud-pos');
const hudTimer = document.getElementById('hud-timer');
const hudSpeed = document.getElementById('hud-speed');
const hudFare = document.getElementById('hud-fare');
const boostFill = document.getElementById('boost-fill');
const boostLabel = document.getElementById('boost-label');
const progressFill = document.getElementById('progress-fill');
const progressDot = document.getElementById('progress-dot');
const countdownEl = document.getElementById('countdown');
const calloutEl = document.getElementById('callout');
const zoneBanner = document.getElementById('zone-banner');
const speedLines = document.getElementById('speed-lines');
const screenFlash = document.getElementById('screen-flash');
const bestBadge = document.getElementById('best-badge');

const btnStart = document.getElementById('btn-start');
const btnWeather = document.getElementById('btn-weather');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');
const btnResume = document.getElementById('btn-resume');
const btnRestartPause = document.getElementById('btn-restart-pause');
const btnRaceAgain = document.getElementById('btn-race-again');

const sound = new SoundEngine();

// Scene setup
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xeab67d, 0.0028);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 650);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

function makeSkyTex(stops) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([offset, color]) => grad.addColorStop(offset, color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const sunsetSkyTex = makeSkyTex([
  [0.0, '#1d4f82'],
  [0.32, '#4a8ec2'],
  [0.55, '#f2b179'],
  [0.7, '#ff9966'],
  [1.0, '#ffd49b'],
]);

const monsoonSkyTex = makeSkyTex([
  [0.0, '#131d2a'],
  [0.38, '#28394c'],
  [0.68, '#41556a'],
  [1.0, '#5a6f82'],
]);

// Golden-hour Mumbai sky dome
function buildSky() {
  scene.background = sunsetSkyTex;

  // Sunset sun over the Arabian Sea
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(26, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe49e, fog: false })
  );
  sun.position.set(-160, 58, -420);
  scene.add(sun);
  return sun;
}
const sunMesh = buildSky();

// 3D Monsoon Rain Streaks
const RAIN_COUNT = 900;
const rainPositions = new Float32Array(RAIN_COUNT * 3);
for (let i = 0; i < RAIN_COUNT; i++) {
  rainPositions[i * 3] = (Math.random() - 0.5) * 65;
  rainPositions[i * 3 + 1] = Math.random() * 28;
  rainPositions[i * 3 + 2] = -Math.random() * 90 + 15;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rainPoints = new THREE.Points(
  rainGeo,
  new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.24, transparent: true, opacity: 0.65 })
);
rainPoints.visible = false;
scene.add(rainPoints);

// Lights
const hemiLight = new THREE.HemisphereLight(0xffe8c8, 0x2c4860, 0.95);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffdfb0, 1.55);
sunLight.position.set(-70, 85, -40);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 220;
const sBound = 45;
sunLight.shadow.camera.left = -sBound;
sunLight.shadow.camera.right = sBound;
sunLight.shadow.camera.top = sBound;
sunLight.shadow.camera.bottom = -sBound;
scene.add(sunLight);
scene.add(sunLight.target);

// Road surface
const roadTex = createRoadTexture();
const roadMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(ROAD_WIDTH, LAP_LENGTH + 400),
  new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88, metalness: 0.05 })
);
roadMesh.rotation.x = -Math.PI * 0.5;
roadMesh.position.set(0, 0, -LAP_LENGTH / 2 + 60);
roadMesh.receiveShadow = true;
scene.add(roadMesh);

// Arabian Sea water plane (moves with camera z for infinite horizon)
const seaMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(900, 1400),
  new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    roughness: 0.22,
    metalness: 0.65,
    emissive: 0x0a3d52,
    emissiveIntensity: 0.22,
  })
);
seaMesh.rotation.x = -Math.PI * 0.5;
seaMesh.position.set(-140, -1.6, -500);
scene.add(seaMesh);

// Left & right road shoulders / curbs
const curbMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
[-ROAD_WIDTH / 2 - 0.8, ROAD_WIDTH / 2 + 0.8].forEach((cx) => {
  const curb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, LAP_LENGTH + 400), curbMat);
  curb.position.set(cx, 0.16, -LAP_LENGTH / 2 + 60);
  curb.receiveShadow = true;
  scene.add(curb);
});

// Build iconic Mumbai Scenery
function buildMumbaiWorld() {
  const decoColors = [0xf6e6cf, 0xf2d0b6, 0xe8d5b7, 0xd9e4ec, 0xf9e5a6, 0xe7c5b4];
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8 });
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.1 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 });
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffefc2 });
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95 });

  // Ground strip on right side for Marine Drive & Bandra
  const mdLand = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 950), groundMat);
  mdLand.position.set(65, -0.62, -450);
  scene.add(mdLand);

  const bandraLand = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 1500), groundMat);
  bandraLand.position.set(65, -0.62, -2600);
  scene.add(bandraLand);

  // 1. MARINE DRIVE (0 -> 900)
  for (let z = 30; z >= -890; z -= 34) {
    // Low stone seawall parapet (Queen's Necklace)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 34), wallMat);
    wall.position.set(-11.2, 0.52, z);
    scene.add(wall);

    // Classic tetrapods hint
    const tetra = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.1, 0),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
    );
    tetra.position.set(-13.8 - Math.random() * 2.5, -0.8, z + (Math.random() - 0.5) * 10);
    scene.add(tetra);

    // Streetlamp along promenade
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.5, 6), lampPoleMat);
    pole.position.set(-10.8, 2.75, z);
    scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 6, 6), lampBulbMat);
    bulb.position.set(-9.9, 5.5, z);
    scene.add(bulb);

    // Art Deco buildings on right
    const bH = 14 + Math.random() * 26;
    const bW = 14 + Math.random() * 10;
    const bD = 20 + Math.random() * 8;
    const bColor = decoColors[Math.floor(Math.random() * decoColors.length)];
    const bld = new THREE.Mesh(
      new THREE.BoxGeometry(bW, bH, bD),
      new THREE.MeshStandardMaterial({ color: bColor, roughness: 0.72 })
    );
    bld.position.set(22 + bW / 2, bH / 2 - 0.1, z);
    scene.add(bld);

    // Window accent band
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(bW + 0.25, 1.1, bD - 3),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })
    );
    band.position.set(22 + bW / 2, bH * 0.58, z);
    scene.add(band);

    // Palms
    if (Math.abs(z) % 68 < 34) {
      const palm = createPalmTreeMesh(0.9 + Math.random() * 0.35);
      palm.position.set(13.2, 0, z);
      scene.add(palm);
    }
  }

  // 2. BANDRA-WORLI SEA LINK (900 -> 1850)
  for (let z = -900; z >= -1840; z -= 24) {
    // Sleek bridge side barrier rails
    [-10.6, 10.6].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 24), pylonMat);
      rail.position.set(rx, 0.55, z);
      scene.add(rail);
    });
  }

  // Iconic Cable-Stayed Pylon Towers
  [-1160, -1560].forEach((pz) => {
    const tower = new THREE.Group();
    tower.position.set(0, 0, pz);

    // Twin inclined A-frame legs
    [-13.5, 13.5].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(2.8, 56, 3.6), pylonMat);
      leg.position.set(lx * 0.82, 26, 0);
      leg.rotation.z = lx > 0 ? 0.19 : -0.19;
      tower.add(leg);
    });

    // Crossbeams
    [22, 42].forEach((cy) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(cy === 22 ? 22 : 14, 2.2, 3.2), pylonMat);
      beam.position.set(0, cy, 0);
      tower.add(beam);
    });

    // Fanning stay cables
    for (let i = 1; i <= 7; i++) {
      const dist = i * 16;
      const topY = 26 + i * 3.8;
      [-10.8, 10.8].forEach((sx) => {
        [1, -1].forEach((dir) => {
          const p1 = new THREE.Vector3(sx, topY, 0);
          const p2 = new THREE.Vector3(sx, 1.1, dir * dist);
          const len = p1.distanceTo(p2);
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 4), cableMat);
          cable.position.copy(p1).add(p2).multiplyScalar(0.5);
          cable.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            p2.clone().sub(p1).normalize()
          );
          tower.add(cable);
        });
      });
    }

    scene.add(tower);
  });

  // 3. BANDRA BANDSTAND (1850 -> 2650)
  const shopColors = [0xf59e0b, 0x0ea5e9, 0x10b981, 0xec4899, 0xf97316, 0xeab308];
  for (let z = -1860; z >= -2640; z -= 36) {
    // Coastal promenade on left
    const palmL = createPalmTreeMesh(0.85 + Math.random() * 0.3);
    palmL.position.set(-12.6, 0, z);
    scene.add(palmL);

    // Shopfronts / chai stalls on right
    const sColor = shopColors[Math.floor(Math.random() * shopColors.length)];
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4.6, 16),
      new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.78 })
    );
    shop.position.set(19, 2.3, z);
    scene.add(shop);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.4, 15.8),
      new THREE.MeshStandardMaterial({ color: sColor, roughness: 0.5 })
    );
    awning.position.set(13.8, 3.3, z);
    awning.rotation.z = 0.25;
    scene.add(awning);

    const bld = new THREE.Mesh(
      new THREE.BoxGeometry(16, 14 + Math.random() * 18, 22),
      new THREE.MeshStandardMaterial({ color: decoColors[Math.floor(Math.random() * decoColors.length)], roughness: 0.75 })
    );
    bld.position.set(34, 9, z);
    scene.add(bld);
  }

  // Iconic Landmarks: Gateway of India (Apollo Bunder / Arabian Sea side) & CST Station silhouette
  const gateway = createGatewayOfIndiaMesh();
  gateway.position.set(-46, -1.2, -135);
  gateway.rotation.y = Math.PI * 0.34;
  scene.add(gateway);

  const cst = createCstStationMesh();
  cst.position.set(58, -0.4, -760);
  cst.rotation.y = -Math.PI * 0.42;
  scene.add(cst);

  // Bilingual Mumbai overhead gantry signs
  const g1 = createGantrySign('मरीन ड्राइव्ह / MARINE DRIVE', 'वरळी सी लिंक ↑ 850m');
  g1.position.set(0, 0, -240);
  scene.add(g1);

  const g2 = createGantrySign('वरळी सी लिंक / WORLI SEA LINK', 'बांद्रा पश्चिम ↑');
  g2.position.set(0, 0, -900);
  scene.add(g2);

  const g3 = createGantrySign('बांद्रा पश्चिम / BANDRA WEST', 'FLYOVER JUMP ↑');
  g3.position.set(0, 0, -1860);
  scene.add(g3);

  const g4 = createGantrySign('FLYOVER LAUNCH', 'FINISH ↑ 280m');
  g4.position.set(0, 0, -2780);
  scene.add(g4);

  // 4. Flyover Launch Ramp
  const rampShape = new THREE.BoxGeometry(ROAD_WIDTH - 1.2, 0.6, RAMP_LEN);
  const rampMat = new THREE.MeshStandardMaterial({
    color: 0xf5b700,
    emissive: 0xd97706,
    emissiveIntensity: 0.28,
    roughness: 0.5,
  });
  const rampMesh = new THREE.Mesh(rampShape, rampMat);
  const slopeAngle = Math.atan2(RAMP_HEIGHT, RAMP_LEN);
  rampMesh.position.set(0, RAMP_HEIGHT / 2 - 0.1, RAMP_Z - RAMP_LEN / 2);
  rampMesh.rotation.x = slopeAngle;
  scene.add(rampMesh);

  // Checkered Finish Arch
  const finishArch = createFinishArch(ROAD_WIDTH + 2.2);
  finishArch.position.set(0, 0, -LAP_LENGTH);
  scene.add(finishArch);
}
buildMumbaiWorld();

// Player Auto
const playerMesh = createAutoMesh({ bodyColor: 0xf5b700, lowerColor: 0x16181d, isPlayer: true });
scene.add(playerMesh.group);

// Rivals
const rivals = RIVAL_DEFS.map((def) => {
  const auto = createAutoMesh({ bodyColor: 0xf5b700, lowerColor: 0x181a20, stripeColor: def.stripe });
  scene.add(auto.group);
  return {
    ...def,
    ...auto,
    x: LANE_CENTERS[def.lane],
    z: def.startZ,
    speed: def.baseSpeed,
    targetLane: def.lane,
    laneTimer: 1 + Math.random() * 2,
    stunTimer: 0,
    finishTime: null,
    spinAngle: 0,
  };
});

// Dynamic entities
let traffic = [];
let potholes = [];
let pickups = [];
let projectiles = [];
let particles = [];

const particleGeo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
function spawnBurst(x, y, z, color, count = 14, speed = 12) {
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    particles.push({
      mesh,
      vx: (Math.random() - 0.5) * speed,
      vy: Math.random() * speed * 0.9 + 2,
      vz: (Math.random() - 0.5) * speed,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
    });
  }
}

function clearLevelEntities() {
  traffic.forEach((t) => scene.remove(t.mesh));
  potholes.forEach((p) => scene.remove(p.mesh));
  pickups.forEach((p) => scene.remove(p.group));
  projectiles.forEach((pr) => scene.remove(pr.mesh));
  particles.forEach((pt) => scene.remove(pt.mesh));
  traffic = [];
  potholes = [];
  pickups = [];
  projectiles = [];
  particles = [];
}

function populateTrafficAndItems() {
  clearLevelEntities();
  const routes = ['103', '28', '84', 'A-11', '332', '210'];
  const diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.standard;

  for (let z = -95; z > -LAP_LENGTH + 330; z -= diff.trafficStep + Math.random() * 16) {
    // Pick 1–2 occupied lanes leaving plenty of thrilling gaps
    const count = Math.random() < diff.doubleChance ? 2 : 1;
    const used = new Set();
    for (let i = 0; i < count; i++) {
      let lane = Math.floor(Math.random() * 5);
      while (used.has(lane)) lane = Math.floor(Math.random() * 5);
      used.add(lane);

      const roll = Math.random();
      if (roll < 0.36) {
        const mesh = createScooterMesh([0x0ea5e9, 0x8b5cf6, 0x14b8a6, 0xf43f5e][Math.floor(Math.random() * 4)]);
        mesh.position.set(LANE_CENTERS[lane], 0, z);
        scene.add(mesh);
        traffic.push({
          type: 'scooter',
          mesh,
          x: LANE_CENTERS[lane],
          z,
          speed: 14 + Math.random() * 6,
          halfW: 0.72,
          halfL: 1.0,
          passed: false,
          launched: false,
        });
      } else if (roll < 0.72) {
        const mesh = createTaxiMesh();
        mesh.position.set(LANE_CENTERS[lane], 0, z);
        scene.add(mesh);
        traffic.push({
          type: 'taxi',
          mesh,
          x: LANE_CENTERS[lane],
          z,
          speed: 18 + Math.random() * 7,
          halfW: 1.02,
          halfL: 2.1,
          passed: false,
        });
      } else {
        const mesh = createBestBusMesh(routes[Math.floor(Math.random() * routes.length)]);
        mesh.position.set(LANE_CENTERS[lane], 0, z);
        scene.add(mesh);
        traffic.push({
          type: 'bus',
          mesh,
          x: LANE_CENTERS[lane],
          z,
          speed: 13 + Math.random() * 5,
          halfW: 1.32,
          halfL: 3.9,
          passed: false,
        });
      }
    }

    // Boost pickups
    if (Math.random() < 0.48) {
      let lane = Math.floor(Math.random() * 5);
      if (used.has(lane)) lane = (lane + 2) % 5;
      const p = createBoostPickupMesh();
      p.group.position.set(LANE_CENTERS[lane], 0, z - 12);
      scene.add(p.group);
      pickups.push({ ...p, x: LANE_CENTERS[lane], z: z - 12, collected: false });
    }

    // Potholes
    if (Math.random() < diff.potholeChance) {
      const lane = Math.floor(Math.random() * 5);
      if (!used.has(lane)) {
        const ph = createPotholeMesh();
        ph.position.set(LANE_CENTERS[lane], 0, z - 18);
        scene.add(ph);
        potholes.push({ mesh: ph, x: LANE_CENTERS[lane], z: z - 18, hit: false });
      }
    }
  }
}

// Game State
const state = {
  mode: 'title', // title | countdown | racing | paused | finished
  difficulty: 'standard',
  weather: 'sunset',
  elapsed: 0,
  countdownTimer: 0,
  lastCountNum: 4,
  player: {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    speed: 0, // m/s
    boost: 45, // 0..100
    boosting: false,
    roll: 0,
    pitch: 0,
    fare: 23,
    closeCuts: 0,
    scootersLaunched: 0,
    potholeCooldown: 0,
    jumpedRamp: false,
  },
  shake: 0,
  currentZone: 0,
  calloutTimer: 0,
  zoneTimer: 0,
  flashTimer: 0,
  keys: {},
  touch: { left: false, right: false, boost: false },
};

function showCallout(text) {
  calloutEl.textContent = text;
  calloutEl.classList.add('show');
  state.calloutTimer = 1.45;
}

function showZoneBanner(name) {
  zoneBanner.textContent = name;
  zoneBanner.classList.add('show');
  state.zoneTimer = 2.4;
}

function triggerFlash() {
  screenFlash.classList.add('active');
  state.flashTimer = 0.14;
}

function loadPB() {
  try {
    const v = localStorage.getItem(PB_KEY);
    return v ? parseFloat(v) : null;
  } catch {
    return null;
  }
}

function savePB(t) {
  try {
    localStorage.setItem(PB_KEY, String(t));
  } catch {}
}

function refreshBestBadge() {
  const pb = loadPB();
  if (pb !== null && !Number.isNaN(pb)) {
    bestBadge.textContent = `BEST LAP ${formatTime(pb)}`;
    bestBadge.classList.remove('hidden');
  } else {
    bestBadge.classList.add('hidden');
  }
}
refreshBestBadge();

function resetRace() {
  state.elapsed = 0;
  state.countdownTimer = 3.2;
  state.lastCountNum = 4;
  state.currentZone = 0;
  state.shake = 0;
  state.player = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    speed: 0,
    boost: 45,
    boosting: false,
    roll: 0,
    pitch: 0,
    fare: 23,
    closeCuts: 0,
    scootersLaunched: 0,
    potholeCooldown: 0,
    jumpedRamp: false,
  };
  playerMesh.group.position.set(0, 0, 0);
  playerMesh.group.rotation.set(0, 0, 0);
  playerMesh.flagPivot.rotation.x = 0; // Upright before meter down
  playerMesh.flameGroup.visible = false;

  rivals.forEach((r) => {
    r.x = LANE_CENTERS[r.lane];
    r.z = r.startZ;
    r.speed = r.baseSpeed;
    r.targetLane = r.lane;
    r.stunTimer = 0;
    r.finishTime = null;
    r.spinAngle = 0;
    r.group.position.set(r.x, 0, r.z);
    r.group.rotation.set(0, 0, 0);
    r.flagPivot.rotation.x = -1.2;
  });

  populateTrafficAndItems();
  hudPos.textContent = '6';
  hudTimer.textContent = '00:00.0';
  hudSpeed.textContent = '0';
  hudFare.textContent = '₹23';
  boostFill.style.width = '45%';
  progressFill.style.width = '0%';
  progressDot.style.left = '0%';
  speedLines.classList.remove('active');
}

function startRace() {
  sound.init();
  resetRace();
  state.mode = 'countdown';
  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  finishOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  document.body.classList.add('playing');
  showZoneBanner(ZONES[0].name);
}

function togglePause() {
  if (state.mode === 'racing') {
    state.mode = 'paused';
    pauseOverlay.classList.remove('hidden');
    sound.updateEngine(0, false, false);
  } else if (state.mode === 'paused') {
    state.mode = 'racing';
    pauseOverlay.classList.add('hidden');
  }
}

function finishRace() {
  state.mode = 'finished';
  sound.updateEngine(0, false, false);
  speedLines.classList.remove('active');
  document.body.classList.remove('playing');

  const finalTime = state.elapsed;
  const entries = [
    { name: 'YOU (MH 01)', dist: -state.player.z, time: finalTime, isPlayer: true },
    ...rivals.map((r) => ({
      name: r.name,
      dist: -r.z,
      time: r.finishTime !== null ? r.finishTime : finalTime + Math.max(0.4, (LAP_LENGTH - -r.z) / 36),
      isPlayer: false,
    })),
  ];
  entries.sort((a, b) => a.time - b.time);

  const playerRank = entries.findIndex((e) => e.isPlayer) + 1;
  sound.playFinish(playerRank === 1);

  document.getElementById('finish-title').textContent = `${ordinal(playerRank)} PLACE`;
  document.getElementById('stat-time').textContent = formatTime(finalTime);
  document.getElementById('stat-fare').textContent = `₹${Math.floor(state.player.fare)}`;
  document.getElementById('stat-cuts').textContent = String(state.player.closeCuts);

  const pb = loadPB();
  const pbTag = document.getElementById('pb-tag');
  if (pb === null || finalTime < pb) {
    savePB(finalTime);
    pbTag.classList.remove('hidden');
    refreshBestBadge();
  } else {
    pbTag.classList.add('hidden');
  }

  const standingsEl = document.getElementById('finish-standings');
  standingsEl.innerHTML = entries
    .map(
      (e, idx) => `
      <div class="standing-row ${e.isPlayer ? 'player' : ''}">
        <div class="standing-left">
          <span class="standing-pos">${idx + 1}.</span>
          <span>${e.name}</span>
        </div>
        <span class="standing-time">${formatTime(e.time)}</span>
      </div>`
    )
    .join('');

  finishOverlay.classList.remove('hidden');
}

// Launch scooter projectile at rivals ahead!
function launchScooter(item) {
  item.launched = true;
  state.player.scootersLaunched += 1;
  sound.playScooterLaunch();
  spawnBurst(item.x, 1.0, item.z, 0xf97316, 12, 10);
  showCallout('SCOOTER LAUNCHED!');
  state.shake = Math.max(state.shake, 0.35);

  // Pick nearest un-stunned rival ahead as soft homing target
  const target = rivals
    .filter((r) => r.z < state.player.z - 8 && r.stunTimer <= 0)
    .sort((a, b) => b.z - a.z)[0] || null;

  projectiles.push({
    mesh: item.mesh,
    x: item.x,
    y: 0.4,
    z: item.z,
    vx: 0,
    vy: 13.5,
    vz: -96,
    target,
    life: 2.2,
  });
}

function applyWeather(mode) {
  state.weather = mode === 'monsoon' ? 'monsoon' : 'sunset';
  const isRain = state.weather === 'monsoon';
  scene.background = isRain ? monsoonSkyTex : sunsetSkyTex;
  scene.fog.color.setHex(isRain ? 0x3b4d60 : 0xeab67d);
  scene.fog.density = isRain ? 0.0052 : 0.0028;
  sunMesh.visible = !isRain;
  rainPoints.visible = isRain;
  hemiLight.intensity = isRain ? 0.68 : 0.95;
  hemiLight.color.setHex(isRain ? 0xcad8e8 : 0xffe8c8);
  sunLight.intensity = isRain ? 0.65 : 1.55;
  sunLight.color.setHex(isRain ? 0xc5d9ef : 0xffdfb0);
  roadMesh.material.roughness = isRain ? 0.28 : 0.88;
  roadMesh.material.metalness = isRain ? 0.35 : 0.05;
  seaMesh.material.color.setHex(isRain ? 0x1e3a4c : 0x0e7490);
  btnWeather.textContent = isRain ? '🌧' : '☀';
  document.querySelectorAll('#weather-group .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.weather === state.weather);
  });
}

// Difficulty selector
document.querySelectorAll('#difficulty-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.difficulty = btn.dataset.diff || 'standard';
    document.querySelectorAll('#difficulty-group .seg-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    populateTrafficAndItems();
  });
});

// Weather selector
document.querySelectorAll('#weather-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    applyWeather(btn.dataset.weather);
  });
});

// Input Listeners
window.addEventListener('keydown', (e) => {
  state.keys[e.code] = true;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === 'KeyH' && state.mode === 'racing') {
    sound.init();
    sound.playHorn();
    showCallout('PEE-POOO!');
    // Nearby scooters slightly swerve on horn!
    traffic.forEach((t) => {
      if (t.type === 'scooter' && !t.launched && t.z < state.player.z && t.z > state.player.z - 36) {
        const push = t.x >= state.player.x ? 1.2 : -1.2;
        t.x = THREE.MathUtils.clamp(t.x + push, -MAX_X, MAX_X);
      }
    });
  }
  if (e.code === 'KeyR') {
    applyWeather(state.weather === 'monsoon' ? 'sunset' : 'monsoon');
    if (state.mode === 'racing') {
      showCallout(state.weather === 'monsoon' ? 'MONSOON RAIN!' : 'GOLDEN HOUR');
    }
  }
  if (e.code === 'KeyM') {
    const m = sound.toggleMute();
    btnMute.textContent = m ? '🔇' : '🔊';
  }
  if ((e.code === 'KeyP' || e.code === 'Escape') && (state.mode === 'racing' || state.mode === 'paused')) {
    togglePause();
  }
});

window.addEventListener('keyup', (e) => {
  state.keys[e.code] = false;
});

btnStart.addEventListener('click', startRace);
btnRaceAgain.addEventListener('click', startRace);
btnPause.addEventListener('click', togglePause);
btnResume.addEventListener('click', togglePause);
btnRestartPause.addEventListener('click', startRace);
btnWeather.addEventListener('click', () => {
  applyWeather(state.weather === 'monsoon' ? 'sunset' : 'monsoon');
  if (state.mode === 'racing') {
    showCallout(state.weather === 'monsoon' ? 'MONSOON RAIN!' : 'GOLDEN HOUR');
  }
});
btnMute.addEventListener('click', () => {
  sound.init();
  const m = sound.toggleMute();
  btnMute.textContent = m ? '🔇' : '🔊';
});

// Touch bindings
function bindTouch(id, key) {
  const el = document.getElementById(id);
  const on = (e) => {
    e.preventDefault();
    state.touch[key] = true;
  };
  const off = (e) => {
    e.preventDefault();
    state.touch[key] = false;
  };
  el.addEventListener('touchstart', on, { passive: false });
  el.addEventListener('touchend', off, { passive: false });
  el.addEventListener('touchcancel', off, { passive: false });
  el.addEventListener('mousedown', on);
  el.addEventListener('mouseup', off);
  el.addEventListener('mouseleave', off);
}
bindTouch('touch-left', 'left');
bindTouch('touch-right', 'right');
bindTouch('touch-boost', 'boost');

document.getElementById('touch-horn').addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (state.mode === 'racing') {
    sound.init();
    sound.playHorn();
    showCallout('PEE-POOO!');
  }
}, { passive: false });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Populate background traffic for live title screen preview
populateTrafficAndItems();

// Main loop
const clock = new THREE.Clock();
let titleTime = 0;

function update(dt) {
  // Transient timers
  if (state.calloutTimer > 0) {
    state.calloutTimer -= dt;
    if (state.calloutTimer <= 0) calloutEl.classList.remove('show');
  }
  if (state.zoneTimer > 0) {
    state.zoneTimer -= dt;
    if (state.zoneTimer <= 0) zoneBanner.classList.remove('show');
  }
  if (state.flashTimer > 0) {
    state.flashTimer -= dt;
    if (state.flashTimer <= 0) screenFlash.classList.remove('active');
  }

  // Title screen live camera glide over Marine Drive
  if (state.mode === 'title') {
    titleTime += dt;
    const camX = Math.sin(titleTime * 0.35) * 3.8 + 1.2;
    camera.position.set(camX, 3.8 + Math.sin(titleTime * 0.5) * 0.3, 8.2);
    camera.lookAt(0, 1.4, -18);
    playerMesh.group.position.set(0, Math.sin(titleTime * 4) * 0.02, 0);
    sunMesh.position.z = -420;
    if (rainPoints.visible) {
      rainPoints.position.set(0, 0, 0);
      const pos = rainGeo.attributes.position.array;
      for (let i = 0; i < RAIN_COUNT; i++) {
        pos[i * 3 + 1] -= 32 * dt;
        if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 28;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    return;
  }

  if (state.mode === 'paused' || state.mode === 'finished') {
    return;
  }

  // Countdown phase
  if (state.mode === 'countdown') {
    state.countdownTimer -= dt;
    const num = Math.ceil(state.countdownTimer);
    if (num !== state.lastCountNum && num >= 1 && num <= 3) {
      state.lastCountNum = num;
      countdownEl.textContent = String(num);
      countdownEl.classList.add('show');
      sound.playCountdown(false);
    }
    if (state.countdownTimer <= 0) {
      state.mode = 'racing';
      countdownEl.textContent = 'METER DOWN!';
      sound.playCountdown(true);
      playerMesh.flagPivot.rotation.x = -1.25; // Flip meter flag down!
      setTimeout(() => countdownEl.classList.remove('show'), 750);
    }
    // Chase camera eases in
    camera.position.lerp(new THREE.Vector3(0, 4.1, 8.4), dt * 4);
    camera.lookAt(0, 1.4, -16);
    sound.updateEngine(0.15, false, true);
    return;
  }

  // === RACING ===
  state.elapsed += dt;
  const p = state.player;
  if (p.potholeCooldown > 0) p.potholeCooldown -= dt;

  // Steering input
  const left = state.keys.ArrowLeft || state.keys.KeyA || state.touch.left;
  const right = state.keys.ArrowRight || state.keys.KeyD || state.touch.right;
  const gas = state.keys.ArrowUp || state.keys.KeyW;
  const brake = state.keys.ArrowDown || state.keys.KeyS;
  const wantBoost = state.keys.Space || state.keys.ShiftLeft || state.keys.ShiftRight || state.touch.boost;

  const steerInput = (right ? 1 : 0) - (left ? 1 : 0);
  const steerSpeed = 16.5;
  const grip = state.weather === 'monsoon' ? 6.8 : 10.5;
  p.vx = THREE.MathUtils.lerp(p.vx, steerInput * steerSpeed, Math.min(1, dt * grip));
  p.x = THREE.MathUtils.clamp(p.x + p.vx * dt, -MAX_X, MAX_X);

  // Boost logic
  p.boosting = Boolean(wantBoost && p.boost > 1);
  if (p.boosting) {
    p.boost = Math.max(0, p.boost - dt * 36);
    speedLines.classList.add('active');
    playerMesh.flameGroup.visible = true;
    const pulse = 0.9 + Math.random() * 0.35;
    playerMesh.flameGroup.scale.set(1, 1, pulse);
  } else {
    speedLines.classList.remove('active');
    playerMesh.flameGroup.visible = false;
  }

  // Longitudinal speed (auto-cruise feel so player always rips forward smoothly!)
  const cruiseSpeed = gas ? 46.5 : 38.5;
  const targetSpeed = brake ? 18 : p.boosting ? 61 : cruiseSpeed;
  const accelRate = p.boosting ? 32 : brake ? 28 : 16;
  p.speed = THREE.MathUtils.lerp(p.speed, targetSpeed, Math.min(1, dt * (accelRate * 0.14)));

  p.z -= p.speed * dt;
  p.fare += (p.speed * dt) * 0.19;

  // Flyover Ramp vertical physics
  const rampEndZ = RAMP_Z - RAMP_LEN;
  if (p.z <= RAMP_Z && p.z >= rampEndZ && p.y <= RAMP_HEIGHT + 0.5) {
    const t = (RAMP_Z - p.z) / RAMP_LEN;
    p.y = Math.max(p.y, t * RAMP_HEIGHT);
    if (!p.jumpedRamp && t > 0.85) {
      p.jumpedRamp = true;
      p.vy = 16.5;
      p.boost = Math.min(100, p.boost + 30);
      sound.playJump();
      showCallout('FLYOVER AIRTIME!');
      spawnBurst(p.x, p.y, p.z + 1, 0xf5b700, 16, 10);
    }
  } else if (p.y > 0 || p.vy !== 0) {
    p.vy -= 26 * dt;
    p.y += p.vy * dt;
    if (p.y <= 0) {
      p.y = 0;
      p.vy = 0;
      if (p.jumpedRamp) state.shake = Math.max(state.shake, 0.3);
    }
  }

  // Update player mesh transforms & wheel spin
  p.roll = THREE.MathUtils.lerp(p.roll, -steerInput * 0.14, Math.min(1, dt * 10));
  p.pitch = THREE.MathUtils.lerp(p.pitch, p.vy * 0.02 + (p.boosting ? 0.05 : 0), Math.min(1, dt * 8));
  playerMesh.group.position.set(p.x, p.y, p.z);
  playerMesh.group.rotation.set(p.pitch, -steerInput * 0.08, p.roll);
  playerMesh.wheels.forEach((w) => (w.rotation.x -= p.speed * dt * 1.4));

  // Move sea, sun & rain with player for seamless horizon
  seaMesh.position.z = p.z - 420;
  sunMesh.position.z = p.z - 420;
  sunLight.position.set(-70, 85, p.z - 40);
  sunLight.target.position.set(0, 0, p.z - 30);

  if (rainPoints.visible) {
    rainPoints.position.set(p.x, 0, p.z);
    const pos = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_COUNT; i++) {
      pos[i * 3 + 1] -= 36 * dt;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 28;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  // Zone transitions
  const dist = -p.z;
  for (let i = ZONES.length - 1; i >= 0; i--) {
    if (dist >= ZONES[i].start) {
      if (state.currentZone !== i) {
        state.currentZone = i;
        showZoneBanner(ZONES[i].name);
      }
      break;
    }
  }

  // Update Rivals AI
  const diffMult = (DIFFICULTIES[state.difficulty] || DIFFICULTIES.standard).rivalMult;
  let playerRank = 1;
  rivals.forEach((r) => {
    if (r.stunTimer > 0) {
      r.stunTimer -= dt;
      r.speed = THREE.MathUtils.lerp(r.speed, 10, dt * 5);
      r.spinAngle += dt * 12;
      r.group.rotation.y = r.spinAngle;
    } else {
      r.spinAngle = THREE.MathUtils.lerp(r.spinAngle, 0, dt * 8);
      r.group.rotation.y = r.spinAngle;
      // Gentle rubber banding keeps pack lively
      const gap = p.z - r.z; // positive if rival is ahead
      const rubber = gap > 85 ? -4.5 : gap < -55 ? 5.2 : 0;
      const desired = r.baseSpeed * diffMult + rubber;
      r.speed = THREE.MathUtils.lerp(r.speed, desired, dt * 1.6);

      r.laneTimer -= dt;
      if (r.laneTimer <= 0) {
        r.laneTimer = 1.6 + Math.random() * 2.4;
        r.targetLane = Math.floor(Math.random() * 5);
      }
      const tx = LANE_CENTERS[r.targetLane];
      r.x = THREE.MathUtils.lerp(r.x, tx, dt * 2.6);
    }

    r.z -= r.speed * dt;
    r.group.position.set(r.x, 0, r.z);
    r.wheels.forEach((w) => (w.rotation.x -= r.speed * dt * 1.3));

    if (r.z <= -LAP_LENGTH && r.finishTime === null) {
      r.finishTime = state.elapsed;
    }
    if (r.z < p.z) playerRank += 1;
  });

  // Update Traffic & Collisions
  traffic.forEach((t) => {
    if (t.launched) return;
    t.z -= t.speed * dt;
    t.mesh.position.set(t.x, 0, t.z);

    const dx = Math.abs(p.x - t.x);
    const dz = Math.abs(p.z - t.z);

    if (p.y < 1.8) {
      if (dx < t.halfW + 0.65 && dz < t.halfL + 1.05) {
        if (t.type === 'scooter') {
          launchScooter(t);
        } else {
          // Glancing bump off bus/taxi
          p.speed = Math.max(16, p.speed * 0.58);
          p.x += p.x >= t.x ? 1.5 : -1.5;
          p.x = THREE.MathUtils.clamp(p.x, -MAX_X, MAX_X);
          state.shake = Math.max(state.shake, 0.45);
          sound.playPothole();
          spawnBurst(p.x, 0.9, p.z - 1, 0xfef08a, 10, 8);
          showCallout('BUMP!');
        }
      } else if (
        !t.passed &&
        t.z > p.z + 1.0 &&
        t.z < p.z + 7.5 &&
        dx < t.halfW + 2.4 &&
        p.speed > 26
      ) {
        t.passed = true;
        p.closeCuts += 1;
        p.boost = Math.min(100, p.boost + 18);
        sound.playNearMiss();
        showCallout('CLOSE CUT! +NITRO');
      }
    }
  });

  // Update Airborne Scooter Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    pr.life -= dt;
    pr.vy -= 20 * dt;
    pr.y += pr.vy * dt;
    if (pr.y < 0.25) {
      pr.y = 0.25;
      pr.vy = Math.abs(pr.vy) * 0.55;
    }
    pr.z += pr.vz * dt;
    if (pr.target && pr.target.stunTimer <= 0) {
      pr.x = THREE.MathUtils.lerp(pr.x, pr.target.x, dt * 5.2);
      if (Math.abs(pr.z - pr.target.z) < 4.5 && Math.abs(pr.x - pr.target.x) < 2.6) {
        pr.target.stunTimer = 2.5;
        sound.playExplosion();
        triggerFlash();
        state.shake = Math.max(state.shake, 0.6);
        spawnBurst(pr.target.x, 1.4, pr.target.z, 0xff7a00, 26, 16);
        spawnBurst(pr.target.x, 1.8, pr.target.z, 0xfef08a, 16, 12);
        showCallout(`${pr.target.name.toUpperCase()} STUNNED!`);
        p.boost = Math.min(100, p.boost + 24);
        scene.remove(pr.mesh);
        projectiles.splice(i, 1);
        continue;
      }
    }
    pr.mesh.position.set(pr.x, pr.y, pr.z);
    pr.mesh.rotation.x += dt * 10;
    pr.mesh.rotation.z += dt * 8;
    if (pr.life <= 0) {
      scene.remove(pr.mesh);
      projectiles.splice(i, 1);
    }
  }

  // Update Potholes
  potholes.forEach((ph) => {
    if (ph.hit || p.y > 0.6 || p.potholeCooldown > 0) return;
    if (Math.abs(p.x - ph.x) < 1.35 && Math.abs(p.z - ph.z) < 1.65) {
      ph.hit = true;
      p.potholeCooldown = 0.6;
      p.speed = Math.max(18, p.speed * 0.72);
      p.vy = 4.2;
      state.shake = Math.max(state.shake, 0.35);
      sound.playPothole();
      spawnBurst(ph.x, 0.4, ph.z, 0x94a3b8, 12, 9);
      showCallout('POTHOLE!');
    }
  });

  // Update Boost Pickups
  pickups.forEach((pk) => {
    if (pk.collected) return;
    pk.core.rotation.y += dt * 2.8;
    pk.ring.rotation.y -= dt * 2.0;
    pk.group.position.y = Math.sin(state.elapsed * 4 + pk.z) * 0.16;
    if (Math.abs(p.x - pk.x) < 1.7 && Math.abs(p.z - pk.z) < 2.2) {
      pk.collected = true;
      pk.group.visible = false;
      p.boost = Math.min(100, p.boost + 34);
      p.speed = Math.min(62, p.speed + 6);
      sound.playPickup();
      spawnBurst(pk.x, 1.2, pk.z, 0x22c55e, 14, 9);
      showCallout('+NITRO CHARGE');
    }
  });

  // Update Particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    pt.vy -= 22 * dt;
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += pt.vz * dt;
    pt.mesh.rotation.x += dt * 8;
    pt.mesh.material.opacity = Math.max(0, pt.life / pt.maxLife);
    if (pt.life <= 0) {
      scene.remove(pt.mesh);
      particles.splice(i, 1);
    }
  }

  // Dynamic chase camera
  const targetFov = p.boosting ? 76 : 62 + Math.min(8, (p.speed / 60) * 8);
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 6);
  camera.updateProjectionMatrix();

  state.shake = Math.max(0, state.shake - dt * 1.9);
  const sx = (Math.random() - 0.5) * state.shake;
  const sy = (Math.random() - 0.5) * state.shake;
  const camTargetPos = new THREE.Vector3(
    p.x * 0.72 + sx,
    4.1 + p.y * 0.65 + sy,
    p.z + (p.boosting ? 9.6 : 8.5)
  );
  camera.position.lerp(camTargetPos, Math.min(1, dt * 9));
  camera.lookAt(p.x * 0.5, 1.4 + p.y * 0.5, p.z - 22);

  // Audio update
  sound.updateEngine(Math.min(1, p.speed / 55), p.boosting, true);

  // HUD updates
  const kmh = Math.round(p.speed * 2.85);
  hudPos.textContent = String(playerRank);
  hudTimer.textContent = formatTime(state.elapsed);
  hudSpeed.textContent = String(kmh);
  hudFare.textContent = `₹${Math.floor(p.fare)}`;
  boostFill.style.width = `${p.boost}%`;
  boostLabel.textContent = p.boost >= 20 ? 'READY' : 'CHARGE';

  const pct = THREE.MathUtils.clamp((dist / LAP_LENGTH) * 100, 0, 100);
  progressFill.style.width = `${pct}%`;
  progressDot.style.left = `${pct}%`;

  // Finish check
  if (dist >= LAP_LENGTH) {
    finishRace();
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  update(dt);
  renderer.render(scene, camera);
}

animate();
