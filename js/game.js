// Meter Down Mumbai — Upgraded Open-World Auto Driver Simulation Engine
import * as THREE from '../vendor/three.module.js';
import {
  GRID_COORDS,
  LANE_OFFSET,
  WORLD_BOUND,
  FARE_RULES,
  LOCATIONS,
  PICKUP_SPOTS,
  AUTO_STANDS,
  FUEL_STATIONS,
  GARAGE_SPOTS,
  UPGRADE_CATALOG,
  CUSTOMIZATION,
  PASSENGER_NAMES,
  PASSENGER_SHIRTS,
  GRAPHICS_PRESETS,
  detectDefaultGraphics,
  RACE_CIRCUITS,
  AI_RACING_DIFFICULTY,
} from './data.js';
import { loadSave, persistSave, resetSaveData, hasSavedGame } from './save.js';
import { t, LANGUAGES } from './i18n.js';
import { SoundEngine } from './audio.js';
import {
  createPlayerAutoV3 as createPlayerAuto,
  createBestBusMesh,
  createTaxiMesh,
  createCarMesh,
  createTruckMesh,
  createDeliveryVanMesh,
  createTrafficAutoMesh,
  createTwoWheelerMesh,
} from './vehicles.js';
import { createPedestrianMesh } from './models.js';
import { MumbaiWorld } from './world.js';
import { RacingManager, CHAMPIONSHIP_ORDER } from './racing.js';

export class MumbaiAutoGame {
  constructor() {
    this.save = loadSave();
    this.sound = new SoundEngine();
    this.sound.setVolumes({
      musicVol: this.save.settings.musicVol,
      sfxVol: this.save.settings.sfxVol,
      ambientVol: this.save.settings.ambientVol,
    });

    this.mode = 'menu'; // menu | roaming | mission | racing | garage | paused
    this.resumeMode = 'roaming';
    this.savedOpenWorldPos = null;
    this.raceConfig = {
      raceMode: 'quick',
      circuitId: RACE_CIRCUITS[0].id,
      difficulty: this.save.racing?.difficulty || 'normal',
      aiCount: 4,
    };
    this.camMode = 0; // 0 = close chase, 1 = wide chase, 2 = interior cockpit
    this.garageOrbit = 0.6;
    this.elapsed = 0;
    this.saveTimer = 0;
    this.routeTimer = 0;
    this.resetArmed = false;

    // Performance / Dynamic Resolution Scaling state
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.currentFps = 60;
    this.dynamicScale = 1.0;

    // Inputs
    this.keys = {};
    this.touch = { left: false, right: false, gas: false, brake: false, reverse: false, handbrake: false };
    this.indicator = 0;
    this.indBlink = false;
    this.indTimer = 0;
    this.headlightsForced = null;
    this.wiperPhase = 0;

    // Vehicle Physics
    this.autoState = {
      x: this.save.vehicleState.x || 0,
      z: this.save.vehicleState.z || 36,
      yaw: this.save.vehicleState.yaw || 0,
      speed: 0,
      steerAngle: 0,
      suspY: 0,
      suspVel: 0,
      pitch: 0,
      roll: 0,
      wheelSpin: 0,
      fuel: Math.max(15, this.save.vehicleState.fuel ?? 100),
      health: Math.max(15, this.save.vehicleState.health ?? 100),
      braking: false,
    };

    // Mission & Digital Fare Meter State
    this.activeMission = null;
    this.availableMissions = [];
    this.gpsWaypoint = null;
    this.currentRoutePts = [];
    this.nearbyService = null;
    this.meter = { active: false, distMeters: 0, waitSec: 0, fare: 0 };

    // Entities
    this.trafficPool = [];
    this.pedestrians = [];
    this.waitingPaxMesh = null;
    this.destBeacon = null;

    this.initRenderer();
    this.initLightsAndSky();
    this.world = new MumbaiWorld(this.scene);
    this.initPlayerAuto();
    this.initMissionMarkers();
    this.initRain();
    this.initTraffic();
    this.initPedestrians();
    this.racing = new RacingManager(this.scene, this.sound, this.save);
    this.generateMissionBoard();
    this.applyGraphics(this.save.settings.graphics);
    this.applyControlLayout(this.save.settings.controlLayout);
    this.applyLanguage(this.save.settings.language);
    this.bindUI();
    this.bindInputs();
    this.updateGaragePreviewUI();
    this.renderMissionsUI();
    this.renderRacingSetupUI();
    this.updateHUD();

    // Android hardware Back-button bridge
    window.__handleAndroidBack = () => this.handleBackButton();

    this.clock = new THREE.Clock();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  tr(key) {
    return t(this.save.settings.language, key);
  }

  handleBackButton() {
    const openSubModals = ['missions-menu', 'city-map-menu', 'settings-menu', 'racing-menu'];
    for (const id of openSubModals) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) {
        el.classList.add('hidden');
        return true;
      }
    }
    const resEl = document.getElementById('race-results-menu');
    if (resEl && !resEl.classList.contains('hidden')) {
      this.exitRacingToMenu();
      return true;
    }
    if (this.mode === 'garage') {
      this.setMode(this.activeMission ? 'mission' : 'roaming');
      return true;
    }
    if (this.mode === 'roaming' || this.mode === 'mission' || this.mode === 'racing') {
      this.resumeMode = this.mode;
      this.setMode('paused');
      return true;
    }
    if (this.mode === 'paused') {
      this.setMode(this.resumeMode || (this.activeMission ? 'mission' : 'roaming'));
      return true;
    }
    return false; // Let Android exit from main menu
  }

  initRenderer() {
    this.canvas = document.getElementById('game-canvas');
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xd8e6f0, 0.0022);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 860);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  initLightsAndSky() {
    this.hemi = new THREE.HemisphereLight(0xcfe0f5, 0x6b5c4a, 0.88);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xffe7ba, 1.65);
    this.sun.position.set(-80, 115, 62);
    this.sun.castShadow = true;
    const b = 62;
    this.sun.shadow.camera.left = -b;
    this.sun.shadow.camera.right = b;
    this.sun.shadow.camera.top = b;
    this.sun.shadow.camera.bottom = -b;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // Subtle cool sky fill light from opposite side for realistic 3D form separation
    this.rim = new THREE.DirectionalLight(0x9cbfe8, 0.52);
    this.rim.position.set(70, 52, -78);
    this.scene.add(this.rim);

    // 256x128 sky gradient texture so we can paint soft atmospheric clouds & warm coastal haze
    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 256;
    this.skyCanvas.height = 128;
    this.skyCtx = this.skyCanvas.getContext('2d');
    this.skyTex = new THREE.CanvasTexture(this.skyCanvas);
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = this.skyTex;
    this.lastSkyKey = '';
  }

  updateEnvFromSky(floorColor = 0x555a60) {
    const preset = GRAPHICS_PRESETS[this.save.settings.graphics] || GRAPHICS_PRESETS.MEDIUM;
    if (!preset.envReflections) {
      this.scene.environment = null;
      return;
    }
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(
      new THREE.SphereGeometry(30, 12, 8),
      new THREE.MeshBasicMaterial({ map: this.skyTex, side: THREE.BackSide })
    ));
    const fl = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshBasicMaterial({ color: floorColor, side: THREE.DoubleSide })
    );
    fl.rotation.x = Math.PI * 0.5;
    s.add(fl);
    if (this.scene.environment) this.scene.environment.dispose();
    this.scene.environment = pmrem.fromScene(s, 0.04).texture;
    pmrem.dispose();
  }

  initPlayerAuto() {
    this.playerAuto = createPlayerAuto(this.getActiveCustomColors());
    this.playerAuto.root.position.set(this.autoState.x, 0, this.autoState.z);
    this.playerAuto.root.rotation.y = this.autoState.yaw;
    this.scene.add(this.playerAuto.root);
  }

  getActiveCustomColors() {
    const body = CUSTOMIZATION.bodyColors.find((b) => b.id === this.save.selectedAuto.body) || CUSTOMIZATION.bodyColors[0];
    const canopy = CUSTOMIZATION.canopyColors.find((c) => c.id === this.save.selectedAuto.canopy) || CUSTOMIZATION.canopyColors[0];
    const seat = CUSTOMIZATION.seatDesigns.find((s) => s.id === this.save.selectedAuto.seat) || CUSTOMIZATION.seatDesigns[0];
    const wheel = CUSTOMIZATION.wheels.find((w) => w.id === this.save.selectedAuto.wheel) || CUSTOMIZATION.wheels[0];
    const hl = CUSTOMIZATION.headlights.find((h) => h.id === this.save.selectedAuto.headlight) || CUSTOMIZATION.headlights[0];
    return {
      lower: body.lower,
      upper: body.upper,
      canopy: canopy.color,
      piping: canopy.piping,
      seat: seat.color,
      rimColor: wheel.rimColor,
      rimMetalness: wheel.metalness,
      headlight: hl.color,
    };
  }

  initMissionMarkers() {
    this.waitingPaxMesh = createPedestrianMesh(0xe11d48);
    this.waitingPaxMesh.visible = false;
    this.scene.add(this.waitingPaxMesh);

    const beaconGroup = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.3, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.14;
    beaconGroup.add(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 2.2, 26, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 13;
    beaconGroup.add(beam);

    beaconGroup.visible = false;
    this.destBeacon = { group: beaconGroup, ring, beam };
    this.scene.add(beaconGroup);
  }

  initRain() {
    this.rainCount = 620;
    this.rainPositions = new Float32Array(this.rainCount * 3);
    for (let i = 0; i < this.rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 90;
      this.rainPositions[i * 3 + 1] = Math.random() * 32;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    this.rainPoints = new THREE.Points(
      this.rainGeo,
      new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.22, transparent: true, opacity: 0.65 })
    );
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  initTraffic() {
    const types = ['bus', 'taxi', 'car', 'auto', 'bus', 'bike', 'scooter', 'van', 'truck', 'taxi', 'car', 'auto'];
    const routes = ['103', 'A-11', '332', '28', '84', '210', '496'];
    const carColors = [0xe2e8f0, 0x3b82f6, 0xef4444, 0x10b981, 0x64748b, 0x1e293b];
    let busVariant = 0;

    for (let i = 0; i < 36; i++) {
      const t = types[i % types.length];
      let mesh;
      if (t === 'bus') mesh = createBestBusMesh(routes[busVariant % routes.length], busVariant++);
      else if (t === 'taxi') mesh = createTaxiMesh();
      else if (t === 'van') mesh = createDeliveryVanMesh();
      else if (t === 'truck') mesh = createTruckMesh();
      else if (t === 'auto') mesh = createTrafficAutoMesh();
      else if (t === 'bike') mesh = createTwoWheelerMesh(false);
      else if (t === 'scooter') mesh = createTwoWheelerMesh(true);
      else mesh = createCarMesh(carColors[i % carColors.length]);

      const axis = i % 2 === 0 ? 'ns' : 'ew';
      const dir = Math.random() < 0.5 ? 1 : -1;
      const roadCoord = GRID_COORDS[i % GRID_COORDS.length];
      const laneOffset = dir * LANE_OFFSET;
      const posAlong = (Math.random() - 0.5) * 1240;

      // Spawn the first 2 buses & a taxi closer to Dadar so Mumbai traffic looks lively immediately!
      let x = axis === 'ns' ? roadCoord - laneOffset : posAlong;
      let z = axis === 'ew' ? roadCoord + laneOffset : posAlong;
      if (i === 0) { x = -LANE_OFFSET; z = -22; } // BEST Single-Decker ahead on Dadar road
      if (i === 4) { x = LANE_OFFSET; z = -64; }  // BEST Double-Decker oncoming
      if (i === 1) { x = -LANE_OFFSET; z = 12; }  // Kaali-Peeli Taxi nearby

      mesh.position.set(x, 0, z);
      this.scene.add(mesh);

      const ud = mesh.userData || {};
      const baseSpeed = t === 'bus' || t === 'truck' ? 8.2 : t === 'bike' || t === 'scooter' ? 13.5 : 11.0;
      this.trafficPool.push({
        type: t,
        mesh,
        axis: i === 0 || i === 1 || i === 4 ? 'ns' : axis,
        dir: i === 4 ? 1 : (i === 0 || i === 1 ? -1 : dir),
        roadCoord: i === 0 || i === 1 || i === 4 ? 0 : roadCoord,
        x,
        z,
        speed: baseSpeed,
        maxSpeed: baseSpeed,
        wheelSpin: 0,
        length: ud.length || (t === 'bus' || t === 'truck' ? 9.6 : t === 'bike' || t === 'scooter' ? 1.85 : 4.2),
        width: ud.width || (t === 'bus' || t === 'truck' ? 2.55 : t === 'bike' || t === 'scooter' ? 0.9 : 1.9),
      });
    }
  }

  initPedestrians() {
    for (let i = 0; i < 24; i++) {
      const mesh = createPedestrianMesh(PASSENGER_SHIRTS[i % PASSENGER_SHIRTS.length]);
      const axis = i % 2 === 0 ? 'ns' : 'ew';
      const roadCoord = GRID_COORDS[i % GRID_COORDS.length];
      const side = i % 4 < 2 ? 1 : -1;
      const pos = (Math.random() - 0.5) * 1160;
      const x = axis === 'ns' ? roadCoord + side * 14.5 : pos;
      const z = axis === 'ew' ? roadCoord + side * 14.5 : pos;
      mesh.position.set(x, 0, z);
      this.scene.add(mesh);
      this.pedestrians.push({
        mesh,
        axis,
        roadCoord,
        side,
        pos,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 1.5 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  // Three balanced graphics presets: LOW, MEDIUM, and HIGH + device recommendation
  applyGraphics(level) {
    const safeLevel = ['LOW', 'MEDIUM', 'HIGH'].includes(level) ? level : 'MEDIUM';
    const preset = GRAPHICS_PRESETS[safeLevel];
    this.save.settings.graphics = safeLevel;
    this.dynamicScale = 1.0;

    const baseRatio = Math.min(window.devicePixelRatio || 1, preset.pixelRatio);
    this.renderer.setPixelRatio(baseRatio);
    this.renderer.shadowMap.enabled = preset.shadows;
    this.sun.castShadow = preset.shadows;
    if (preset.shadows) {
      this.sun.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
    }
    this.camera.far = preset.midLodDistance + 220;
    this.camera.updateProjectionMatrix();

    this.applyTrafficDensity();
    if (this.world && this.world.applyQuality) this.world.applyQuality(safeLevel);
    this.pedestrians.forEach((p, idx) => { p.mesh.visible = idx < preset.pedCount; });
    this.rainGeo.setDrawRange(0, Math.min(this.rainCount, preset.rainCount));
    this.updateEnvFromSky();

    const recEl = document.getElementById('gfx-recommended');
    if (recEl) {
      const rec = detectDefaultGraphics();
      recEl.textContent = `${this.tr('recommended')}: ${rec}`;
    }
    persistSave(this.save);
  }

  applyTrafficDensity() {
    if (this.mode === 'racing') {
      this.trafficPool.forEach((v) => { v.mesh.visible = false; });
      return;
    }
    const preset = GRAPHICS_PRESETS[this.save.settings.graphics] || GRAPHICS_PRESETS.MEDIUM;
    const cap = this.save.settings.trafficDensity === 'low'
      ? Math.max(10, Math.round(preset.trafficCount * 0.55))
      : preset.trafficCount;
    this.trafficPool.forEach((v, idx) => { v.mesh.visible = idx < cap; });
  }

  applyControlLayout(layout) {
    const tc = document.getElementById('touch-controls');
    if (!tc) return;
    tc.classList.remove('layout-compact', 'layout-standard', 'layout-wide');
    tc.classList.add(`layout-${layout || 'standard'}`);
  }

  applyLanguage(lang) {
    this.save.settings.language = ['en', 'mr', 'hi'].includes(lang) ? lang : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = this.tr(el.dataset.i18n);
    });
    const playBtn = document.getElementById('btn-play');
    if (playBtn) playBtn.textContent = hasSavedGame() ? this.tr('play') : this.tr('play');
    document.querySelectorAll('[data-lang]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === this.save.settings.language);
    });
    const recEl = document.getElementById('gfx-recommended');
    if (recEl) recEl.textContent = `${this.tr('recommended')}: ${detectDefaultGraphics()}`;
    this.renderMissionsUI();
    this.renderRacingSetupUI();
    this.updateGaragePreviewUI();
  }

  // === PASSENGER MISSION SYSTEM (8 Ride Types + Configurable FARE_RULES) ===
  calcEstimatedFare(dist, kind, isNight, isRain) {
    const extraDist = Math.max(0, dist - FARE_RULES.baseDistMeters);
    let fare = FARE_RULES.baseFare + extraDist * FARE_RULES.ratePerMeter;
    fare *= FARE_RULES.missionTypeMult[kind] || 1.0;
    if (isNight) fare *= FARE_RULES.nightSurchargeMult;
    if (isRain) fare *= FARE_RULES.rainBonusMult;
    return Math.round(fare);
  }

  generateMissionBoard() {
    this.availableMissions = [];
    const tod = this.save.settings.timeOfDay;
    const isNight = tod >= 23 || tod < 5;
    const isRain = this.save.settings.weather === 'monsoon';

    for (let i = 0; i < 8; i++) {
      const from = PICKUP_SPOTS[Math.floor(Math.random() * PICKUP_SPOTS.length)];
      let to = PICKUP_SPOTS[Math.floor(Math.random() * PICKUP_SPOTS.length)];
      while (to.locationId === from.locationId) {
        to = PICKUP_SPOTS[Math.floor(Math.random() * PICKUP_SPOTS.length)];
      }
      // Compute true road-network distance!
      const route = this.world.computeRoute(from.x, from.z, to.x, to.z);
      let dist = 0;
      for (let k = 1; k < route.length; k++) {
        dist += Math.hypot(route[k].x - route[k - 1].x, route[k].z - route[k - 1].z);
      }
      dist = Math.round(dist);

      let rideType = to.kind || from.kind || 'short';
      if (isRain && i === 0) rideType = 'rain';
      else if (isNight && i === 1) rideType = 'night';
      else if (dist > 950) rideType = 'long';
      else if (dist < 480) rideType = 'short';

      const difficulty = dist < 520 ? 'EASY' : dist < 960 ? 'MEDIUM' : 'HARD';
      const reward = this.calcEstimatedFare(dist, rideType, isNight || rideType === 'night', isRain || rideType === 'rain');
      this.availableMissions.push({
        id: `m_${Date.now()}_${i}`,
        passengerName: PASSENGER_NAMES[Math.floor(Math.random() * PASSENGER_NAMES.length)],
        shirtColor: PASSENGER_SHIRTS[Math.floor(Math.random() * PASSENGER_SHIRTS.length)],
        from,
        to,
        dist,
        rideType,
        difficulty,
        reward,
      });
    }
  }

  startMission(mission) {
    this.activeMission = { ...mission, phase: 'pickup', startTime: this.elapsed };
    this.meter = { active: false, distMeters: 0, waitSec: 0, fare: 0 };
    this.gpsWaypoint = { x: mission.from.x, z: mission.from.z, label: mission.from.label };
    this.currentRoutePts = this.world.computeRoute(this.autoState.x, this.autoState.z, mission.from.x, mission.from.z);
    this.waitingPaxMesh.children[2].material.color.setHex(mission.shirtColor);
    this.waitingPaxMesh.position.set(mission.from.x, 0, mission.from.z);
    this.waitingPaxMesh.visible = true;
    this.destBeacon.group.position.set(mission.from.x, 0, mission.from.z);
    this.destBeacon.ring.material.color.setHex(0xfacc15);
    this.destBeacon.beam.material.color.setHex(0xfacc15);
    this.destBeacon.group.visible = true;
    this.playerAuto.passengerGroup.visible = false;
    this.playerAuto.flagPivot.rotation.x = 0;
    this.setMode('mission');
    this.showToast(`${this.tr('pickUp')}: ${mission.passengerName} @ ${mission.from.label}`);
  }

  completePickup() {
    const m = this.activeMission;
    if (!m) return;
    m.phase = 'dropoff';
    m.pickupTime = this.elapsed;
    this.meter = { active: true, distMeters: 0, waitSec: 0, fare: FARE_RULES.baseFare };
    this.waitingPaxMesh.visible = false;
    this.playerAuto.paxShirtMat.color.setHex(m.shirtColor);
    this.playerAuto.passengerGroup.visible = true;
    this.playerAuto.flagPivot.rotation.x = -1.25; // Meter down!

    this.gpsWaypoint = { x: m.to.x, z: m.to.z, label: m.to.label };
    this.currentRoutePts = this.world.computeRoute(this.autoState.x, this.autoState.z, m.to.x, m.to.z);
    this.destBeacon.group.position.set(m.to.x, 0, m.to.z);
    this.destBeacon.ring.material.color.setHex(0x22c55e);
    this.destBeacon.beam.material.color.setHex(0x22c55e);
    this.destBeacon.group.visible = true;
    this.sound.playPickup();
    this.showToast(`Meter Down (₹${FARE_RULES.baseFare}) → ${m.to.label}`);
  }

  completeDropoff() {
    const m = this.activeMission;
    if (!m) return;
    const tripSec = Math.round(this.elapsed - (m.pickupTime || m.startTime));
    const finalFare = Math.max(m.reward, Math.round(this.meter.fare));
    this.save.money += finalFare;
    this.save.totalEarnings += finalFare;
    this.save.todayEarnings += finalFare;
    this.save.totalTrips += 1;
    this.save.xp += Math.round(finalFare * 0.5);
    this.save.missionHistory.unshift({
      passenger: m.passengerName,
      from: m.from.label,
      to: m.to.label,
      rideType: m.rideType,
      reward: finalFare,
      dist: Math.round(this.meter.distMeters || m.dist),
      timeSec: tripSec,
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    this.save.missionHistory = this.save.missionHistory.slice(0, 50);
    persistSave(this.save);

    this.playerAuto.passengerGroup.visible = false;
    this.playerAuto.flagPivot.rotation.x = 0;
    this.destBeacon.group.visible = false;
    this.gpsWaypoint = null;
    this.currentRoutePts = [];
    this.activeMission = null;
    this.meter = { active: false, distMeters: 0, waitSec: 0, fare: 0 };

    this.sound.playDropoff();
    this.showToast(`Fare Collected: ₹${finalFare}!`);
    this.generateMissionBoard();
    this.renderMissionsUI();
    this.mode = 'roaming';
    this.updateHUD();
  }

  showToast(msg) {
    const el = document.getElementById('toast-msg');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  setMode(newMode) {
    this.mode = newMode;
    document.querySelectorAll('.overlay-panel').forEach((el) => el.classList.add('hidden'));
    const hud = document.getElementById('hud');
    const controls = document.getElementById('touch-controls');
    const raceHud = document.getElementById('race-hud');
    const raceCd = document.getElementById('race-countdown');

    if (newMode === 'menu') {
      document.getElementById('main-menu').classList.remove('hidden');
      hud.classList.add('hidden');
      controls.classList.add('hidden');
      if (raceHud) raceHud.classList.add('hidden');
      if (raceCd) raceCd.classList.add('hidden');
      this.sound.stopMusic();
    } else if (newMode === 'paused') {
      document.getElementById('pause-menu').classList.remove('hidden');
      hud.classList.remove('hidden');
      controls.classList.add('hidden');
      if (raceCd) raceCd.classList.add('hidden');
    } else if (newMode === 'garage') {
      document.getElementById('garage-menu').classList.remove('hidden');
      hud.classList.add('hidden');
      controls.classList.add('hidden');
      if (raceHud) raceHud.classList.add('hidden');
      if (raceCd) raceCd.classList.add('hidden');
      this.updateGaragePreviewUI();
    } else if (newMode === 'racing') {
      hud.classList.remove('hidden');
      controls.classList.remove('hidden');
      if (raceHud) raceHud.classList.remove('hidden');
      this.applyTrafficDensity();
      this.sound.init();
      this.sound.startMusic();
    } else {
      hud.classList.remove('hidden');
      controls.classList.remove('hidden');
      if (raceHud) raceHud.classList.add('hidden');
      if (raceCd) raceCd.classList.add('hidden');
      this.applyTrafficDensity();
      this.sound.init();
      this.sound.startMusic();
    }
  }

  fmtTime(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const r = (s % 60).toFixed(1).padStart(4, '0');
    return `${m}:${r}`;
  }

  renderRacingSetupUI() {
    const wrap = document.getElementById('race-circuits-list');
    const champBadge = document.getElementById('race-champ-status');
    const aiRow = document.getElementById('race-ai-row');
    if (aiRow) {
      const showAi = this.raceConfig.raceMode === 'quick' || this.raceConfig.raceMode === 'championship';
      aiRow.classList.toggle('hidden', !showAi);
    }

    document.querySelectorAll('[data-rmode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.rmode === this.raceConfig.raceMode);
    });
    document.querySelectorAll('[data-rdiff]').forEach((b) => {
      b.classList.toggle('active', b.dataset.rdiff === this.raceConfig.difficulty);
    });
    document.querySelectorAll('[data-rai]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.rai) === this.raceConfig.aiCount);
    });

    if (champBadge && this.save.racing) {
      const ch = this.save.racing.championship;
      const unlocked = ch.unlockedRewards.includes('champ_gold') ? ' · 🏆' : '';
      champBadge.textContent = `${this.tr('winsLabel')}: ${this.save.racing.wins} · ${this.tr('champPoints')}: ${ch.points}${unlocked}`;
    }

    if (!wrap) return;
    if (this.raceConfig.raceMode === 'championship') {
      const ch = this.save.racing.championship;
      wrap.innerHTML = CHAMPIONSHIP_ORDER.map((cid, idx) => {
        const c = RACE_CIRCUITS.find((x) => x.id === cid) || RACE_CIRCUITS[0];
        const status = idx < ch.round && ch.active ? 'DONE' : idx === ch.round ? 'NEXT' : 'UPCOMING';
        const best = this.save.racing.bestTimes[cid];
        return `
          <div class="mission-card ${idx === ch.round ? 'champ-next' : ''}">
            <div>
              <div class="m-title">Round ${idx + 1}: ${c.name} <span class="type-tag">${status}</span></div>
              <div class="m-sub">${c.desc} · ${c.laps} Laps${best ? ` · PB ${this.fmtTime(best)}` : ''}</div>
            </div>
          </div>`;
      }).join('');
      return;
    }

    wrap.innerHTML = RACE_CIRCUITS.map((c) => {
      const best = this.save.racing.bestTimes[c.id];
      const active = c.id === this.raceConfig.circuitId;
      return `
        <div class="mission-card ${active ? 'circuit-active' : ''}">
          <div>
            <div class="m-title">${c.name} <span class="type-tag">${this.raceConfig.raceMode === 'time_trial' ? '1 LAP' : `${c.laps} LAPS`}</span></div>
            <div class="m-sub">${c.desc} · Reward ₹${c.rewardBase}${best ? ` · PB ${this.fmtTime(best)}` : ''}</div>
          </div>
          <button class="btn-small ${active ? 'gold' : ''}" data-rcirc="${c.id}">${active ? '✓' : 'SELECT'}</button>
        </div>`;
    }).join('');

    wrap.querySelectorAll('[data-rcirc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.raceConfig.circuitId = btn.dataset.rcirc;
        this.renderRacingSetupUI();
      });
    });
  }

  startSelectedRace() {
    this.sound.init();
    if (!this.savedOpenWorldPos) {
      this.savedOpenWorldPos = {
        x: this.autoState.x,
        z: this.autoState.z,
        yaw: this.autoState.yaw,
        fuel: this.autoState.fuel,
        health: this.autoState.health,
        wasMission: Boolean(this.activeMission),
      };
    }
    this.waitingPaxMesh.visible = false;
    this.destBeacon.group.visible = false;
    this.playerAuto.passengerGroup.visible = false;
    this.racing.startRace({
      raceMode: this.raceConfig.raceMode,
      circuitId: this.raceConfig.circuitId,
      difficulty: this.raceConfig.difficulty,
      aiCount: this.raceConfig.aiCount,
      autoState: this.autoState,
    });
    const preset = GRAPHICS_PRESETS[this.save.settings.graphics] || GRAPHICS_PRESETS.MEDIUM;
    this.world.updateStreaming(this.autoState.x, this.autoState.z, preset.viewDistance, preset.midLodDistance);
    this.setMode('racing');
    this.updateHUD();
  }

  restartActiveRace() {
    if (!this.racing.active) return;
    this.startSelectedRace();
  }

  exitRacingToMenu(toOpenWorld = false) {
    this.racing.stop();
    const resEl = document.getElementById('race-results-menu');
    if (resEl) resEl.classList.add('hidden');
    if (this.savedOpenWorldPos) {
      this.autoState.x = this.savedOpenWorldPos.x;
      this.autoState.z = this.savedOpenWorldPos.z;
      this.autoState.yaw = this.savedOpenWorldPos.yaw;
      this.autoState.speed = 0;
      this.savedOpenWorldPos = null;
    }
    if (this.activeMission) {
      const m = this.activeMission;
      const target = m.phase === 'pickup' ? m.from : m.to;
      this.destBeacon.group.position.set(target.x, 0, target.z);
      this.destBeacon.group.visible = true;
      if (m.phase === 'pickup') this.waitingPaxMesh.visible = true;
      else this.playerAuto.passengerGroup.visible = true;
    }
    persistSave(this.save);
    this.setMode(toOpenWorld ? (this.activeMission ? 'mission' : 'roaming') : 'menu');
    this.renderRacingSetupUI();
    this.updateHUD();
  }

  showRaceResults(res) {
    if (!res) return;
    persistSave(this.save);
    const modal = document.getElementById('race-results-menu');
    const titleEl = document.getElementById('race-res-title');
    const subEl = document.getElementById('race-res-sub');
    const statsEl = document.getElementById('race-res-stats');
    const boardEl = document.getElementById('race-res-standings');
    const nextBtn = document.getElementById('btn-race-next');
    if (!modal || !statsEl) return;

    titleEl.textContent = res.failedTime ? 'TIME UP!' : res.won ? '🏆 RACE WINNER!' : `FINISHED #${res.position}`;
    subEl.textContent = `${res.circuitName} · ${res.raceMode.replace('_', ' ').toUpperCase()}`;

    statsEl.innerHTML = `
      <div class="econ-cell"><span>Position</span><strong>#${res.position}/${res.totalRacers}</strong></div>
      <div class="econ-cell"><span>Time</span><strong>${this.fmtTime(res.elapsed)}</strong></div>
      <div class="econ-cell"><span>Best Time</span><strong>${res.bestTime ? this.fmtTime(res.bestTime) : '—'}${res.isNewBest ? ' ★' : ''}</strong></div>
      <div class="econ-cell"><span>Reward</span><strong>+₹${res.reward}</strong></div>
    `;

    boardEl.innerHTML = res.standings.map((e, i) => `
      <div class="history-row ${e.isPlayer ? 'race-you-row' : ''}">
        <span><strong>#${i + 1}</strong> ${e.name}</span>
        <span>${e.finished ? this.fmtTime(e.finishTime) : 'Racing...'}</span>
      </div>`).join('');

    if (res.raceMode === 'championship') {
      boardEl.innerHTML += `<div class="modal-note">Championship Points: +${res.champPointsEarned} (Total: ${res.champTotalPoints})${res.champUnlocked ? ' · 🏅 GOLD TROPHY UNLOCKED!' : ''}${res.champCompleteBonus ? ` · Series Bonus +₹${res.champCompleteBonus}` : ''}</div>`;
    }

    if (nextBtn) nextBtn.classList.toggle('hidden', !res.hasNextChampRound);
    modal.classList.remove('hidden');
  }

  updateGaragePreviewUI() {
    document.getElementById('garage-money').textContent = `₹${this.save.money}`;
    const upgWrap = document.getElementById('upgrades-list');
    upgWrap.innerHTML = UPGRADE_CATALOG.map((u) => {
      const lv = this.save.upgrades[u.id] || 1;
      const cost = u.baseCost + (lv - 1) * u.costStep;
      const maxed = lv >= u.maxLevel;
      return `
        <div class="upg-card">
          <div>
            <div class="upg-title">${u.name} <span>Lv ${lv}/${u.maxLevel}</span></div>
            <div class="upg-desc">${u.desc}</div>
          </div>
          <button class="btn-small ${maxed ? 'disabled' : ''}" data-upg="${u.id}" ${maxed ? 'disabled' : ''}>
            ${maxed ? 'MAX' : `₹${cost}`}
          </button>
        </div>`;
    }).join('');

    upgWrap.querySelectorAll('[data-upg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.upg;
        const u = UPGRADE_CATALOG.find((x) => x.id === id);
        const lv = this.save.upgrades[id] || 1;
        const cost = u.baseCost + (lv - 1) * u.costStep;
        if (lv >= u.maxLevel || this.save.money < cost) {
          this.showToast(`Need ₹${cost}`);
          return;
        }
        this.save.money -= cost;
        this.save.garageSpent += cost;
        this.save.upgrades[id] = lv + 1;
        persistSave(this.save);
        this.sound.playServiceChime();
        this.updateGaragePreviewUI();
      });
    });

    const custWrap = document.getElementById('custom-list');
    const makeSwatches = (arr, ownedKey, selectedKey, typeLabel) => `
      <div class="cust-section">
        <div class="cust-label">${typeLabel}</div>
        <div class="cust-row">
          ${arr.map((item) => {
            const owned = this.save[ownedKey].includes(item.id);
            const active = this.save.selectedAuto[selectedKey] === item.id;
            return `<button class="cust-btn ${active ? 'active' : ''}" data-ctype="${selectedKey}" data-cid="${item.id}" data-cost="${item.cost}">
              ${item.name} ${owned ? (active ? '✓' : '') : `· ₹${item.cost}`}
            </button>`;
          }).join('')}
        </div>
      </div>`;

    custWrap.innerHTML =
      makeSwatches(CUSTOMIZATION.bodyColors, 'ownedBodies', 'body', 'Auto Colour') +
      makeSwatches(CUSTOMIZATION.canopyColors, 'ownedCanopies', 'canopy', 'Canopy Colour') +
      makeSwatches(CUSTOMIZATION.seatDesigns, 'ownedSeats', 'seat', 'Seat Design') +
      makeSwatches(CUSTOMIZATION.wheels, 'ownedWheels', 'wheel', 'Wheel Customisation') +
      makeSwatches(CUSTOMIZATION.headlights, 'ownedHeadlights', 'headlight', 'Headlight Colour') +
      makeSwatches(CUSTOMIZATION.horns, 'ownedHorns', 'horn', 'Horn Selection');

    custWrap.querySelectorAll('.cust-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.ctype;
        const id = btn.dataset.cid;
        const cost = Number(btn.dataset.cost);
        const ownedMap = {
          body: 'ownedBodies',
          canopy: 'ownedCanopies',
          seat: 'ownedSeats',
          wheel: 'ownedWheels',
          headlight: 'ownedHeadlights',
          horn: 'ownedHorns',
        };
        const ownedKey = ownedMap[key];
        if (!this.save[ownedKey].includes(id)) {
          if (this.save.money < cost) {
            this.showToast(`Need ₹${cost}`);
            return;
          }
          this.save.money -= cost;
          this.save.garageSpent += cost;
          this.save[ownedKey].push(id);
        }
        this.save.selectedAuto[key] = id;
        this.playerAuto.applyColors(this.getActiveCustomColors());
        persistSave(this.save);
        this.sound.playServiceChime();
        if (key === 'horn') this.sound.playHorn(id);
        this.updateGaragePreviewUI();
      });
    });
  }

  renderMissionsUI() {
    const econ = document.getElementById('economy-summary');
    if (econ) {
      econ.innerHTML = `
        <div class="econ-cell"><span>${this.tr('todayEarnings')}</span><strong>₹${this.save.todayEarnings}</strong></div>
        <div class="econ-cell"><span>${this.tr('totalEarnings')}</span><strong>₹${this.save.totalEarnings}</strong></div>
        <div class="econ-cell"><span>${this.tr('fuelSpent')}</span><strong>₹${this.save.fuelSpent}</strong></div>
        <div class="econ-cell"><span>${this.tr('repairSpent')}</span><strong>₹${this.save.repairSpent}</strong></div>
        <div class="econ-cell"><span>${this.tr('garageSpent')}</span><strong>₹${this.save.garageSpent}</strong></div>
      `;
    }

    const avail = document.getElementById('missions-available');
    avail.innerHTML = this.availableMissions.map((m, idx) => `
      <div class="mission-card">
        <div>
          <div class="m-title">${m.passengerName} · <span class="type-tag">${m.rideType.toUpperCase()}</span> · <span class="diff-tag diff-${m.difficulty.toLowerCase()}">${m.difficulty}</span></div>
          <div class="m-sub">${m.from.label} → ${m.to.label} (${m.dist}m)</div>
        </div>
        <button class="btn-small gold" data-midx="${idx}">${this.tr('accept')} · ₹${m.reward}</button>
      </div>`).join('');

    avail.querySelectorAll('[data-midx]').forEach((b) => {
      b.addEventListener('click', () => {
        const m = this.availableMissions[Number(b.dataset.midx)];
        if (m) this.startMission(m);
      });
    });

    const hist = document.getElementById('missions-history');
    if (this.save.missionHistory.length === 0) {
      hist.innerHTML = '<div class="empty-note">No completed trips yet. Accept a ride to earn ₹!</div>';
    } else {
      hist.innerHTML = this.save.missionHistory.map((h) => `
        <div class="history-row">
          <span>${h.passenger} (${(h.rideType || 'ride').toUpperCase()}): ${h.from} → ${h.to}</span>
          <strong class="earn-txt">+₹${h.reward}</strong>
        </div>`).join('');
    }
  }

  renderFullMap() {
    const canvas = document.getElementById('full-map-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const padX = 48;
    const padY = 26;
    const toMap = (x, z) => [
      padX + ((x + 700) / 1400) * (w - padX * 2),
      padY + ((z + 700) / 1400) * (h - padY * 2),
    ];

    ctx.fillStyle = '#0f2933';
    ctx.fillRect(0, 0, w, h);

    // Arabian Sea west & south
    ctx.fillStyle = '#0e4f63';
    ctx.fillRect(0, 0, toMap(-660, 0)[0], h);
    ctx.fillRect(0, toMap(0, 660)[1], w, h);

    // 5x5 road grid
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 8;
    GRID_COORDS.forEach((c) => {
      const [x1, y1] = toMap(c, -660);
      const [x2, y2] = toMap(c, 660);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

      const [hx1, hy1] = toMap(-660, c);
      const [hx2, hy2] = toMap(660, c);
      ctx.beginPath(); ctx.moveTo(hx1, hy1); ctx.lineTo(hx2, hy2); ctx.stroke();
    });

    // GPS route line
    if (this.currentRoutePts.length > 1) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      this.currentRoutePts.forEach((pt, idx) => {
        const [mx, my] = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.stroke();
    }

    // Fuel stations (green dots) & Garages (orange squares) & Auto stands (cyan dots)
    FUEL_STATIONS.forEach((f) => {
      const [fx, fy] = toMap(f.x, f.z);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();
    });
    GARAGE_SPOTS.forEach((g) => {
      const [gx, gy] = toMap(g.x, g.z);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(gx - 4, gy - 4, 8, 8);
    });
    AUTO_STANDS.forEach((s) => {
      const [sx, sy] = toMap(s.x, s.z);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(sx, sy, 3.5, 0, Math.PI * 2); ctx.fill();
    });

    // All 20 Mumbai locations
    LOCATIONS.forEach((loc) => {
      const [lx, ly] = toMap(loc.x, loc.z);
      ctx.fillStyle = loc.color;
      ctx.beginPath(); ctx.arc(lx, ly, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff8e7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fff8e7';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = lx < 78 ? 'left' : lx > w - 78 ? 'right' : 'center';
      const labelY = ly < 24 ? ly + 15 : ly - 8;
      ctx.fillText(loc.name, lx, labelY);
    });

    // Player auto dot
    const [px, py] = toMap(this.autoState.x, this.autoState.z);
    ctx.fillStyle = '#ffcb05';
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#08262e';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  bindUI() {
    document.getElementById('btn-play').addEventListener('click', () => {
      this.sound.init();
      if (!this.activeMission) this.setMode('roaming');
      else this.setMode('mission');
    });
    const newBtn = document.getElementById('btn-newgame');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        this.sound.init();
        this.autoState.x = 0; this.autoState.z = 36; this.autoState.yaw = 0;
        this.autoState.speed = 0;
        this.activeMission = null;
        this.meter = { active: false, distMeters: 0, waitSec: 0, fare: 0 };
        this.gpsWaypoint = null;
        this.currentRoutePts = [];
        this.destBeacon.group.visible = false;
        this.waitingPaxMesh.visible = false;
        this.playerAuto.passengerGroup.visible = false;
        this.generateMissionBoard();
        this.startMission(this.availableMissions[0]);
      });
    }
    document.getElementById('btn-freeroam').addEventListener('click', () => {
      this.sound.init();
      this.setMode('roaming');
    });
    document.getElementById('btn-open-missions').addEventListener('click', () => {
      this.renderMissionsUI();
      document.getElementById('missions-menu').classList.remove('hidden');
    });
    document.getElementById('btn-close-missions').addEventListener('click', () => {
      document.getElementById('missions-menu').classList.add('hidden');
    });
    document.getElementById('btn-open-garage').addEventListener('click', () => this.setMode('garage'));
    document.getElementById('btn-hud-garage').addEventListener('click', () => this.setMode('garage'));
    document.getElementById('btn-close-garage').addEventListener('click', () => {
      this.setMode(this.activeMission ? 'mission' : 'roaming');
    });

    document.getElementById('btn-repair-garage').addEventListener('click', () => {
      const cost = Math.max(0, Math.round((100 - this.autoState.health) * FARE_RULES.repairCostPerPercent));
      if (cost === 0) { this.showToast('Auto is already in mint condition!'); return; }
      if (this.save.money < cost) { this.showToast(`Need ₹${cost} to repair`); return; }
      this.save.money -= cost;
      this.save.repairSpent += cost;
      this.autoState.health = 100;
      persistSave(this.save);
      this.sound.playServiceChime();
      this.updateGaragePreviewUI();
      this.showToast(`Repaired for ₹${cost}!`);
    });

    document.getElementById('btn-refuel-garage').addEventListener('click', () => {
      const cost = Math.max(0, Math.round((100 - this.autoState.fuel) * FARE_RULES.fuelCostPerPercent));
      if (cost === 0) { this.showToast('Tank is already full!'); return; }
      if (this.save.money < cost) { this.showToast(`Need ₹${cost} to refuel`); return; }
      this.save.money -= cost;
      this.save.fuelSpent += cost;
      this.autoState.fuel = 100;
      persistSave(this.save);
      this.sound.playServiceChime();
      this.updateGaragePreviewUI();
      this.showToast(`Refueled for ₹${cost}!`);
    });

    const openMap = () => {
      this.renderFullMap();
      document.getElementById('city-map-menu').classList.remove('hidden');
    };
    document.getElementById('btn-open-map').addEventListener('click', openMap);
    document.getElementById('btn-hud-map').addEventListener('click', openMap);
    document.getElementById('btn-close-map').addEventListener('click', () => {
      document.getElementById('city-map-menu').classList.add('hidden');
    });

    const mapBtns = document.getElementById('map-location-btns');
    mapBtns.innerHTML = LOCATIONS.map((l) => `<button class="btn-small" data-loc="${l.id}">${l.name}</button>`).join('');
    mapBtns.querySelectorAll('[data-loc]').forEach((b) => {
      b.addEventListener('click', () => {
        const loc = LOCATIONS.find((x) => x.id === b.dataset.loc);
        if (!loc) return;
        this.gpsWaypoint = { x: loc.x, z: loc.z, label: loc.name };
        this.currentRoutePts = this.world.computeRoute(this.autoState.x, this.autoState.z, loc.x, loc.z);
        this.renderFullMap();
        this.showToast(`GPS set to ${loc.name}`);
      });
    });

    // Settings
    document.getElementById('btn-open-settings').addEventListener('click', () => {
      document.getElementById('settings-menu').classList.remove('hidden');
    });
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      document.getElementById('settings-menu').classList.add('hidden');
    });

    // Graphics: Strictly LOW and MEDIUM
    document.querySelectorAll('[data-gfx]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.gfx === this.save.settings.graphics);
      btn.addEventListener('click', () => {
        this.applyGraphics(btn.dataset.gfx);
        document.querySelectorAll('[data-gfx]').forEach((b) => b.classList.toggle('active', b === btn));
        this.showToast(`Graphics: ${btn.dataset.gfx}`);
      });
    });

    document.querySelectorAll('[data-density]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.density === this.save.settings.trafficDensity);
      btn.addEventListener('click', () => {
        this.save.settings.trafficDensity = btn.dataset.density;
        document.querySelectorAll('[data-density]').forEach((b) => b.classList.toggle('active', b === btn));
        this.applyTrafficDensity();
        persistSave(this.save);
      });
    });

    document.querySelectorAll('[data-weather]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.weather === this.save.settings.weather);
      btn.addEventListener('click', () => {
        this.save.settings.weather = btn.dataset.weather;
        document.querySelectorAll('[data-weather]').forEach((b) => b.classList.toggle('active', b === btn));
        this.generateMissionBoard();
        persistSave(this.save);
      });
    });

    document.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.applyLanguage(btn.dataset.lang);
        persistSave(this.save);
      });
    });

    document.querySelectorAll('[data-layout]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.layout === this.save.settings.controlLayout);
      btn.addEventListener('click', () => {
        this.save.settings.controlLayout = btn.dataset.layout;
        this.applyControlLayout(btn.dataset.layout);
        document.querySelectorAll('[data-layout]').forEach((b) => b.classList.toggle('active', b === btn));
        persistSave(this.save);
      });
    });

    const wireSlider = (id, key, onChange) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = String(Math.round(this.save.settings[key] * 100));
      el.addEventListener('input', () => {
        this.save.settings[key] = Number(el.value) / 100;
        if (onChange) onChange();
        persistSave(this.save);
      });
    };
    wireSlider('vol-music', 'musicVol', () => this.sound.setVolumes(this.save.settings));
    wireSlider('vol-sfx', 'sfxVol', () => this.sound.setVolumes(this.save.settings));
    wireSlider('vol-ambient', 'ambientVol', () => this.sound.setVolumes(this.save.settings));
    wireSlider('steer-sens', 'steerSensitivity');
    wireSlider('cam-sens', 'camSmoothness');

    const dayToggle = document.getElementById('toggle-daycycle');
    if (dayToggle) {
      dayToggle.checked = Boolean(this.save.settings.dayCycle);
      dayToggle.addEventListener('change', () => {
        this.save.settings.dayCycle = dayToggle.checked;
        persistSave(this.save);
      });
    }
    const fpsToggle = document.getElementById('toggle-fps');
    if (fpsToggle) {
      fpsToggle.checked = Boolean(this.save.settings.showFps);
      fpsToggle.addEventListener('change', () => {
        this.save.settings.showFps = fpsToggle.checked;
        document.getElementById('hud-fps').classList.toggle('hidden', !fpsToggle.checked);
        persistSave(this.save);
      });
      document.getElementById('hud-fps').classList.toggle('hidden', !fpsToggle.checked);
    }

    // Two-tap safe Reset Save confirmation
    const resetBtn = document.getElementById('btn-reset-save');
    resetBtn.addEventListener('click', () => {
      if (!this.resetArmed) {
        this.resetArmed = true;
        resetBtn.textContent = this.tr('confirmReset');
        setTimeout(() => {
          this.resetArmed = false;
          resetBtn.textContent = this.tr('resetSave');
        }, 4000);
        return;
      }
      this.resetArmed = false;
      resetBtn.textContent = this.tr('resetSave');
      this.save = resetSaveData();
      this.autoState.x = 0; this.autoState.z = 36; this.autoState.yaw = 0;
      this.autoState.fuel = 100; this.autoState.health = 100; this.autoState.speed = 0;
      this.activeMission = null;
      this.meter = { active: false, distMeters: 0, waitSec: 0, fare: 0 };
      this.playerAuto.applyColors(this.getActiveCustomColors());
      this.applyGraphics(this.save.settings.graphics);
      this.applyLanguage(this.save.settings.language);
      this.showToast('Save data reset');
    });

    document.getElementById('btn-pause').addEventListener('click', () => {
      this.resumeMode = this.mode;
      this.setMode('paused');
    });
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.setMode(this.resumeMode || (this.activeMission ? 'mission' : 'roaming'));
    });
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      if (this.racing.active) this.exitRacingToMenu(false);
      else this.setMode('menu');
    });

    // Racing Mode UI bindings
    const openRacingBtn = document.getElementById('btn-open-racing');
    if (openRacingBtn) {
      openRacingBtn.addEventListener('click', () => {
        this.renderRacingSetupUI();
        document.getElementById('racing-menu').classList.remove('hidden');
      });
    }
    const closeRacingBtn = document.getElementById('btn-close-racing');
    if (closeRacingBtn) {
      closeRacingBtn.addEventListener('click', () => {
        document.getElementById('racing-menu').classList.add('hidden');
      });
    }
    document.querySelectorAll('[data-rmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.raceConfig.raceMode = btn.dataset.rmode;
        this.renderRacingSetupUI();
      });
    });
    document.querySelectorAll('[data-rdiff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.raceConfig.difficulty = btn.dataset.rdiff;
        this.save.racing.difficulty = btn.dataset.rdiff;
        persistSave(this.save);
        this.renderRacingSetupUI();
      });
    });
    document.querySelectorAll('[data-rai]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.raceConfig.aiCount = Number(btn.dataset.rai);
        this.renderRacingSetupUI();
      });
    });
    const startRaceBtn = document.getElementById('btn-start-race');
    if (startRaceBtn) {
      startRaceBtn.addEventListener('click', () => this.startSelectedRace());
    }
    const restartRaceBtn = document.getElementById('btn-race-restart');
    if (restartRaceBtn) {
      restartRaceBtn.addEventListener('click', () => this.restartActiveRace());
    }
    const raceAgainBtn = document.getElementById('btn-race-again');
    if (raceAgainBtn) {
      raceAgainBtn.addEventListener('click', () => {
        document.getElementById('race-results-menu').classList.add('hidden');
        this.startSelectedRace();
      });
    }
    const raceNextBtn = document.getElementById('btn-race-next');
    if (raceNextBtn) {
      raceNextBtn.addEventListener('click', () => {
        document.getElementById('race-results-menu').classList.add('hidden');
        this.startSelectedRace();
      });
    }
    const raceMenuBtn = document.getElementById('btn-race-menu');
    if (raceMenuBtn) {
      raceMenuBtn.addEventListener('click', () => this.exitRacingToMenu(false));
    }

    document.getElementById('btn-cam').addEventListener('click', () => {
      this.camMode = (this.camMode + 1) % 3;
      this.showToast(this.camMode === 2 ? 'Interior Cockpit View' : this.camMode === 1 ? 'Wide Chase Cam' : 'Close Chase Cam');
    });
    document.getElementById('btn-ind-left').addEventListener('click', () => {
      this.indicator = this.indicator === -1 ? 0 : -1;
      this.indTimer = 0;
    });
    document.getElementById('btn-ind-right').addEventListener('click', () => {
      this.indicator = this.indicator === 1 ? 0 : 1;
      this.indTimer = 0;
    });
    document.getElementById('btn-headlight').addEventListener('click', () => {
      this.headlightsForced = this.headlightsForced === true ? false : true;
      this.showToast(this.headlightsForced ? 'Headlights ON' : 'Headlights OFF');
    });
    document.getElementById('btn-context-action').addEventListener('click', () => this.handleContextAction());
  }

  handleContextAction() {
    if (!this.nearbyService) return;
    if (this.nearbyService.type === 'pickup') {
      this.completePickup();
    } else if (this.nearbyService.type === 'dropoff') {
      this.completeDropoff();
    } else if (this.nearbyService.type === 'fuel') {
      const fCost = Math.max(0, Math.round((100 - this.autoState.fuel) * FARE_RULES.fuelCostPerPercent));
      const rCost = Math.max(0, Math.round((100 - this.autoState.health) * FARE_RULES.repairCostPerPercent));
      const total = fCost + rCost;
      if (total === 0) { this.showToast('Full tank & mint auto!'); return; }
      if (this.save.money < total) { this.showToast(`Need ₹${total}`); return; }
      this.save.money -= total;
      this.save.fuelSpent += fCost;
      this.save.repairSpent += rCost;
      this.autoState.fuel = 100;
      this.autoState.health = 100;
      persistSave(this.save);
      this.sound.playServiceChime();
      this.showToast(`Refueled & Repaired (-₹${total})`);
    } else if (this.nearbyService.type === 'garage') {
      this.setMode('garage');
    } else if (this.nearbyService.type === 'stand') {
      this.generateMissionBoard();
      this.renderMissionsUI();
      document.getElementById('missions-menu').classList.remove('hidden');
    }
  }

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'KeyH') this.sound.playHorn(this.save.selectedAuto.horn);
      if (e.code === 'KeyC') this.camMode = (this.camMode + 1) % 3;
      if (e.code === 'KeyE') this.handleContextAction();
      if (e.code === 'KeyQ') this.indicator = this.indicator === -1 ? 0 : -1;
      if (e.code === 'KeyZ') this.indicator = this.indicator === 1 ? 0 : 1;
      if (e.code === 'KeyL') this.headlightsForced = this.headlightsForced === true ? false : true;
      if (e.code === 'KeyP' || e.code === 'Escape') this.handleBackButton();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    // Multi-touch safe pointer bindings (simultaneous steering + gas + brake + horn!)
    const bindTouch = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      const activeIds = new Set();
      const on = (e) => {
        e.preventDefault();
        this.sound.init();
        if (e.pointerId !== undefined) activeIds.add(e.pointerId);
        this.touch[key] = true;
        el.classList.add('pressed');
      };
      const off = (e) => {
        if (e.pointerId !== undefined) activeIds.delete(e.pointerId);
        if (activeIds.size === 0 || e.pointerId === undefined) {
          this.touch[key] = false;
          el.classList.remove('pressed');
        }
      };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('pointerleave', off);
    };
    bindTouch('tc-left', 'left');
    bindTouch('tc-right', 'right');
    bindTouch('tc-gas', 'gas');
    bindTouch('tc-brake', 'brake');
    bindTouch('tc-rev', 'reverse');
    bindTouch('tc-handbrake', 'handbrake');

    const hornEl = document.getElementById('tc-horn');
    hornEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.sound.init();
      this.sound.playHorn(this.save.selectedAuto.horn);
    });
  }

  updateDayNightWeather(dt) {
    if (this.save.settings.dayCycle && (this.mode === 'roaming' || this.mode === 'mission')) {
      this.save.settings.timeOfDay = (this.save.settings.timeOfDay + dt * 0.05) % 24;
    }
    const tod = this.save.settings.timeOfDay;
    const dayFactor = THREE.MathUtils.clamp(Math.sin(((tod - 6) / 12) * Math.PI) * 1.15, 0, 1);
    const nightFactor = 1 - dayFactor;
    const isCloudy = this.save.settings.weather === 'cloudy';
    const isMonsoon = this.save.settings.weather === 'monsoon';

    const skyKey = `${Math.round(dayFactor * 10)}_${this.save.settings.weather}`;
    if (skyKey !== this.lastSkyKey) {
      this.lastSkyKey = skyKey;
      const sc = this.skyCtx;
      const sw = this.skyCanvas.width;
      const sh = this.skyCanvas.height;
      const g = sc.createLinearGradient(0, 0, 0, sh);
      let cloudColor = 'rgba(255,250,242,0.22)';
      if (isMonsoon) {
        g.addColorStop(0, dayFactor > 0.3 ? '#1e2c3a' : '#0a0f18');
        g.addColorStop(0.6, dayFactor > 0.3 ? '#47596b' : '#1b2230');
        g.addColorStop(1, dayFactor > 0.3 ? '#6b7985' : '#2a303d');
        cloudColor = 'rgba(180,192,205,0.18)';
      } else if (isCloudy) {
        g.addColorStop(0, dayFactor > 0.3 ? '#556c82' : '#0f172a');
        g.addColorStop(0.62, dayFactor > 0.3 ? '#9ba9b6' : '#232c3d');
        g.addColorStop(1, dayFactor > 0.3 ? '#ced3d7' : '#353c4c');
        cloudColor = 'rgba(236,240,244,0.24)';
      } else if (dayFactor < 0.25) {
        // Warm amber-indigo Mumbai night sky
        g.addColorStop(0, '#070b16');
        g.addColorStop(0.58, '#171f36');
        g.addColorStop(1, '#362d32');
        cloudColor = 'rgba(90,98,125,0.12)';
      } else if (dayFactor < 0.50) {
        // Golden hour / Sunset over Arabian Sea
        g.addColorStop(0, '#3a6294');
        g.addColorStop(0.50, '#ca8b6c');
        g.addColorStop(0.84, '#f0c892');
        g.addColorStop(1, '#f7e3be');
        cloudColor = 'rgba(255,232,196,0.38)';
      } else {
        // Fresh crisp sunny sky blue matching reference look!
        g.addColorStop(0, '#4f8ed6');
        g.addColorStop(0.45, '#8abfed');
        g.addColorStop(0.78, '#c6e0f7');
        g.addColorStop(1, '#eef5fb');
        cloudColor = 'rgba(255,255,255,0.68)';
      }
      sc.fillStyle = g;
      sc.fillRect(0, 0, sw, sh);

      // Soft puffy cumulus cloud clusters for bright cheerful sky depth
      sc.fillStyle = cloudColor;
      for (let i = 0; i < 10; i++) {
        const cx = ((i * 58 + 14) % sw);
        const cy = 24 + ((i * 17) % 44);
        const rx = 20 + (i % 4) * 10;
        const ry = 7 + (i % 3) * 3.5;
        sc.beginPath(); sc.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); sc.fill();
        sc.beginPath(); sc.ellipse(cx - rx * 0.45, cy + 2, rx * 0.65, ry * 0.78, 0, 0, Math.PI * 2); sc.fill();
        sc.beginPath(); sc.ellipse(cx + rx * 0.48, cy + 3, rx * 0.60, ry * 0.72, 0, 0, Math.PI * 2); sc.fill();
      }
      this.skyTex.needsUpdate = true;
      this.updateEnvFromSky(dayFactor > 0.3 ? 0x6f6e68 : 0x262426);
    }

    const weatherDim = isMonsoon ? 0.50 : isCloudy ? 0.78 : 1.0;
    this.sun.intensity = (0.36 + dayFactor * 1.92) * weatherDim;
    this.hemi.intensity = (0.42 + dayFactor * 0.86) * weatherDim;
    this.sun.color.setHex(
      isMonsoon ? 0xb8c8d8 :
      dayFactor < 0.25 ? 0x8ea4d2 :
      dayFactor < 0.50 ? 0xffcc8a : 0xfff4d9
    );
    this.renderer.toneMappingExposure = isMonsoon ? 1.02 : dayFactor < 0.25 ? 1.12 : 1.12;
    this.scene.fog.color.setHex(
      isMonsoon ? (dayFactor > 0.3 ? 0x5a6875 : 0x222732) :
      isCloudy ? (dayFactor > 0.3 ? 0xc2ccd4 : 0x28303f) :
      dayFactor < 0.25 ? 0x1e1f2d :
      dayFactor < 0.50 ? 0xe6c8a4 : 0xdde9f4
    );
    this.scene.fog.density = isMonsoon ? 0.0044 : isCloudy ? 0.0024 : 0.00115;

    this.world.setWetness(isMonsoon ? 1 : 0);
    this.world.setNightFactor(isMonsoon ? Math.max(0.5, nightFactor) : nightFactor);

    this.rainPoints.visible = isMonsoon;
    if (isMonsoon) {
      this.rainPoints.position.set(this.autoState.x, 0, this.autoState.z);
      const pos = this.rainGeo.attributes.position.array;
      const limit = (GRAPHICS_PRESETS[this.save.settings.graphics] || GRAPHICS_PRESETS.MEDIUM).rainCount;
      for (let i = 0; i < limit; i++) {
        pos[i * 3 + 1] -= 38 * dt;
        if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 32;
      }
      this.rainGeo.attributes.position.needsUpdate = true;
      this.wiperPhase += dt * 5.2;
      this.playerAuto.wiperPivot.rotation.z = Math.sin(this.wiperPhase) * 0.75;
    } else {
      this.playerAuto.wiperPivot.rotation.z = THREE.MathUtils.lerp(this.playerAuto.wiperPivot.rotation.z, -1.28, dt * 6);
    }

    const lightsOn = this.headlightsForced !== null ? this.headlightsForced : (nightFactor > 0.4 || isMonsoon);
    this.playerAuto.headSpot.intensity = lightsOn ? 18 : 0;
    this.playerAuto.hlHaloMat.opacity = lightsOn ? 0.85 : 0;
  }

  updatePlayerPhysics(dt) {
    const a = this.autoState;
    const upg = this.save.upgrades;
    const maxSpeed = 20 + upg.engine * 2.5;
    const accel = 10.8 + upg.engine * 1.45; // Weighted pickup feel
    const brakeForce = 16 + upg.brakes * 2.3;
    const steerSens = this.save.settings.steerSensitivity || 1.0;
    const steerRate = (1.95 + upg.handling * 0.14) * steerSens;
    const fuelEfficiency = 0.042 / (1 + (upg.fuel - 1) * 0.18);

    const gas = this.keys.ArrowUp || this.keys.KeyW || this.touch.gas;
    const brake = this.keys.ArrowDown || this.keys.KeyS || this.touch.brake;
    const rev = this.touch.reverse;
    const hb = this.keys.Space || this.touch.handbrake;
    const left = this.keys.ArrowLeft || this.keys.KeyA || this.touch.left;
    const right = this.keys.ArrowRight || this.keys.KeyD || this.touch.right;

    a.braking = brake || hb;

    if (a.fuel > 0.1) {
      if (gas) a.speed += accel * dt;
      else if (rev || (brake && a.speed <= 0.6)) a.speed -= accel * 0.65 * dt;
      else if (brake) a.speed = Math.max(0, a.speed - brakeForce * dt);
      else a.speed *= Math.pow(0.45, dt);
    } else {
      a.speed *= Math.pow(0.25, dt);
    }

    if (hb) {
      a.speed *= Math.pow(0.08, dt);
      if (Math.abs(a.speed) > 6 && Math.random() < 0.08) this.sound.playBrakeScreech();
    }

    a.speed = THREE.MathUtils.clamp(a.speed, -8.5, maxSpeed);
    const prevX = a.x;
    const prevZ = a.z;

    const steerInput = (left ? 1 : 0) - (right ? 1 : 0);
    // Natural steering return when released
    const steerLerp = steerInput === 0 ? 12.5 : 8.5 * steerSens;
    a.steerAngle = THREE.MathUtils.lerp(a.steerAngle, steerInput * 0.46, Math.min(1, dt * steerLerp));

    if (Math.abs(a.speed) > 0.25) {
      const turnDir = a.speed >= 0 ? 1 : -1;
      const speedFactor = THREE.MathUtils.clamp(Math.abs(a.speed) / 6, 0.25, 1.0);
      a.yaw += (a.steerAngle / 0.46) * steerRate * speedFactor * turnDir * (hb ? 1.35 : 1.0) * dt;
    }

    a.x -= Math.sin(a.yaw) * a.speed * dt;
    a.z -= Math.cos(a.yaw) * a.speed * dt;
    a.x = THREE.MathUtils.clamp(a.x, -WORLD_BOUND, WORLD_BOUND);
    a.z = THREE.MathUtils.clamp(a.z, -WORLD_BOUND, WORLD_BOUND);

    // Building & seawall collision
    const radius = 1.15;
    for (let i = 0; i < this.world.colliders.length; i++) {
      const c = this.world.colliders[i];
      if (a.x + radius > c.minX && a.x - radius < c.maxX && a.z + radius > c.minZ && a.z - radius < c.maxZ) {
        if (Math.abs(a.speed) > 3.5) {
          this.sound.playCollision(Math.abs(a.speed) / maxSpeed);
          const dmg = (Math.abs(a.speed) * 0.42) / (1 + (upg.armor - 1) * 0.22);
          a.health = Math.max(5, a.health - dmg);
          a.suspVel += 2.2;
        }
        a.x = prevX;
        a.z = prevZ;
        a.speed *= -0.28;
        break;
      }
    }

    // Distance, fuel & digital fare meter update
    const moved = Math.hypot(a.x - prevX, a.z - prevZ);
    if (moved > 0.01) {
      a.fuel = Math.max(0, a.fuel - moved * fuelEfficiency);
      this.save.totalDistanceKm += moved / 1000;

      // Subtle road bump response
      if (Math.abs(a.speed) > 8 && Math.random() < 0.025) {
        a.suspVel += (Math.random() - 0.5) * 0.9;
      }
    }

    if (this.meter.active && this.activeMission) {
      this.meter.distMeters += moved;
      if (Math.abs(a.speed) < 0.8 && this.meter.waitSec * FARE_RULES.waitingRatePerSec < FARE_RULES.waitingMaxCharge) {
        this.meter.waitSec += dt;
      }
      const tod = this.save.settings.timeOfDay;
      const isNight = tod >= 23 || tod < 5;
      const isRain = this.save.settings.weather === 'monsoon';
      const extraDist = Math.max(0, this.meter.distMeters - FARE_RULES.baseDistMeters);
      let fare = FARE_RULES.baseFare + extraDist * FARE_RULES.ratePerMeter + this.meter.waitSec * FARE_RULES.waitingRatePerSec;
      fare *= FARE_RULES.missionTypeMult[this.activeMission.rideType] || 1.0;
      if (isNight) fare *= FARE_RULES.nightSurchargeMult;
      if (isRain) fare *= FARE_RULES.rainBonusMult;
      this.meter.fare = fare;
    }

    // Track visited neighborhoods
    const loc = this.world.getNearestLocation(a.x, a.z);
    if (loc && !this.save.visitedAreas.includes(loc.id)) {
      this.save.visitedAreas.push(loc.id);
    }

    // Spring suspension physics
    const targetPitch = (gas ? -0.042 : brake ? 0.056 : 0);
    const targetRoll = -(a.steerAngle / 0.46) * Math.min(0.11, Math.abs(a.speed) * 0.005);
    a.pitch = THREE.MathUtils.lerp(a.pitch, targetPitch, Math.min(1, dt * 8));
    a.roll = THREE.MathUtils.lerp(a.roll, targetRoll, Math.min(1, dt * 8));
    const stiffness = 60 + upg.suspension * 12;
    const damping = 9 + upg.suspension * 1.4;
    a.suspVel += (-stiffness * a.suspY - damping * a.suspVel) * dt;
    a.suspY += a.suspVel * dt;

    // Apply transforms
    a.wheelSpin -= a.speed * dt * 1.85;
    this.playerAuto.root.position.set(a.x, 0, a.z);
    this.playerAuto.root.rotation.y = a.yaw;
    this.playerAuto.body.position.y = a.suspY;
    this.playerAuto.body.rotation.set(a.pitch, 0, a.roll);
    this.playerAuto.frontSteerPivot.rotation.y = a.steerAngle;
    this.playerAuto.handlebar.rotation.y = a.steerAngle;
    this.playerAuto.frontWheel.rotation.x = a.wheelSpin;
    this.playerAuto.rearWheels.forEach((w) => { w.rotation.x = a.wheelSpin; });

    // Lights & blinkers (brake + reverse + indicators)
    this.playerAuto.brakeLensMat.color.setHex(a.braking ? 0xff2b20 : 0x991b1b);
    this.playerAuto.brakeHaloMat.opacity = a.braking ? 0.95 : 0.42;
    if (this.playerAuto.revLensMat) {
      const reversing = a.speed < -0.25 || this.touch.reverse;
      this.playerAuto.revLensMat.color.setHex(reversing ? 0xffffff : 0x3b424d);
    }
    if (this.indicator !== 0) {
      this.indTimer += dt;
      if (this.indTimer >= 0.42) {
        this.indTimer = 0;
        this.indBlink = !this.indBlink;
        this.sound.playIndicatorClick(this.indBlink);
      }
    } else {
      this.indBlink = false;
    }
    const lOn = this.indicator === -1 && this.indBlink;
    const rOn = this.indicator === 1 && this.indBlink;
    this.playerAuto.indLMat.color.setHex(lOn ? 0xffb703 : 0x5c340e);
    this.playerAuto.indRMat.color.setHex(rOn ? 0xffb703 : 0x5c340e);
    this.playerAuto.indLHaloMat.opacity = lOn ? 0.9 : 0;
    this.playerAuto.indRHaloMat.opacity = rOn ? 0.9 : 0;

    this.sun.position.set(a.x - 75, 115, a.z + 55);
    this.sun.target.position.set(a.x, 0, a.z);

    this.sound.updateContinuous({
      speedRatio: Math.min(1, Math.abs(a.speed) / maxSpeed),
      braking: a.braking && Math.abs(a.speed) > 2,
      active: true,
      rainIntensity: this.save.settings.weather === 'monsoon' ? 1 : 0,
    });
  }

  updateTrafficAndPeds(dt) {
    const px = this.autoState.x;
    const pz = this.autoState.z;
    this.world.updateSignals(this.elapsed);

    for (let i = 0; i < this.trafficPool.length; i++) {
      const v = this.trafficPool[i];
      if (!v.mesh.visible) continue;

      const dPlayer = Math.hypot(v.x - px, v.z - pz);
      let blocked = false;

      // Detailed signal + spacing AI for nearby vehicles (< 220m); simplified glide beyond
      if (dPlayer < 220) {
        const nearInt = this.world.getNearestIntersection(v.x, v.z);
        const sig = this.world.getSignalAt(nearInt.x, nearInt.z, v.axis);
        if (sig === 'red') {
          const dNext = v.axis === 'ns' ? (v.z - nearInt.z) : (v.x - nearInt.x);
          if (Math.sign(-dNext) === v.dir && Math.abs(dNext) > 13 && Math.abs(dNext) < 26) {
            blocked = true;
          }
        }

        // Safe distance behind player
        if (dPlayer < 10.5) {
          const fwdDot = v.axis === 'ns' ? (pz - v.z) * v.dir : (px - v.x) * v.dir;
          if (fwdDot > 0) blocked = true;
        }

        // Safe following distance behind other traffic vehicles in same lane!
        if (!blocked) {
          for (let j = 0; j < this.trafficPool.length; j++) {
            if (i === j) continue;
            const o = this.trafficPool[j];
            if (!o.mesh.visible || o.axis !== v.axis || o.dir !== v.dir || o.roadCoord !== v.roadCoord) continue;
            const ahead = v.axis === 'ns' ? (o.z - v.z) * v.dir : (o.x - v.x) * v.dir;
            if (ahead > 0 && ahead < (v.length + o.length) * 0.65 + 5) {
              blocked = true;
              break;
            }
          }
        }

        // Collision with player
        if (dPlayer < (v.width * 0.5 + 1.05) && Math.abs(this.autoState.speed) > 1.5 && (this.mode === 'roaming' || this.mode === 'mission')) {
          this.sound.playCollision(0.6);
          this.autoState.health = Math.max(5, this.autoState.health - 4);
          this.autoState.speed *= -0.25;
          this.autoState.suspVel += 1.5;
        }
      }

      const targetSpd = blocked ? 0 : v.maxSpeed;
      v.speed = THREE.MathUtils.lerp(v.speed, targetSpd, Math.min(1, dt * 4.5));

      if (v.axis === 'ns') {
        v.z += v.dir * v.speed * dt;
        if (v.z > 660) v.z = -660;
        if (v.z < -660) v.z = 660;
        v.mesh.rotation.y = v.dir > 0 ? Math.PI : 0;
      } else {
        v.x += v.dir * v.speed * dt;
        if (v.x > 660) v.x = -660;
        if (v.x < -660) v.x = 660;
        v.mesh.rotation.y = v.dir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      }
      v.mesh.position.set(v.x, 0, v.z);

      // Animate traffic wheel spin & brake lights
      const ud = v.mesh.userData;
      if (ud) {
        if (ud.wheels && v.speed > 0.1) {
          v.wheelSpin -= v.speed * dt * (v.type === 'bus' || v.type === 'truck' ? 1.15 : 1.7);
          for (let wi = 0; wi < ud.wheels.length; wi++) ud.wheels[wi].rotation.x = v.wheelSpin;
        }
        if (ud.brakeMat) {
          ud.brakeMat.color.setHex(blocked ? 0xff2b20 : 0x991b1b);
        }
      }
    }

    // Articulated pedestrians strolling along sidewalks
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (!p.mesh.visible) continue;
      p.pos += p.dir * p.speed * dt;
      if (p.pos > 640 || p.pos < -640) p.dir *= -1;
      if (p.axis === 'ns') p.mesh.position.set(p.roadCoord + p.side * 14.5, 0, p.pos);
      else p.mesh.position.set(p.pos, 0, p.roadCoord + p.side * 14.5);
      p.phase += dt * 7;
      const ud = p.mesh.userData;
      if (ud && ud.legL && ud.legR) {
        ud.legL.rotation.x = Math.sin(p.phase) * 0.35;
        ud.legR.rotation.x = -Math.sin(p.phase) * 0.35;
      }
    }
  }

  checkNearbyInteractions() {
    const a = this.autoState;
    const btn = document.getElementById('btn-context-action');
    this.nearbyService = null;

    if (this.activeMission) {
      const m = this.activeMission;
      const target = m.phase === 'pickup' ? m.from : m.to;
      if (Math.hypot(a.x - target.x, a.z - target.z) < 15) {
        this.nearbyService = { type: m.phase, data: m };
        btn.textContent = m.phase === 'pickup' ? `${this.tr('pickUp')} ${m.passengerName.toUpperCase()}` : this.tr('dropOff');
        btn.classList.remove('hidden');
        return;
      }
    }
    for (const fs of FUEL_STATIONS) {
      if (Math.hypot(a.x - fs.x, a.z - fs.z) < fs.radius) {
        this.nearbyService = { type: 'fuel', data: fs };
        btn.textContent = this.tr('nearbyFuel');
        btn.classList.remove('hidden');
        return;
      }
    }
    for (const gs of GARAGE_SPOTS) {
      if (Math.hypot(a.x - gs.x, a.z - gs.z) < gs.radius) {
        this.nearbyService = { type: 'garage', data: gs };
        btn.textContent = this.tr('nearbyGarage');
        btn.classList.remove('hidden');
        return;
      }
    }
    for (const st of AUTO_STANDS) {
      if (Math.hypot(a.x - st.x, a.z - st.z) < st.radius) {
        this.nearbyService = { type: 'stand', data: st };
        btn.textContent = this.tr('nearbyStand');
        btn.classList.remove('hidden');
        return;
      }
    }
    btn.classList.add('hidden');
  }

  updateCamera(dt) {
    const a = this.autoState;
    const smooth = (this.save.settings.camSmoothness || 1.0) * 8.0;
    if (this.mode === 'menu') {
      this.garageOrbit += dt * 0.24;
      this.camera.position.lerp(new THREE.Vector3(a.x + Math.sin(this.garageOrbit) * 6.8, 2.6, a.z + Math.cos(this.garageOrbit) * 6.8), Math.min(1, dt * 4));
      this.camera.lookAt(a.x, 1.1, a.z);
      return;
    }
    if (this.mode === 'garage') {
      this.garageOrbit += dt * 0.4;
      this.camera.position.set(a.x + Math.sin(this.garageOrbit) * 4.8, 1.85, a.z + Math.cos(this.garageOrbit) * 4.8);
      this.camera.lookAt(a.x, 0.95, a.z);
      return;
    }
    if (this.camMode === 2) {
      this.camera.position.set(a.x - Math.sin(a.yaw) * 0.44, 1.48 + a.suspY, a.z - Math.cos(a.yaw) * 0.44);
      this.camera.lookAt(a.x - Math.sin(a.yaw) * 16, 1.06 + a.suspY * 0.5, a.z - Math.cos(a.yaw) * 16);
    } else {
      const dist = this.camMode === 1 ? 10.6 : 6.9;
      const height = this.camMode === 1 ? 4.8 : 3.2;
      this.camera.position.lerp(
        new THREE.Vector3(a.x + Math.sin(a.yaw) * dist, height + a.suspY * 0.3, a.z + Math.cos(a.yaw) * dist),
        Math.min(1, dt * smooth)
      );
      this.camera.lookAt(a.x - Math.sin(a.yaw) * 6, 1.25, a.z - Math.cos(a.yaw) * 6);
    }
  }

  updateDynamicResolution(dt) {
    this.fpsAccum += dt;
    this.fpsFrames += 1;
    if (this.fpsAccum < 1.0) return;
    this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
    this.fpsAccum = 0;
    this.fpsFrames = 0;

    const fpsEl = document.getElementById('hud-fps');
    if (fpsEl && this.save.settings.showFps) fpsEl.textContent = `${this.currentFps} FPS`;

    // Real-time WebGL telemetry for profiling LOW vs MEDIUM
    const info = this.renderer.info;
    window.__perfStats = {
      fps: this.currentFps,
      graphics: this.save.settings.graphics,
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      dynamicScale: Number(this.dynamicScale.toFixed(2)),
      heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
    };

    const preset = GRAPHICS_PRESETS[this.save.settings.graphics] || GRAPHICS_PRESETS.MEDIUM;
    if (this.currentFps < preset.targetFps - 6 && this.dynamicScale > preset.minPixelRatio) {
      this.dynamicScale = Math.max(preset.minPixelRatio, this.dynamicScale - 0.1);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio) * this.dynamicScale);
    } else if (this.currentFps > preset.targetFps + 12 && this.dynamicScale < 1.0) {
      this.dynamicScale = Math.min(1.0, this.dynamicScale + 0.05);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio) * this.dynamicScale);
    }
  }

  updateHUD() {
    const spd = this.autoState.speed;
    const kmh = Math.round(Math.abs(spd) * 3.6);
    document.getElementById('hud-speed').textContent = `${kmh}`;
    const gearEl = document.getElementById('hud-gear');
    if (gearEl) {
      let g = 'N';
      if (spd < -0.25 || this.touch.reverse) g = 'R';
      else if (kmh >= 58) g = '4';
      else if (kmh >= 38) g = '3';
      else if (kmh >= 20) g = '2';
      else if (kmh >= 2) g = '1';
      gearEl.textContent = g;
      gearEl.classList.toggle('gear-rev', g === 'R');
    }
    document.getElementById('hud-money').textContent = `₹${this.save.money}`;
    document.getElementById('hud-meter').textContent = this.meter.active ? `₹${Math.round(this.meter.fare)}` : '—';
    document.getElementById('hud-fuel-bar').style.width = `${Math.round(this.autoState.fuel)}%`;
    document.getElementById('hud-hp-bar').style.width = `${Math.round(this.autoState.health)}%`;

    const loc = this.world.getNearestLocation(this.autoState.x, this.autoState.z);
    const localName = this.save.settings.language === 'mr' ? loc.marathi : this.save.settings.language === 'hi' ? loc.hindi : loc.name;
    document.getElementById('hud-location').textContent = `${loc.name} · ${localName === loc.name ? loc.marathi : localName}`;

    let raceSnap = null;
    if (this.mode === 'racing' && this.racing.active) {
      raceSnap = this.racing.getHudSnapshot();
      const nw = raceSnap.nextWaypoint;
      const d = Math.round(Math.hypot(this.autoState.x - nw.x, this.autoState.z - nw.z));
      document.getElementById('hud-mission').textContent = `RACE: ${raceSnap.circuitName}`;
      document.getElementById('hud-dist').textContent = `${d}m`;

      const posEl = document.getElementById('race-pos');
      const lapEl = document.getElementById('race-lap');
      const timerEl = document.getElementById('race-timer');
      const cpEl = document.getElementById('race-cp');
      const cdEl = document.getElementById('race-countdown');
      if (posEl) posEl.textContent = raceSnap.totalRacers > 1 ? `P${raceSnap.position}/${raceSnap.totalRacers}` : 'SOLO';
      if (lapEl) lapEl.textContent = `LAP ${raceSnap.lap}/${raceSnap.lapsTotal}`;
      if (timerEl) {
        timerEl.textContent = raceSnap.raceMode === 'checkpoint'
          ? `⏱ ${this.fmtTime(raceSnap.timeLeft)}`
          : this.fmtTime(raceSnap.elapsed);
      }
      if (cpEl) cpEl.textContent = `CP ${raceSnap.cpPassed}/${raceSnap.totalCheckpoints} · ${d}m`;
      if (cdEl) {
        if (raceSnap.phase === 'countdown') {
          cdEl.classList.remove('hidden');
          cdEl.textContent = raceSnap.countdown > 0.4 ? String(Math.ceil(raceSnap.countdown)) : 'GO!';
        } else {
          cdEl.classList.add('hidden');
        }
      }
    } else if (this.activeMission) {
      const m = this.activeMission;
      const target = m.phase === 'pickup' ? m.from : m.to;
      const d = Math.round(Math.hypot(this.autoState.x - target.x, this.autoState.z - target.z));
      document.getElementById('hud-mission').textContent =
        m.phase === 'pickup' ? `${this.tr('pickUp')}: ${m.from.label}` : `${this.tr('dropOff')}: ${m.to.label}`;
      document.getElementById('hud-dist').textContent = `${d}m`;
    } else if (this.gpsWaypoint) {
      const d = Math.round(Math.hypot(this.autoState.x - this.gpsWaypoint.x, this.autoState.z - this.gpsWaypoint.z));
      document.getElementById('hud-mission').textContent = `GPS: ${this.gpsWaypoint.label}`;
      document.getElementById('hud-dist').textContent = `${d}m`;
    } else {
      document.getElementById('hud-mission').textContent = this.tr('freeRoamHint');
      document.getElementById('hud-dist').textContent = '—';
    }

    // Mini GPS canvas
    const mc = document.getElementById('minimap-canvas');
    if (mc) {
      const ctx = mc.getContext('2d');
      const w = mc.width;
      const h = mc.height;
      ctx.fillStyle = '#0b222b';
      ctx.fillRect(0, 0, w, h);
      const scale = raceSnap ? 0.10 : 0.16;
      const ox = w / 2;
      const oy = h / 2;
      const toMini = (x, z) => [ox + (x - this.autoState.x) * scale, oy + (z - this.autoState.z) * scale];

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = raceSnap ? 2.5 : 4;
      GRID_COORDS.forEach((c) => {
        let [x1, y1] = toMini(c, -660); let [x2, y2] = toMini(c, 660);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        [x1, y1] = toMini(-660, c); [x2, y2] = toMini(660, c);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });

      if (raceSnap) {
        // Draw racing loop & AI opponents
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        raceSnap.waypoints.forEach((wp, idx) => {
          const [mx, my] = toMini(wp.x, wp.z);
          if (idx === 0) ctx.moveTo(mx, my);
          else ctx.lineTo(mx, my);
        });
        ctx.closePath();
        ctx.stroke();

        const [nx, ny] = toMini(raceSnap.nextWaypoint.x, raceSnap.nextWaypoint.z);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(nx, ny, 4.5, 0, Math.PI * 2); ctx.fill();

        raceSnap.aiPositions.forEach((ai) => {
          const [ax, ay] = toMini(ai.x, ai.z);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(ax, ay, 3.2, 0, Math.PI * 2); ctx.fill();
        });
      } else {
        if (this.currentRoutePts.length > 1) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          this.currentRoutePts.forEach((pt, idx) => {
            const [mx, my] = toMini(pt.x, pt.z);
            if (idx === 0) ctx.moveTo(mx, my);
            else ctx.lineTo(mx, my);
          });
          ctx.stroke();
        }
        if (this.gpsWaypoint) {
          const [gx, gy] = toMini(this.gpsWaypoint.x, this.gpsWaypoint.z);
          ctx.fillStyle = '#22c55e';
          ctx.beginPath(); ctx.arc(gx, gy, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(-this.autoState.yaw);
      ctx.fillStyle = '#ffcb05';
      ctx.beginPath();
      ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (this.destBeacon.group.visible) {
      const s = 1 + Math.sin(this.elapsed * 5) * 0.14;
      this.destBeacon.ring.scale.set(s, s, 1);
    }
  }

  animate() {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    this.updateDynamicResolution(dt);
    this.updateDayNightWeather(dt);

    if (this.mode === 'racing') {
      const upg = this.save.upgrades;
      const maxSpeed = 20 + upg.engine * 2.5;
      const rState = this.racing.update(dt, this.autoState, maxSpeed);
      if (rState.freezePlayer) {
        this.autoState.speed = 0;
        this.playerAuto.root.position.set(this.autoState.x, 0, this.autoState.z);
        this.playerAuto.root.rotation.y = this.autoState.yaw;
        this.sun.position.set(this.autoState.x - 75, 115, this.autoState.z + 55);
        this.sun.target.position.set(this.autoState.x, 0, this.autoState.z);
        this.sound.updateContinuous({ speedRatio: 0.08, braking: false, active: true, rainIntensity: this.save.settings.weather === 'monsoon' ? 1 : 0 });
      } else {
        this.updatePlayerPhysics(dt);
      }
      const preset = GRAPHICS_PRESETS[this.save.settings.graphics] || GRAPHICS_PRESETS.MEDIUM;
      this.world.updateStreaming(this.autoState.x, this.autoState.z, preset.viewDistance, preset.midLodDistance);
      if (rState.finishedNow && this.racing.result) {
        this.showRaceResults(this.racing.result);
      }
    } else if (this.mode === 'roaming' || this.mode === 'mission') {
      this.updatePlayerPhysics(dt);
      this.updateTrafficAndPeds(dt);
      this.checkNearbyInteractions();

      const preset = GRAPHICS_PRESETS[this.save.settings.graphics] || GRAPHICS_PRESETS.MEDIUM;
      this.world.updateStreaming(this.autoState.x, this.autoState.z, preset.viewDistance, preset.midLodDistance);

      this.routeTimer += dt;
      if (this.gpsWaypoint && this.routeTimer > 0.6) {
        this.routeTimer = 0;
        this.currentRoutePts = this.world.computeRoute(
          this.autoState.x, this.autoState.z,
          this.gpsWaypoint.x, this.gpsWaypoint.z
        );
      }

      this.saveTimer += dt;
      if (this.saveTimer > 4) {
        this.saveTimer = 0;
        this.save.vehicleState = {
          fuel: this.autoState.fuel,
          health: this.autoState.health,
          x: this.autoState.x,
          z: this.autoState.z,
          yaw: this.autoState.yaw,
        };
        persistSave(this.save);
      }
    } else if (this.mode === 'paused') {
      this.sound.updateContinuous({ active: false });
    } else {
      this.updateTrafficAndPeds(dt);
    }

    this.updateCamera(dt);
    if (this.mode === 'roaming' || this.mode === 'mission' || this.mode === 'racing') this.updateHUD();
    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__mumbaiGame = new MumbaiAutoGame();
});
