import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { SoundEngine } from './audio.js';
import {
  createRoadTexture,
  createCurbTexture,
  createZebraCrossingMesh,
  createAutoMesh,
  createBestBusMesh,
  createTaxiMesh,
  createScooterMesh,
  createPotholeMesh,
  createBoostPickupMesh,
  createBuntingMesh,
  createMarketStallMesh,
  createTrafficSignalMesh,
  createChevronSignMesh,
  createPalmTreeMesh,
  createGantrySign,
  createFinishArch,
  createGatewayOfIndiaMesh,
  createCstStationMesh,
  createWetRoadRoughnessMap,
  createStringLightsMesh,
  createGlowingShopSignMesh,
} from './models.js';

const ROAD_WIDTH = 19.5;
const LANE_CENTERS = [-7.2, -3.6, 0, 3.6, 7.2];
const MAX_X = 8.1;
const RAMP_LEN = 30;
const RAMP_HEIGHT = 4.2;

const ROUTES = {
  coastal: {
    id: 'coastal',
    name: 'Coastal Classic',
    tagline: 'Marine Drive → Bandra-Worli Sea Link → Bandra Market → Flyover Jump.',
    length: 3200,
    rampZ: -2920,
    fogColor: 0xd8e8dc,
    seaColor: 0x0ea5a4,
    sunColor: 0xfff3c4,
    skyStops: [[0.0, '#1fa2bc'], [0.34, '#4cc4d4'], [0.62, '#b6e6d8'], [0.82, '#f5e1b8'], [1.0, '#f7d89c']],
    zones: [
      { start: 0, name: 'MARINE DRIVE' },
      { start: 900, name: 'BANDRA-WORLI SEA LINK' },
      { start: 1850, name: 'BANDRA MARKET' },
      { start: 2650, name: 'FLYOVER RAMP' },
    ],
    gantries: [
      { z: -240, top: 'मरीन ड्राइव्ह / MARINE DRIVE', bot: 'वरळी सी लिंक ↑ 850m' },
      { z: -900, top: 'वरळी सी लिंक / WORLI SEA LINK', bot: 'बांद्रा मार्केट ↑' },
      { z: -1860, top: 'बांद्रा पश्चिम / BANDRA WEST', bot: 'FLYOVER JUMP ↑' },
      { z: -2780, top: 'FLYOVER LAUNCH', bot: 'FINISH ↑ 280m' },
    ],
  },
  juhu: {
    id: 'juhu',
    name: 'Juhu Sunset',
    tagline: 'Juhu Beach Rd → Versova Promenade → Link Road → Andheri Flyover.',
    length: 2800,
    rampZ: -2520,
    fogColor: 0xf4cfb0,
    seaColor: 0x0f766e,
    sunColor: 0xffd07b,
    skyStops: [[0.0, '#2c5385'], [0.32, '#c86b68'], [0.6, '#f4976c'], [0.82, '#fbd18e'], [1.0, '#ffe4a8']],
    zones: [
      { start: 0, name: 'JUHU BEACH RD' },
      { start: 780, name: 'VERSOVA PROMENADE' },
      { start: 1620, name: 'LINK ROAD' },
      { start: 2300, name: 'ANDHERI FLYOVER' },
    ],
    gantries: [
      { z: -220, top: 'जुहू चौपाटी / JUHU BEACH', bot: 'वर्सोवा ↑ 560m' },
      { z: -780, top: 'वर्सोवा / VERSOVA', bot: 'लिंक रोड ↑' },
      { z: -1620, top: 'लिंक रोड / LINK ROAD', bot: 'ANDHERI FLYOVER ↑' },
      { z: -2380, top: 'ANDHERI FLYOVER', bot: 'FINISH ↑ 280m' },
    ],
  },
  bkc: {
    id: 'bkc',
    name: 'BKC Express',
    tagline: 'Bandra-Kurla Complex → Lower Parel → Worli Sea Face → MTHL Ramp.',
    length: 3000,
    rampZ: -2720,
    fogColor: 0xcbe0ee,
    seaColor: 0x0284c7,
    sunColor: 0xfef3c7,
    skyStops: [[0.0, '#0f3d6e'], [0.34, '#2a7ab0'], [0.64, '#7cc0df'], [0.85, '#cfe8f5'], [1.0, '#eef7fc']],
    zones: [
      { start: 0, name: 'BANDRA-KURLA COMPLEX' },
      { start: 850, name: 'LOWER PAREL' },
      { start: 1750, name: 'WORLI SEA FACE' },
      { start: 2480, name: 'MTHL RAMP' },
    ],
    gantries: [
      { z: -240, top: 'बीकेसी / BKC EXPRESS', bot: 'लोअर परळ ↑ 600m' },
      { z: -850, top: 'लोअर परळ / LOWER PAREL', bot: 'वरळी सी फेस ↑' },
      { z: -1750, top: 'वरळी सी फेस / WORLI', bot: 'MTHL RAMP ↑' },
      { z: -2580, top: 'MTHL LAUNCH', bot: 'FINISH ↑ 280m' },
    ],
  },
  colaba: {
    id: 'colaba',
    name: 'Colaba–CST',
    tagline: 'Colaba Causeway → Flora Fountain → CST Heritage → JJ Flyover.',
    length: 2600,
    rampZ: -2320,
    fogColor: 0xeed9be,
    seaColor: 0x0e7490,
    sunColor: 0xffdf91,
    skyStops: [[0.0, '#1e6e8c'], [0.36, '#58b3bf'], [0.66, '#f0cfa0'], [0.86, '#f7dba7'], [1.0, '#fde68a']],
    zones: [
      { start: 0, name: 'COLABA CAUSEWAY' },
      { start: 700, name: 'FLORA FOUNTAIN' },
      { start: 1450, name: 'CST HERITAGE' },
      { start: 2100, name: 'JJ FLYOVER' },
    ],
    gantries: [
      { z: -200, top: 'कुलाबा / COLABA CAUSEWAY', bot: 'फ्लोरा फाउंटन ↑' },
      { z: -700, top: 'फ्लोरा फाउंटन / FORT', bot: 'सीएसटी ↑ 750m' },
      { z: -1450, top: 'छत्रपती शिवाजी / CST', bot: 'JJ FLYOVER ↑' },
      { z: -2180, top: 'JJ FLYOVER JUMP', bot: 'FINISH ↑ 280m' },
    ],
  },
};

let activeRoute = ROUTES.coastal;
let LAP_LENGTH = activeRoute.length;
let RAMP_Z = activeRoute.rampZ;
let ZONES = activeRoute.zones;
const pbKeyFor = (id) => `meter_down_mumbai_pb_${id}_v1`;

const DIFFICULTIES = {
  easy: { label: 'Easy', trafficStep: 46, doubleChance: 0.25, potholeChance: 0.22, rivalMult: 0.88 },
  standard: { label: 'Standard', trafficStep: 34, doubleChance: 0.42, potholeChance: 0.36, rivalMult: 1.0 },
  rush: { label: 'Rush Hour', trafficStep: 25, doubleChance: 0.62, potholeChance: 0.52, rivalMult: 1.1 },
};

const RIVAL_DEFS = [
  { name: 'Raju Bhai', stripe: 0xef4444, startZ: -10, lane: 0, baseSpeed: 37.5 },
  { name: 'Pintya', stripe: 0x0ea5e9, startZ: -17, lane: 1, baseSpeed: 38.6 },
  { name: 'Chhotu', stripe: 0x22c55e, startZ: -24, lane: 2, baseSpeed: 39.8 },
  { name: 'Anna', stripe: 0xa855f7, startZ: -31, lane: 3, baseSpeed: 40.8 },
  { name: 'Sallu', stripe: 0xf97316, startZ: -38, lane: 4, baseSpeed: 41.6 },
  { name: 'Bablu', stripe: 0xec4899, startZ: -46, lane: 1, baseSpeed: 42.4 },
  { name: 'Mangesh', stripe: 0x14b8a6, startZ: -54, lane: 3, baseSpeed: 43.2 },
  { name: 'Rocky', stripe: 0xeab308, startZ: -62, lane: 0, baseSpeed: 43.8 },
  { name: 'Kiran', stripe: 0x6366f1, startZ: -70, lane: 2, baseSpeed: 44.4 },
  { name: 'Vicky', stripe: 0xdc2626, startZ: -78, lane: 4, baseSpeed: 45.2 },
];

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const h = Math.floor((sec % 1) * 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(h).padStart(2, '0')}`;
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
const dialNeedle = document.getElementById('dial-needle');
const dialTicks = document.getElementById('dial-ticks');
const trackPath = document.getElementById('track-path');
const minimapDot = document.getElementById('minimap-dot');
const comboBadge = document.getElementById('combo-badge');
const countdownEl = document.getElementById('countdown');
const calloutEl = document.getElementById('callout');
const zoneBanner = document.getElementById('zone-banner');
const speedLines = document.getElementById('speed-lines');
const screenFlash = document.getElementById('screen-flash');
const bestBadge = document.getElementById('best-badge');

const btnStart = document.getElementById('btn-start');
const btnMusicTitle = document.getElementById('btn-music-title');
const btnMusicPause = document.getElementById('btn-music-pause');
const btnMenuPause = document.getElementById('btn-menu-pause');
const boostChevs = Array.from(document.querySelectorAll('#boost-chevrons .b-chev'));
const btnWeather = document.getElementById('btn-weather');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');
const btnResume = document.getElementById('btn-resume');
const btnRestartPause = document.getElementById('btn-restart-pause');
const btnRaceAgain = document.getElementById('btn-race-again');

// Build crisp speedometer dial ticks
if (dialTicks) {
  for (let i = 0; i <= 10; i++) {
    const deg = 142 + (i / 10) * 256;
    const rad = (deg * Math.PI) / 180;
    const r1 = 42;
    const r2 = i % 2 === 0 ? 49 : 46;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', String(60 + Math.cos(rad) * r1));
    line.setAttribute('y1', String(60 + Math.sin(rad) * r1));
    line.setAttribute('x2', String(60 + Math.cos(rad) * r2));
    line.setAttribute('y2', String(60 + Math.sin(rad) * r2));
    dialTicks.appendChild(line);
  }
}

const trackLength = trackPath ? trackPath.getTotalLength() : 1;

const sound = new SoundEngine();

// Scene setup — Bright sunlit stylized Mumbai arcade aesthetic!
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd8e8dc, 0.0024);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 650);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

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

let sunsetSkyTex = makeSkyTex(activeRoute.skyStops);

const monsoonSkyTex = makeSkyTex([
  [0.0, '#131d2a'],
  [0.38, '#28394c'],
  [0.68, '#41556a'],
  [1.0, '#5a6f82'],
]);

const nightSkyTex = makeSkyTex([
  [0.0, '#0a0e17'],
  [0.38, '#171d2c'],
  [0.7, '#2d2934'],
  [1.0, '#4f3a34'],
]);

const wetRoadMap = createWetRoadRoughnessMap();

function updateEnvMap(skyTex, floorHex = 0x555b62) {
  const p = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(
    new THREE.SphereGeometry(50, 16, 12),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  ));
  const f = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshBasicMaterial({ color: floorHex, side: THREE.DoubleSide })
  );
  f.rotation.x = Math.PI * 0.5;
  s.add(f);
  if (scene.environment) scene.environment.dispose();
  scene.environment = p.fromScene(s, 0.04).texture;
  p.dispose();
}

function buildSky() {
  scene.background = sunsetSkyTex;
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(24, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false })
  );
  sun.position.set(-150, 72, -430);
  scene.add(sun);
  return sun;
}
const sunMesh = buildSky();

// Floating festive confetti / marigold petals in the breeze
const CONFETTI_COUNT = 220;
const confettiGeo = new THREE.BufferGeometry();
const confettiPos = new Float32Array(CONFETTI_COUNT * 3);
const confettiColors = new Float32Array(CONFETTI_COUNT * 3);
const petalPalette = [
  new THREE.Color(0xffcb05),
  new THREE.Color(0xf43f5e),
  new THREE.Color(0xf97316),
  new THREE.Color(0xfff8e7),
  new THREE.Color(0x10b981),
];
for (let i = 0; i < CONFETTI_COUNT; i++) {
  confettiPos[i * 3] = (Math.random() - 0.5) * 42;
  confettiPos[i * 3 + 1] = Math.random() * 14 + 0.5;
  confettiPos[i * 3 + 2] = -Math.random() * 68 + 12;
  const col = petalPalette[i % petalPalette.length];
  confettiColors[i * 3] = col.r;
  confettiColors[i * 3 + 1] = col.g;
  confettiColors[i * 3 + 2] = col.b;
}
confettiGeo.setAttribute('position', new THREE.BufferAttribute(confettiPos, 3));
confettiGeo.setAttribute('color', new THREE.BufferAttribute(confettiColors, 3));
const confettiPoints = new THREE.Points(
  confettiGeo,
  new THREE.PointsMaterial({ size: 0.34, vertexColors: true, transparent: true, opacity: 0.85 })
);
scene.add(confettiPoints);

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
  new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.24, transparent: true, opacity: 0.68 })
);
rainPoints.visible = false;
scene.add(rainPoints);

// Realistic sky environment reflections for glossy black clearcoat, yellow paint & chrome
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.add(new THREE.Mesh(
  new THREE.SphereGeometry(50, 16, 12),
  new THREE.MeshBasicMaterial({ map: sunsetSkyTex, side: THREE.BackSide })
));
const envFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshBasicMaterial({ color: 0x555b62, side: THREE.DoubleSide })
);
envFloor.rotation.x = Math.PI * 0.5;
envScene.add(envFloor);
scene.environment = pmrem.fromScene(envScene, 0.04).texture;
pmrem.dispose();

// Bright Sunlit Arcade Lighting + Rim Light for glossy Bajaj RE contours
const hemiLight = new THREE.HemisphereLight(0xeef9ff, 0x736858, 1.05);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff1cc, 1.5);
sunLight.position.set(-55, 88, -32);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 220;
const sBound = 45;
sunLight.shadow.camera.left = -sBound;
sunLight.shadow.camera.right = sBound;
sunLight.shadow.camera.top = sBound;
sunLight.shadow.camera.bottom = -sBound;

const rimLight = new THREE.DirectionalLight(0xcbe8ff, 0.65);
rimLight.position.set(28, 34, 48);
scene.add(rimLight);
scene.add(sunLight);
scene.add(sunLight.target);

// Road surface
const roadTex = createRoadTexture();
const roadMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(ROAD_WIDTH, LAP_LENGTH + 400),
  new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82, metalness: 0.04 })
);
roadMesh.rotation.x = -Math.PI * 0.5;
roadMesh.position.set(0, 0, -LAP_LENGTH / 2 + 60);
roadMesh.receiveShadow = true;
scene.add(roadMesh);

// Iconic Black & Yellow Striped Curbs
const curbTex = createCurbTexture();
const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.78 });
[-ROAD_WIDTH / 2 - 0.55, ROAD_WIDTH / 2 + 0.55].forEach((cx) => {
  const curb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, LAP_LENGTH + 400), curbMat);
  curb.position.set(cx, 0.17, -LAP_LENGTH / 2 + 60);
  curb.receiveShadow = true;
  scene.add(curb);
});

// Arabian Sea water plane
const seaMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(900, 1400),
  new THREE.MeshStandardMaterial({
    color: 0x0ea5a4,
    roughness: 0.25,
    metalness: 0.45,
    emissive: 0x0d5c63,
    emissiveIntensity: 0.2,
  })
);
seaMesh.rotation.x = -Math.PI * 0.5;
seaMesh.position.set(-140, -1.6, -500);
scene.add(seaMesh);

const worldGroup = new THREE.Group();
scene.add(worldGroup);

function clearWorldGroup() {
  while (worldGroup.children.length > 0) {
    worldGroup.remove(worldGroup.children[0]);
  }
}

// Build vibrant sunlit Mumbai world for the active route
function buildMumbaiWorld(route = activeRoute) {
  clearWorldGroup();
  const len = route.length;
  const rampZ = route.rampZ;
  const add = (obj) => worldGroup.add(obj);

  const decoColors = [0xf6e6cf, 0xf2c8a2, 0xe8d5b7, 0xd8e8f0, 0xf9e5a6, 0xe4b5a2];
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xede6d6, roughness: 0.78 });
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.48, metalness: 0.08 });
  const cableMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const groundMat = new THREE.MeshStandardMaterial({ color: route.id === 'bkc' ? 0x64748b : 0x8b8678, roughness: 0.92 });
  const stallColors = [0xdc2626, 0x0f766e, 0xea580c, 0x16a34a];

  if (route.id === 'coastal') {
    const mdLand = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 950), groundMat);
    mdLand.position.set(65, -0.62, -450);
    add(mdLand);
    const bandraLand = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 1500), groundMat);
    bandraLand.position.set(65, -0.62, -2600);
    add(bandraLand);

    // 1. Marine Drive
    for (let z = 30; z >= -890; z -= 36) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 36), wallMat);
      wall.position.set(-11.2, 0.52, z);
      add(wall);
      const bH = 14 + Math.random() * 24;
      const bW = 14 + Math.random() * 10;
      const bD = 20 + Math.random() * 8;
      const bld = new THREE.Mesh(
        new THREE.BoxGeometry(bW, bH, bD),
        new THREE.MeshStandardMaterial({ color: decoColors[Math.floor(Math.random() * decoColors.length)], roughness: 0.72 })
      );
      bld.position.set(22 + bW / 2, bH / 2 - 0.1, z);
      add(bld);
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(bW + 0.25, 1.1, bD - 3),
        new THREE.MeshStandardMaterial({ color: 0x3f4c59, roughness: 0.45 })
      );
      band.position.set(22 + bW / 2, bH * 0.58, z);
      add(band);
      if (Math.abs(z) % 72 < 36) {
        const palm = createPalmTreeMesh(0.95 + Math.random() * 0.35);
        palm.position.set(13.2, 0, z);
        add(palm);
      }
      if (z < -40 && Math.abs(z) % 144 < 36) {
        const zebra = createZebraCrossingMesh(ROAD_WIDTH);
        zebra.position.set(0, 0.03, z);
        add(zebra);
        const sig = createTrafficSignalMesh();
        sig.position.set(10.8, 0, z);
        add(sig);
      }
      if (z < -20 && Math.abs(z) % 108 < 36) {
        const bunt = createBuntingMesh(23);
        bunt.position.set(0, 0, z);
        add(bunt);
      }
    }

    // 2. Bandra-Worli Sea Link
    for (let z = -900; z >= -1840; z -= 24) {
      [-10.6, 10.6].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 24), pylonMat);
        rail.position.set(rx, 0.55, z);
        add(rail);
      });
    }
    [-1160, -1560].forEach((pz) => {
      const tower = new THREE.Group();
      tower.position.set(0, 0, pz);
      [-13.5, 13.5].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.8, 56, 3.6), pylonMat);
        leg.position.set(lx * 0.82, 26, 0);
        leg.rotation.z = lx > 0 ? 0.19 : -0.19;
        tower.add(leg);
      });
      [22, 42].forEach((cy) => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(cy === 22 ? 22 : 14, 2.2, 3.2), pylonMat);
        beam.position.set(0, cy, 0);
        tower.add(beam);
      });
      for (let i = 1; i <= 7; i++) {
        const dist = i * 16;
        const topY = 26 + i * 3.8;
        [-10.8, 10.8].forEach((sx) => {
          [1, -1].forEach((dir) => {
            const p1 = new THREE.Vector3(sx, topY, 0);
            const p2 = new THREE.Vector3(sx, 1.1, dir * dist);
            const cLen = p1.distanceTo(p2);
            const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, cLen, 4), cableMat);
            cable.position.copy(p1).add(p2).multiplyScalar(0.5);
            cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
            tower.add(cable);
          });
        });
      }
      add(tower);
    });

    // 3. Bandra Market
    for (let z = -1860; z >= -2640; z -= 26) {
      const stallL = createMarketStallMesh(stallColors[Math.abs(z) % stallColors.length]);
      stallL.position.set(-13.8, 0, z);
      stallL.rotation.y = Math.PI;
      add(stallL);
      const stallR = createMarketStallMesh(stallColors[(Math.abs(z) + 1) % stallColors.length]);
      stallR.position.set(13.8, 0, z);
      add(stallR);
      if (Math.abs(z) % 52 < 26) {
        const bunt = createBuntingMesh(23);
        bunt.position.set(0, 0, z);
        add(bunt);
        const chev = createChevronSignMesh();
        chev.position.set(-11.2, 0, z);
        add(chev);
        const chevR = createChevronSignMesh();
        chevR.position.set(11.2, 0, z);
        add(chevR);
      }
      const bld = new THREE.Mesh(
        new THREE.BoxGeometry(16, 14 + Math.random() * 18, 22),
        new THREE.MeshStandardMaterial({ color: decoColors[Math.floor(Math.random() * decoColors.length)], roughness: 0.72 })
      );
      bld.position.set(29, 9, z);
      add(bld);
    }

    const gateway = createGatewayOfIndiaMesh();
    gateway.position.set(-46, -1.2, -135);
    gateway.rotation.y = Math.PI * 0.34;
    add(gateway);
    const cst = createCstStationMesh();
    cst.position.set(58, -0.4, -760);
    cst.rotation.y = -Math.PI * 0.42;
    add(cst);
  } else if (route.id === 'juhu') {
    // Sandy beach ground on left + palm promenade on right
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe6be8a, roughness: 0.96 });
    const beach = new THREE.Mesh(new THREE.BoxGeometry(85, 1.0, len + 200), sandMat);
    beach.position.set(-54, -0.8, -len / 2);
    add(beach);
    const rightGround = new THREE.Mesh(new THREE.BoxGeometry(100, 1.2, len + 200), groundMat);
    rightGround.position.set(60, -0.62, -len / 2);
    add(rightGround);

    for (let z = 30; z >= -len + 200; z -= 30) {
      // Lush twin palm groves overlooking Juhu & Versova beaches
      const pL = createPalmTreeMesh(1.0 + Math.random() * 0.4);
      pL.position.set(-14.5 - (Math.abs(z) % 6), 0, z);
      add(pL);
      const pR = createPalmTreeMesh(0.95 + Math.random() * 0.35);
      pR.position.set(13.5, 0, z);
      add(pR);

      if (Math.abs(z) % 60 < 30) {
        const stall = createMarketStallMesh(stallColors[Math.abs(z) % stallColors.length]);
        stall.position.set(15.2, 0, z);
        add(stall);
        const chev = createChevronSignMesh();
        chev.position.set(-11.2, 0, z);
        add(chev);
      }
      if (z < -40 && Math.abs(z) % 150 < 30) {
        const zebra = createZebraCrossingMesh(ROAD_WIDTH);
        zebra.position.set(0, 0.03, z);
        add(zebra);
        const bunt = createBuntingMesh(23);
        bunt.position.set(0, 0, z);
        add(bunt);
      }
      const bld = new THREE.Mesh(
        new THREE.BoxGeometry(18, 12 + Math.random() * 20, 22),
        new THREE.MeshStandardMaterial({ color: decoColors[Math.floor(Math.random() * decoColors.length)], roughness: 0.72 })
      );
      bld.position.set(32, 8, z);
      add(bld);
    }

    const gateway = createGatewayOfIndiaMesh();
    gateway.position.set(-56, -1.0, -900);
    gateway.rotation.y = Math.PI * 0.4;
    add(gateway);
  } else if (route.id === 'bkc') {
    // Sleek modern glass corporate district on both sides
    const glassColors = [0x1e4e79, 0x2563eb, 0x0f766e, 0x334155, 0x1e3a5f, 0x0369a1];
    const leftLand = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 1780), groundMat);
    leftLand.position.set(-66, -0.62, -880);
    add(leftLand);
    const rightLand = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, len + 200), groundMat);
    rightLand.position.set(66, -0.62, -len / 2);
    add(rightLand);

    for (let z = 30; z >= -len + 200; z -= 42) {
      const hR = 32 + Math.random() * 48;
      const gColR = glassColors[Math.floor(Math.random() * glassColors.length)];
      const towerR = new THREE.Mesh(
        new THREE.BoxGeometry(18, hR, 24),
        new THREE.MeshPhysicalMaterial({ color: gColR, roughness: 0.16, metalness: 0.55, clearcoat: 0.85 })
      );
      towerR.position.set(27, hR / 2, z);
      add(towerR);

      const trimR = new THREE.Mesh(
        new THREE.BoxGeometry(18.5, 1.0, 24.5),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      trimR.position.set(27, hR - 2.5, z);
      add(trimR);

      if (z > -1760) {
        const hL = 28 + Math.random() * 44;
        const gColL = glassColors[(Math.floor(Math.random() * glassColors.length) + 2) % glassColors.length];
        const towerL = new THREE.Mesh(
          new THREE.BoxGeometry(18, hL, 24),
          new THREE.MeshPhysicalMaterial({ color: gColL, roughness: 0.16, metalness: 0.55, clearcoat: 0.85 })
        );
        towerL.position.set(-27, hL / 2, z);
        add(towerL);
      } else {
        // Worli Sea Face barrier rail
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 42), pylonMat);
        rail.position.set(-10.8, 0.58, z);
        add(rail);
      }

      if (Math.abs(z) % 126 < 42) {
        const sig = createTrafficSignalMesh();
        sig.position.set(10.8, 0, z);
        add(sig);
      }
    }
  } else {
    // Colaba–CST Heritage Bazaar route
    const rightLand = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, len + 200), groundMat);
    rightLand.position.set(65, -0.62, -len / 2);
    add(rightLand);
    const leftLand = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, len - 500), groundMat);
    leftLand.position.set(-65, -0.62, -(len + 500) / 2);
    add(leftLand);

    const heritageColors = [0xd9b38c, 0xc89a70, 0xe8cfb0, 0xb8865d, 0xf2dfc4];
    for (let z = 30; z >= -len + 200; z -= 28) {
      const stallR = createMarketStallMesh(stallColors[Math.abs(z) % stallColors.length]);
      stallR.position.set(13.8, 0, z);
      add(stallR);
      const bldR = new THREE.Mesh(
        new THREE.BoxGeometry(18, 16 + Math.random() * 14, 22),
        new THREE.MeshStandardMaterial({ color: heritageColors[Math.floor(Math.random() * heritageColors.length)], roughness: 0.78 })
      );
      bldR.position.set(28, 9, z);
      add(bldR);

      if (z < -480) {
        const stallL = createMarketStallMesh(stallColors[(Math.abs(z) + 2) % stallColors.length]);
        stallL.position.set(-13.8, 0, z);
        stallL.rotation.y = Math.PI;
        add(stallL);
      } else {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 28), wallMat);
        wall.position.set(-11.2, 0.52, z);
        add(wall);
      }

      if (Math.abs(z) % 56 < 28) {
        const bunt = createBuntingMesh(23);
        bunt.position.set(0, 0, z);
        add(bunt);
      }
      if (z < -40 && Math.abs(z) % 140 < 28) {
        const zebra = createZebraCrossingMesh(ROAD_WIDTH);
        zebra.position.set(0, 0.03, z);
        add(zebra);
      }
    }

    const gateway = createGatewayOfIndiaMesh();
    gateway.position.set(-44, -1.2, -160);
    gateway.rotation.y = Math.PI * 0.34;
    add(gateway);
    const cst = createCstStationMesh();
    cst.position.set(52, -0.4, -1420);
    cst.rotation.y = -Math.PI * 0.45;
    add(cst);
  }

  // Atmospheric overhead warm fairy string lights & glowing vertical Marathi shop signs
  for (let lz = -36; lz >= -len + 320; lz -= 84) {
    const strings = createStringLightsMesh(23);
    strings.position.set(0, 0, lz);
    add(strings);

    if (route.id !== 'coastal' || lz > -860 || lz < -1860) {
      const signL = createGlowingShopSignMesh();
      signL.position.set(-12.2, 5.2, lz);
      signL.rotation.y = Math.PI * 0.5;
      add(signL);

      const signR = createGlowingShopSignMesh();
      signR.position.set(12.2, 5.2, lz - 18);
      signR.rotation.y = -Math.PI * 0.5;
      add(signR);
    }
  }

  // Bilingual Mumbai overhead gantry signs for active route
  route.gantries.forEach(({ z, top, bot }) => {
    const g = createGantrySign(top, bot);
    g.position.set(0, 0, z);
    add(g);
  });

  // Red & white road barriers flanking the jump ramp
  const barrierMatR = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const barrierMatW = new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.5 });
  for (let bz = rampZ + 12; bz >= rampZ - RAMP_LEN - 20; bz -= 6) {
    [-ROAD_WIDTH / 2 - 0.5, ROAD_WIDTH / 2 + 0.5].forEach((bx) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.15, 4.8),
        Math.abs(Math.floor(bz / 6)) % 2 === 0 ? barrierMatR : barrierMatW
      );
      b.position.set(bx, 0.58, bz);
      add(b);
    });
  }

  // Yellow speed-breaker rumble strips approaching ramp
  for (let s = 0; s < 3; s++) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH, 1.4),
      new THREE.MeshBasicMaterial({ color: 0xffcb05 })
    );
    strip.rotation.x = -Math.PI * 0.5;
    strip.position.set(0, 0.04, rampZ + 14 + s * 6);
    add(strip);
  }

  // Flyover Launch Ramp
  const rampMesh = new THREE.Mesh(
    new THREE.BoxGeometry(ROAD_WIDTH - 1.2, 0.6, RAMP_LEN),
    new THREE.MeshStandardMaterial({
      color: 0xffcb05,
      emissive: 0xd97706,
      emissiveIntensity: 0.22,
      roughness: 0.45,
    })
  );
  rampMesh.position.set(0, RAMP_HEIGHT / 2 - 0.1, rampZ - RAMP_LEN / 2);
  rampMesh.rotation.x = Math.atan2(RAMP_HEIGHT, RAMP_LEN);
  add(rampMesh);

  // Checkered Finish Arch
  const finishArch = createFinishArch(ROAD_WIDTH + 2.2);
  finishArch.position.set(0, 0, -len);
  add(finishArch);
}
buildMumbaiWorld();

// Player Auto (Mumbai Kaali-Peeli!)
const playerMesh = createAutoMesh({ bodyColor: 0xffbe0b, lowerColor: 0x1b2024, isPlayer: true });
scene.add(playerMesh.group);

// Rivals
const rivals = RIVAL_DEFS.map((def) => {
  const auto = createAutoMesh({ bodyColor: 0xffbe0b, lowerColor: 0x181c20, stripeColor: def.stripe });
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

  for (let z = -95; z > -LAP_LENGTH + 330; z -= diff.trafficStep + Math.random() * 14) {
    const count = Math.random() < diff.doubleChance ? 2 : 1;
    const used = new Set();
    for (let i = 0; i < count; i++) {
      let lane = Math.floor(Math.random() * 5);
      while (used.has(lane)) lane = Math.floor(Math.random() * 5);
      used.add(lane);

      const roll = Math.random();
      if (roll < 0.42) {
        const mesh = createScooterMesh();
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
      } else if (roll < 0.74) {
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

    if (Math.random() < 0.5) {
      let lane = Math.floor(Math.random() * 5);
      if (used.has(lane)) lane = (lane + 2) % 5;
      const p = createBoostPickupMesh();
      p.group.position.set(LANE_CENTERS[lane], 0, z - 12);
      scene.add(p.group);
      pickups.push({ ...p, x: LANE_CENTERS[lane], z: z - 12, collected: false });
    }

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
  mode: 'title',
  difficulty: 'standard',
  weather: 'sunset',
  elapsed: 0,
  countdownTimer: 0,
  lastCountNum: 4,
  combo: 0,
  comboTimer: 0,
  player: {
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
  },
  shake: 0,
  currentZone: 0,
  calloutTimer: 0,
  zoneTimer: 0,
  flashTimer: 0,
  keys: {},
  touch: { left: false, right: false, boost: false, brake: false },
};

function addCombo() {
  state.combo += 1;
  state.comboTimer = 3.2;
  if (state.combo >= 2) {
    comboBadge.textContent = `${state.combo}X`;
    comboBadge.classList.remove('hidden');
  }
}

function showCallout(text) {
  calloutEl.textContent = text;
  calloutEl.classList.add('show');
  state.calloutTimer = 1.4;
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
    const v = localStorage.getItem(pbKeyFor(activeRoute.id));
    return v ? parseFloat(v) : null;
  } catch {
    return null;
  }
}

function savePB(t) {
  try {
    localStorage.setItem(pbKeyFor(activeRoute.id), String(t));
  } catch {}
}

function refreshBestBadge() {
  const pb = loadPB();
  if (pb !== null && !Number.isNaN(pb)) {
    bestBadge.textContent = `${activeRoute.name.toUpperCase()} BEST ${formatTime(pb)}`;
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
  state.combo = 0;
  state.comboTimer = 0;
  comboBadge.classList.add('hidden');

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
  playerMesh.flagPivot.rotation.x = 0;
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
  hudPos.textContent = '11';
  hudTimer.textContent = '0:00.00';
  hudSpeed.textContent = '0';
  hudFare.textContent = '₹23';
  boostFill.style.width = '45%';
  speedLines.classList.remove('active');
}

function startRace() {
  sound.init();
  sound.setMusicRoute(activeRoute.id);
  sound.startMusic();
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
    sound.stopMusic();
  } else if (state.mode === 'paused') {
    state.mode = 'racing';
    pauseOverlay.classList.add('hidden');
    sound.startMusic();
  }
}

function finishRace() {
  state.mode = 'finished';
  sound.updateEngine(0, false, false);
  sound.stopMusic();
  speedLines.classList.remove('active');
  document.body.classList.remove('playing');
  comboBadge.classList.add('hidden');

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

  document.getElementById('finish-standings').innerHTML = entries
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

function launchScooter(item) {
  item.launched = true;
  state.player.scootersLaunched += 1;
  addCombo();
  sound.playScooterLaunch();
  spawnBurst(item.x, 1.2, item.z, 0xffcb05, 14, 12);
  showCallout('SCOOTER LAUNCHED!');
  state.shake = Math.max(state.shake, 0.35);

  const target = rivals
    .filter((r) => r.z < state.player.z - 8 && r.stunTimer <= 0)
    .sort((a, b) => b.z - a.z)[0] || null;

  projectiles.push({
    mesh: item.mesh,
    x: item.x,
    y: 0.4,
    z: item.z,
    vx: 0,
    vy: 14.5,
    vz: -98,
    target,
    life: 2.2,
  });
}

function applyWeather(mode) {
  state.weather = mode === 'monsoon' ? 'monsoon' : mode === 'sunset' ? 'sunset' : 'night';
  const isRain = state.weather === 'monsoon';
  const isNight = state.weather === 'night';
  const activeSky = isNight ? nightSkyTex : isRain ? monsoonSkyTex : sunsetSkyTex;

  scene.background = activeSky;
  scene.fog.color.setHex(isNight ? 0x3a2f2e : isRain ? 0x3b4d60 : activeRoute.fogColor);
  scene.fog.density = isNight ? 0.0064 : isRain ? 0.0052 : 0.0024;
  sunMesh.visible = !isRain && !isNight;
  rainPoints.visible = isRain || isNight;
  confettiPoints.visible = !isRain && !isNight;

  hemiLight.intensity = isNight ? 0.85 : isRain ? 0.68 : 1.05;
  hemiLight.color.setHex(isNight ? 0xffc88a : isRain ? 0xcad8e8 : 0xeef9ff);
  hemiLight.groundColor.setHex(isNight ? 0x261d24 : 0x736858);

  sunLight.intensity = isNight ? 0.95 : isRain ? 0.65 : 1.5;
  sunLight.color.setHex(isNight ? 0xffb878 : isRain ? 0xc5d9ef : 0xfff1cc);

  // Wet puddle mirror-reflection asphalt in Night & Monsoon modes!
  roadMesh.material.roughnessMap = isNight || isRain ? wetRoadMap : null;
  roadMesh.material.roughness = isNight ? 0.42 : isRain ? 0.48 : 0.82;
  roadMesh.material.metalness = isNight ? 0.42 : isRain ? 0.35 : 0.04;
  roadMesh.material.needsUpdate = true;

  seaMesh.material.color.setHex(isNight ? 0x162436 : isRain ? 0x1e3a4c : activeRoute.seaColor);
  updateEnvMap(activeSky, isNight ? 0x3b2c2a : isRain ? 0x3a4a5c : 0x555b62);

  btnWeather.textContent = isNight ? '🌙' : isRain ? '🌧' : '☀';
  document.querySelectorAll('#weather-group .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.weather === state.weather);
  });
}

applyWeather('night');

function applyRoute(routeId) {
  const next = ROUTES[routeId] || ROUTES.coastal;
  activeRoute = next;
  LAP_LENGTH = next.length;
  RAMP_Z = next.rampZ;
  ZONES = next.zones;
  sunsetSkyTex = makeSkyTex(next.skyStops);
  sunMesh.material.color.setHex(next.sunColor);
  const taglineEl = document.getElementById('hero-tagline');
  if (taglineEl) taglineEl.textContent = next.tagline;
  document.querySelectorAll('#route-group .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.route === next.id);
  });
  sound.setMusicRoute(next.id);
  applyWeather(state.weather);
  buildMumbaiWorld(next);
  populateTrafficAndItems();
  refreshBestBadge();
}

document.querySelectorAll('#route-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyRoute(btn.dataset.route));
});

document.querySelectorAll('#difficulty-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.difficulty = btn.dataset.diff || 'standard';
    document.querySelectorAll('#difficulty-group .seg-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    populateTrafficAndItems();
  });
});

document.querySelectorAll('#weather-group .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyWeather(btn.dataset.weather));
});

window.addEventListener('keydown', (e) => {
  state.keys[e.code] = true;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.code === 'KeyH' && state.mode === 'racing') {
    sound.init();
    sound.playHorn();
    showCallout('PEE-POOO!');
    traffic.forEach((t) => {
      if (t.type === 'scooter' && !t.launched && t.z < state.player.z && t.z > state.player.z - 36) {
        t.x = THREE.MathUtils.clamp(t.x + (t.x >= state.player.x ? 1.2 : -1.2), -MAX_X, MAX_X);
      }
    });
  }
  if (e.code === 'KeyR') {
    applyWeather(state.weather === 'monsoon' ? 'sunset' : 'monsoon');
    if (state.mode === 'racing') {
      showCallout(state.weather === 'monsoon' ? 'MONSOON RAIN!' : 'SUNLIT DAY');
    }
  }
  if (e.code === 'KeyM') {
    btnMute.textContent = sound.toggleMute() ? '🔇' : '🔊';
  }
  if ((e.code === 'KeyP' || e.code === 'Escape') && (state.mode === 'racing' || state.mode === 'paused')) {
    togglePause();
  }
});

window.addEventListener('keyup', (e) => {
  state.keys[e.code] = false;
});

function syncMusicButtons(on) {
  if (btnMusicTitle) {
    btnMusicTitle.classList.toggle('active', on);
    btnMusicTitle.setAttribute('aria-pressed', String(on));
  }
  if (btnMusicPause) {
    btnMusicPause.classList.toggle('active', on);
    btnMusicPause.textContent = on ? 'MUSIC ON' : 'MUSIC OFF';
  }
}

function returnToMenu() {
  state.mode = 'title';
  sound.updateEngine(0, false, false);
  sound.stopMusic();
  speedLines.classList.remove('active');
  document.body.classList.remove('playing');
  comboBadge.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  finishOverlay.classList.add('hidden');
  hud.classList.add('hidden');
  startOverlay.classList.remove('hidden');
  resetRace();
}

btnStart.addEventListener('click', startRace);
btnRaceAgain.addEventListener('click', startRace);
btnPause.addEventListener('click', togglePause);
btnResume.addEventListener('click', togglePause);
btnRestartPause.addEventListener('click', startRace);
if (btnMenuPause) btnMenuPause.addEventListener('click', returnToMenu);
if (btnMusicTitle) {
  btnMusicTitle.addEventListener('click', () => {
    const on = sound.toggleMusic();
    syncMusicButtons(on);
  });
}
if (btnMusicPause) {
  btnMusicPause.addEventListener('click', () => {
    const on = sound.toggleMusic();
    syncMusicButtons(on);
  });
}
btnWeather.addEventListener('click', () => {
  const order = ['night', 'sunset', 'monsoon'];
  const next = order[(order.indexOf(state.weather) + 1) % order.length];
  applyWeather(next);
  if (state.mode === 'racing') {
    showCallout(next === 'night' ? 'NIGHT RAIN!' : next === 'monsoon' ? 'MONSOON RAIN!' : 'SUNLIT DAY');
  }
});
btnMute.addEventListener('click', () => {
  sound.init();
  btnMute.textContent = sound.toggleMute() ? '🔇' : '🔊';
});

function bindTouch(id, key) {
  const el = document.getElementById(id);
  if (!el) return;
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
bindTouch('touch-brake', 'brake');
bindTouch('touch-boost', 'boost');

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

populateTrafficAndItems();

function updateAmbientParticles(cx, cz, dt) {
  if (rainPoints.visible) {
    rainPoints.position.set(cx, 0, cz);
    const pos = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_COUNT; i++) {
      pos[i * 3 + 1] -= 36 * dt;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 28;
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  if (confettiPoints.visible) {
    confettiPoints.position.set(cx, 0, cz);
    const pos = confettiGeo.attributes.position.array;
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      pos[i * 3 + 1] -= 2.2 * dt;
      pos[i * 3] += Math.sin(performance.now() * 0.002 + i) * 1.4 * dt;
      if (pos[i * 3 + 1] < 0.2) pos[i * 3 + 1] = 14;
    }
    confettiGeo.attributes.position.needsUpdate = true;
  }
}

const clock = new THREE.Clock();
let titleTime = 0;

function update(dt) {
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
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      comboBadge.classList.add('hidden');
    }
  }

  if (state.mode === 'title') {
    titleTime += dt;
    camera.position.set(Math.sin(titleTime * 0.35) * 3.2 + 0.8, 3.6 + Math.sin(titleTime * 0.5) * 0.25, 7.6);
    camera.lookAt(0, 1.5, -18);
    playerMesh.group.position.set(0, Math.sin(titleTime * 4) * 0.02, 0);
    sunMesh.position.z = -430;
    updateAmbientParticles(0, 0, dt);
    return;
  }

  if (state.mode === 'paused' || state.mode === 'finished') return;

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
      playerMesh.flagPivot.rotation.x = -1.25;
      setTimeout(() => countdownEl.classList.remove('show'), 750);
    }
    camera.position.lerp(new THREE.Vector3(0, 3.9, 8.2), dt * 4);
    camera.lookAt(0, 1.4, -16);
    sound.updateEngine(0.15, false, true);
    updateAmbientParticles(0, 0, dt);
    return;
  }

  // === RACING ===
  state.elapsed += dt;
  const p = state.player;
  if (p.potholeCooldown > 0) p.potholeCooldown -= dt;

  const left = state.keys.ArrowLeft || state.keys.KeyA || state.touch.left;
  const right = state.keys.ArrowRight || state.keys.KeyD || state.touch.right;
  const gas = state.keys.ArrowUp || state.keys.KeyW;
  const brake = state.keys.ArrowDown || state.keys.KeyS || state.touch.brake;
  const wantBoost = state.keys.Space || state.keys.ShiftLeft || state.keys.ShiftRight || state.touch.boost;

  const steerInput = (right ? 1 : 0) - (left ? 1 : 0);
  const grip = state.weather === 'monsoon' ? 6.8 : 10.5;
  p.vx = THREE.MathUtils.lerp(p.vx, steerInput * 16.5, Math.min(1, dt * grip));
  p.x = THREE.MathUtils.clamp(p.x + p.vx * dt, -MAX_X, MAX_X);

  p.boosting = Boolean(wantBoost && p.boost > 1);
  if (p.boosting) {
    p.boost = Math.max(0, p.boost - dt * 36);
    speedLines.classList.add('active');
    playerMesh.flameGroup.visible = true;
    playerMesh.flameGroup.scale.set(1, 1, 0.9 + Math.random() * 0.35);
  } else {
    speedLines.classList.remove('active');
    playerMesh.flameGroup.visible = false;
  }

  const cruiseSpeed = gas ? 46.5 : 38.5;
  const targetSpeed = brake ? 18 : p.boosting ? 61 : cruiseSpeed;
  p.speed = THREE.MathUtils.lerp(p.speed, targetSpeed, Math.min(1, dt * (p.boosting ? 4.5 : brake ? 4 : 2.3)));

  p.z -= p.speed * dt;
  p.fare += p.speed * dt * 0.19;

  // Flyover ramp physics
  const rampEndZ = RAMP_Z - RAMP_LEN;
  if (p.z <= RAMP_Z && p.z >= rampEndZ && p.y <= RAMP_HEIGHT + 0.5) {
    const t = (RAMP_Z - p.z) / RAMP_LEN;
    p.y = Math.max(p.y, t * RAMP_HEIGHT);
    if (!p.jumpedRamp && t > 0.85) {
      p.jumpedRamp = true;
      p.vy = 16.5;
      p.boost = Math.min(100, p.boost + 30);
      addCombo();
      sound.playJump();
      showCallout('FLYOVER AIRTIME!');
      spawnBurst(p.x, p.y, p.z + 1, 0xffcb05, 16, 10);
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

  p.roll = THREE.MathUtils.lerp(p.roll, -steerInput * 0.14, Math.min(1, dt * 10));
  p.pitch = THREE.MathUtils.lerp(p.pitch, p.vy * 0.02 + (p.boosting ? 0.05 : 0), Math.min(1, dt * 8));
  playerMesh.group.position.set(p.x, p.y, p.z);
  playerMesh.group.rotation.set(p.pitch, -steerInput * 0.08, p.roll);
  playerMesh.wheels.forEach((w) => (w.rotation.x -= p.speed * dt * 1.4));

  seaMesh.position.z = p.z - 420;
  sunMesh.position.z = p.z - 430;
  sunLight.position.set(-55, 88, p.z - 32);
  sunLight.target.position.set(0, 0, p.z - 30);
  updateAmbientParticles(p.x, p.z, dt);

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

  // Rivals AI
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
      const gap = p.z - r.z;
      const rubber = gap > 85 ? -4.5 : gap < -55 ? 5.2 : 0;
      r.speed = THREE.MathUtils.lerp(r.speed, r.baseSpeed * diffMult + rubber, dt * 1.6);
      r.laneTimer -= dt;
      if (r.laneTimer <= 0) {
        r.laneTimer = 1.6 + Math.random() * 2.4;
        r.targetLane = Math.floor(Math.random() * 5);
      }
      r.x = THREE.MathUtils.lerp(r.x, LANE_CENTERS[r.targetLane], dt * 2.6);
    }
    r.z -= r.speed * dt;
    r.group.position.set(r.x, 0, r.z);
    r.wheels.forEach((w) => (w.rotation.x -= r.speed * dt * 1.3));
    if (r.z <= -LAP_LENGTH && r.finishTime === null) r.finishTime = state.elapsed;
    if (r.z < p.z) playerRank += 1;
  });

  // Traffic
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
          p.speed = Math.max(16, p.speed * 0.58);
          p.x = THREE.MathUtils.clamp(p.x + (p.x >= t.x ? 1.5 : -1.5), -MAX_X, MAX_X);
          state.shake = Math.max(state.shake, 0.45);
          sound.playPothole();
          spawnBurst(p.x, 0.9, p.z - 1, 0xffcb05, 10, 8);
          showCallout('BUMP!');
        }
      } else if (!t.passed && t.z > p.z + 1.0 && t.z < p.z + 7.5 && dx < t.halfW + 2.4 && p.speed > 26) {
        t.passed = true;
        p.closeCuts += 1;
        p.boost = Math.min(100, p.boost + 18);
        addCombo();
        sound.playNearMiss();
        showCallout('CLOSE CUT! +BOOST');
      }
    }
  });

  // Scooter projectiles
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
        addCombo();
        sound.playExplosion();
        triggerFlash();
        state.shake = Math.max(state.shake, 0.6);
        spawnBurst(pr.target.x, 1.4, pr.target.z, 0xff7a00, 26, 16);
        spawnBurst(pr.target.x, 1.8, pr.target.z, 0xffcb05, 16, 12);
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

  // Potholes
  potholes.forEach((ph) => {
    if (ph.hit || p.y > 0.6 || p.potholeCooldown > 0) return;
    if (Math.abs(p.x - ph.x) < 1.35 && Math.abs(p.z - ph.z) < 1.65) {
      ph.hit = true;
      p.potholeCooldown = 0.6;
      p.speed = Math.max(18, p.speed * 0.72);
      p.vy = 4.2;
      state.shake = Math.max(state.shake, 0.35);
      sound.playPothole();
      spawnBurst(ph.x, 0.4, ph.z, 0xffcb05, 10, 9);
      showCallout('POTHOLE!');
    }
  });

  // Hex lightning pickups
  pickups.forEach((pk) => {
    if (pk.collected) return;
    pk.group.position.y = Math.sin(state.elapsed * 4 + pk.z) * 0.22;
    if (Math.abs(p.x - pk.x) < 1.85 && Math.abs(p.z - pk.z) < 2.2) {
      pk.collected = true;
      pk.group.visible = false;
      p.boost = Math.min(100, p.boost + 36);
      p.speed = Math.min(62, p.speed + 6);
      sound.playPickup();
      spawnBurst(pk.x, 1.5, pk.z, 0x10b981, 14, 9);
      showCallout('+BOOST CHARGE!');
    }
  });

  // Burst particles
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

  // Camera
  const targetFov = p.boosting ? 76 : 62 + Math.min(8, (p.speed / 60) * 8);
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 6);
  camera.updateProjectionMatrix();

  state.shake = Math.max(0, state.shake - dt * 1.9);
  const sx = (Math.random() - 0.5) * state.shake;
  const sy = (Math.random() - 0.5) * state.shake;
  camera.position.lerp(
    new THREE.Vector3(p.x * 0.72 + sx, 4.0 + p.y * 0.65 + sy, p.z + (p.boosting ? 9.4 : 8.2)),
    Math.min(1, dt * 9)
  );
  camera.lookAt(p.x * 0.5, 1.45 + p.y * 0.5, p.z - 22);

  sound.updateEngine(Math.min(1, p.speed / 55), p.boosting, true);

  // HUD updates
  const kmh = Math.round(p.speed * 2.45);
  hudPos.textContent = String(playerRank);
  hudTimer.textContent = formatTime(state.elapsed);
  hudSpeed.textContent = String(kmh);
  hudFare.textContent = `₹${Math.floor(p.fare)}`;
  boostFill.style.width = `${p.boost}%`;
  boostLabel.textContent = p.boost >= 20 ? 'READY' : 'CHARGE';

  // Rotate speedometer dial needle (0..150 km/h)
  if (dialNeedle) {
    const ratio = THREE.MathUtils.clamp(kmh / 150, 0, 1);
    const angleDeg = 142 + ratio * 256;
    const rad = (angleDeg * Math.PI) / 180;
    dialNeedle.setAttribute('x2', String(60 + Math.cos(rad) * 38));
    dialNeedle.setAttribute('y2', String(60 + Math.sin(rad) * 38));
  }

  // Move minimap dot along Mumbai path
  if (trackPath && minimapDot) {
    const pct = THREE.MathUtils.clamp(dist / LAP_LENGTH, 0, 1);
    const pt = trackPath.getPointAtLength(pct * trackLength);
    minimapDot.setAttribute('cx', String(pt.x));
    minimapDot.setAttribute('cy', String(pt.y));
  }

  if (dist >= LAP_LENGTH) finishRace();
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  update(dt);
  renderer.render(scene, camera);
}

animate();
