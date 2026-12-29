// Mumbai Auto Driver 3D — Core Open-World Game Engine
import * as THREE from '../vendor/three.module.js';
import {
  GRID_COORDS,
  LANE_OFFSET,
  WORLD_BOUND,
  LOCATIONS,
  PICKUP_SPOTS,
  FUEL_STATIONS,
  GARAGE_SPOTS,
  UPGRADE_CATALOG,
  CUSTOMIZATION,
  PASSENGER_NAMES,
  PASSENGER_SHIRTS,
  GRAPHICS_PRESETS,
} from './data.js';
import { loadSave, persistSave, resetSaveData } from './save.js';
import { SoundEngine } from './audio.js';
import {
  createPlayerAuto,
  createBestBusMesh,
  createTaxiMesh,
  createCarMesh,
  createTruckMesh,
  createTrafficAutoMesh,
  createTwoWheelerMesh,
  createPedestrianMesh,
} from './models.js';
import { MumbaiWorld } from './world.js';

export class MumbaiAutoGame {
  constructor() {
    this.save = loadSave();
    this.sound = new SoundEngine();
    this.sound.setVolumes({
      musicVol: this.save.settings.musicVol,
      sfxVol: this.save.settings.sfxVol,
      ambientVol: this.save.settings.ambientVol,
    });

    this.mode = 'menu'; // menu | roaming | mission | garage | paused
    this.camMode = 0; // 0 = chase, 1 = wide, 2 = interior
    this.garageOrbit = 0.6;
    this.elapsed = 0;
    this.saveTimer = 0;

    // Input state
    this.keys = {};
    this.touch = { left: false, right: false, gas: false, brake: false, reverse: false, handbrake: false };
    this.indicator = 0; // -1 left, 0 off, 1 right
    this.indBlink = false;
    this.indTimer = 0;
    this.headlightsForced = null; // null = auto, true/false = manual
    this.wiperPhase = 0;

    // Vehicle Physics State
    this.autoState = {
      x: this.save.vehicleState.x || 0,
      z: this.save.vehicleState.z || 36,
      yaw: this.save.vehicleState.yaw || 0,
      speed: 0, // + forward (-Z when yaw=0), - reverse
      steerAngle: 0,
      suspY: 0,
      suspVel: 0,
      pitch: 0,
      roll: 0,
      wheelSpin: 0,
      fuel: Math.max(20, this.save.vehicleState.fuel ?? 100),
      health: Math.max(20, this.save.vehicleState.health ?? 100),
      braking: false,
    };

    // Mission & GPS State
    this.activeMission = null; // { id, passengerName, shirtColor, from, to, reward, dist, startTime, phase: 'pickup'|'dropoff', difficulty }
    this.availableMissions = [];
    this.gpsWaypoint = null; // { x, z, label }
    this.currentRoutePts = [];
    this.nearbyService = null; // { type: 'fuel'|'garage'|'pickup'|'dropoff', data }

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
    this.generateMissionBoard();
    this.applyGraphics(this.save.settings.graphics);
    this.bindUI();
    this.bindInputs();
    this.updateGaragePreviewUI();
    this.renderMissionsUI();
    this.updateHUD();

    this.clock = new THREE.Clock();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  initRenderer() {
    this.canvas = document.getElementById('game-canvas');
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xd8e6f0, 0.0024);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 760);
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
    this.hemi = new THREE.HemisphereLight(0xeef6ff, 0x57534e, 0.9);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff1cc, 1.45);
    this.sun.position.set(-80, 120, 60);
    this.sun.castShadow = true;
    const b = 58;
    this.sun.shadow.camera.left = -b;
    this.sun.shadow.camera.right = b;
    this.sun.shadow.camera.top = b;
    this.sun.shadow.camera.bottom = -b;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 280;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.rim = new THREE.DirectionalLight(0x93c5fd, 0.45);
    this.rim.position.set(60, 45, -80);
    this.scene.add(this.rim);

    // Dynamic sky gradient canvas updated smoothly for Day/Night/Weather
    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 4;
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
    const hl = CUSTOMIZATION.headlights.find((h) => h.id === this.save.selectedAuto.headlight) || CUSTOMIZATION.headlights[0];
    return {
      lower: body.lower,
      upper: body.upper,
      canopy: canopy.color,
      piping: canopy.piping,
      headlight: hl.color,
    };
  }

  initMissionMarkers() {
    // Waiting waving passenger figure
    this.waitingPaxMesh = createPedestrianMesh(0xe11d48);
    this.waitingPaxMesh.visible = false;
    this.scene.add(this.waitingPaxMesh);

    // Pulsing golden/green vertical mission beacon ring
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
    this.rainCount = 1050;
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
    const types = ['bus', 'taxi', 'car', 'car', 'truck', 'auto', 'bike', 'scooter'];
    const routes = ['103', '28', '84', 'A-11', '332', '210'];
    const carColors = [0xe2e8f0, 0x3b82f6, 0xef4444, 0x10b981, 0x64748b, 0x1e293b];

    for (let i = 0; i < 38; i++) {
      const t = types[i % types.length];
      let mesh;
      if (t === 'bus') mesh = createBestBusMesh(routes[i % routes.length]);
      else if (t === 'taxi') mesh = createTaxiMesh();
      else if (t === 'truck') mesh = createTruckMesh();
      else if (t === 'auto') mesh = createTrafficAutoMesh();
      else if (t === 'bike') mesh = createTwoWheelerMesh(false);
      else if (t === 'scooter') mesh = createTwoWheelerMesh(true);
      else mesh = createCarMesh(carColors[i % carColors.length]);

      const axis = i % 2 === 0 ? 'ns' : 'ew';
      const dir = Math.random() < 0.5 ? 1 : -1;
      const roadCoord = GRID_COORDS[i % GRID_COORDS.length];
      // Indian left-hand lane offset
      const laneOffset = dir * LANE_OFFSET;
      const posAlong = (Math.random() - 0.5) * 800;

      const x = axis === 'ns' ? roadCoord - laneOffset : posAlong;
      const z = axis === 'ew' ? roadCoord + laneOffset : posAlong;
      mesh.position.set(x, 0, z);
      this.scene.add(mesh);

      const baseSpeed = t === 'bus' || t === 'truck' ? 8.5 : t === 'bike' || t === 'scooter' ? 14 : 11.5;
      this.trafficPool.push({
        type: t,
        mesh,
        axis,
        dir, // +1 or -1 along axis
        roadCoord,
        x,
        z,
        speed: baseSpeed,
        maxSpeed: baseSpeed,
        length: t === 'bus' || t === 'truck' ? 8.2 : t === 'bike' || t === 'scooter' ? 1.8 : 4.2,
        width: t === 'bus' || t === 'truck' ? 2.5 : t === 'bike' || t === 'scooter' ? 0.9 : 1.9,
      });
    }
  }

  initPedestrians() {
    for (let i = 0; i < 24; i++) {
      const mesh = createPedestrianMesh(PASSENGER_SHIRTS[i % PASSENGER_SHIRTS.length]);
      const axis = i % 2 === 0 ? 'ns' : 'ew';
      const roadCoord = GRID_COORDS[i % GRID_COORDS.length];
      const side = i % 4 < 2 ? 1 : -1;
      const pos = (Math.random() - 0.5) * 760;
      const x = axis === 'ns' ? roadCoord + side * 14.2 : pos;
      const z = axis === 'ew' ? roadCoord + side * 14.2 : pos;
      mesh.position.set(x, 0, z);
      this.scene.add(mesh);
      this.pedestrians.push({ mesh, axis, roadCoord, side, pos, dir: i % 2 === 0 ? 1 : -1, speed: 1.5 + Math.random() * 0.9 });
    }
  }

  applyGraphics(level) {
    const preset = GRAPHICS_PRESETS[level] || GRAPHICS_PRESETS.MEDIUM;
    this.save.settings.graphics = preset.id;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio));
    this.renderer.shadowMap.enabled = preset.shadows;
    this.sun.castShadow = preset.shadows;
    if (preset.shadows && this.sun.shadow.mapSize.x !== preset.shadowSize) {
      this.sun.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
    }
    this.camera.far = preset.viewDistance + 180;
    this.camera.updateProjectionMatrix();

    // Trim visible traffic & pedestrian counts for entry-level Android
    this.trafficPool.forEach((v, idx) => { v.mesh.visible = idx < preset.trafficCount; });
    this.pedestrians.forEach((p, idx) => { p.mesh.visible = idx < preset.pedCount; });
    this.rainGeo.setDrawRange(0, preset.rainCount);
    this.updateEnvFromSky();
    persistSave(this.save);
  }

  // === PASSENGER MISSION SYSTEM ===
  generateMissionBoard() {
    this.availableMissions = [];
    for (let i = 0; i < 6; i++) {
      const from = PICKUP_SPOTS[Math.floor(Math.random() * PICKUP_SPOTS.length)];
      let to = PICKUP_SPOTS[Math.floor(Math.random() * PICKUP_SPOTS.length)];
      while (to.locationId === from.locationId) {
        to = PICKUP_SPOTS[Math.floor(Math.random() * PICKUP_SPOTS.length)];
      }
      const dist = Math.round(Math.hypot(to.x - from.x, to.z - from.z));
      const difficulty = dist < 420 ? 'EASY' : dist < 760 ? 'MEDIUM' : 'HARD';
      const reward = Math.round(45 + dist * 0.34);
      this.availableMissions.push({
        id: `m_${Date.now()}_${i}`,
        passengerName: PASSENGER_NAMES[Math.floor(Math.random() * PASSENGER_NAMES.length)],
        shirtColor: PASSENGER_SHIRTS[Math.floor(Math.random() * PASSENGER_SHIRTS.length)],
        from,
        to,
        dist,
        difficulty,
        reward,
      });
    }
  }

  startMission(mission) {
    this.activeMission = { ...mission, phase: 'pickup', startTime: this.elapsed };
    this.gpsWaypoint = { x: mission.from.x, z: mission.from.z, label: mission.from.label };
    this.currentRoutePts = this.world.computeRoute(this.autoState.x, this.autoState.z, mission.from.x, mission.from.z);
    this.waitingPaxMesh.children[1].material.color.setHex(mission.shirtColor);
    this.waitingPaxMesh.position.set(mission.from.x, 0, mission.from.z);
    this.waitingPaxMesh.visible = true;
    this.destBeacon.group.position.set(mission.from.x, 0, mission.from.z);
    this.destBeacon.ring.material.color.setHex(0xfacc15);
    this.destBeacon.beam.material.color.setHex(0xfacc15);
    this.destBeacon.group.visible = true;
    this.playerAuto.passengerGroup.visible = false;
    this.playerAuto.flagPivot.rotation.x = 0;
    this.setMode('mission');
    this.showToast(`Pick up ${mission.passengerName} at ${mission.from.label}`);
  }

  completePickup() {
    const m = this.activeMission;
    if (!m) return;
    m.phase = 'dropoff';
    m.pickupTime = this.elapsed;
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
    this.showToast(`Meter Down! Drop at ${m.to.label}`);
  }

  completeDropoff() {
    const m = this.activeMission;
    if (!m) return;
    const tripSec = Math.round(this.elapsed - (m.pickupTime || m.startTime));
    this.save.money += m.reward;
    this.save.totalEarnings += m.reward;
    this.save.totalTrips += 1;
    this.save.xp += Math.round(m.reward * 0.5);
    this.save.missionHistory.unshift({
      passenger: m.passengerName,
      from: m.from.label,
      to: m.to.label,
      reward: m.reward,
      dist: m.dist,
      timeSec: tripSec,
      date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    this.save.missionHistory = this.save.missionHistory.slice(0, 30);
    persistSave(this.save);

    this.playerAuto.passengerGroup.visible = false;
    this.playerAuto.flagPivot.rotation.x = 0;
    this.destBeacon.group.visible = false;
    this.gpsWaypoint = null;
    this.currentRoutePts = [];
    this.activeMission = null;

    this.sound.playDropoff();
    this.showToast(`Trip Complete! Earned ₹${m.reward}`);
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

  // === MODE & UI SWITCHING ===
  setMode(newMode) {
    this.mode = newMode;
    document.querySelectorAll('.overlay-panel').forEach((el) => el.classList.add('hidden'));
    const hud = document.getElementById('hud');
    const controls = document.getElementById('touch-controls');

    if (newMode === 'menu') {
      document.getElementById('main-menu').classList.remove('hidden');
      hud.classList.add('hidden');
      controls.classList.add('hidden');
      this.sound.stopMusic();
    } else if (newMode === 'paused') {
      document.getElementById('pause-menu').classList.remove('hidden');
      hud.classList.remove('hidden');
      controls.classList.add('hidden');
    } else if (newMode === 'garage') {
      document.getElementById('garage-menu').classList.remove('hidden');
      hud.classList.add('hidden');
      controls.classList.add('hidden');
      this.updateGaragePreviewUI();
    } else {
      // roaming | mission
      hud.classList.remove('hidden');
      controls.classList.remove('hidden');
      this.sound.init();
      this.sound.startMusic();
    }
  }

  // === GARAGE & UPGRADES ===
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
          this.showToast('Not enough ₹');
          return;
        }
        this.save.money -= cost;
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
            return `<button class="cust-btn ${active ? 'active' : ''}" data-ctype="${selectedKey}" data-cid="${item.id}" data-owned="${owned ? 1 : 0}" data-cost="${item.cost}">
              ${item.name} ${owned ? (active ? '✓' : '') : `· ₹${item.cost}`}
            </button>`;
          }).join('')}
        </div>
      </div>`;

    custWrap.innerHTML =
      makeSwatches(CUSTOMIZATION.bodyColors, 'ownedBodies', 'body', 'Paint Theme') +
      makeSwatches(CUSTOMIZATION.canopyColors, 'ownedCanopies', 'canopy', 'Canopy Hood') +
      makeSwatches(CUSTOMIZATION.headlights, 'ownedHeadlights', 'headlight', 'Headlight Tint') +
      makeSwatches(CUSTOMIZATION.horns, 'ownedHorns', 'horn', 'Horn Style');

    custWrap.querySelectorAll('.cust-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.ctype;
        const id = btn.dataset.cid;
        const cost = Number(btn.dataset.cost);
        const ownedKey =
          key === 'body' ? 'ownedBodies' :
          key === 'canopy' ? 'ownedCanopies' :
          key === 'headlight' ? 'ownedHeadlights' : 'ownedHorns';

        if (!this.save[ownedKey].includes(id)) {
          if (this.save.money < cost) {
            this.showToast(`Need ₹${cost}`);
            return;
          }
          this.save.money -= cost;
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
    const avail = document.getElementById('missions-available');
    avail.innerHTML = this.availableMissions.map((m, idx) => `
      <div class="mission-card">
        <div>
          <div class="m-title">${m.passengerName} · <span class="diff-tag diff-${m.difficulty.toLowerCase()}">${m.difficulty}</span></div>
          <div class="m-sub">${m.from.label} → ${m.to.label} (${m.dist}m)</div>
        </div>
        <button class="btn-small gold" data-midx="${idx}">ACCEPT · ₹${m.reward}</button>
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
          <span>${h.passenger}: ${h.from} → ${h.to}</span>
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
    const toMap = (x, z) => [((x + 500) / 1000) * w, ((z + 500) / 1000) * h];

    ctx.fillStyle = '#0f2933';
    ctx.fillRect(0, 0, w, h);

    // Arabian Sea west & south
    ctx.fillStyle = '#0e4f63';
    ctx.fillRect(0, 0, toMap(-440, 0)[0], h);
    ctx.fillRect(0, toMap(0, 440)[1], w, h);

    // Draw road grid
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 10;
    GRID_COORDS.forEach((c) => {
      const [x1, y1] = toMap(c, -450);
      const [x2, y2] = toMap(c, 450);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

      const [hx1, hy1] = toMap(-450, c);
      const [hx2, hy2] = toMap(450, c);
      ctx.beginPath(); ctx.moveTo(hx1, hy1); ctx.lineTo(hx2, hy2); ctx.stroke();
    });

    // Active GPS route polyline
    if (this.currentRoutePts.length > 1) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      this.currentRoutePts.forEach((pt, idx) => {
        const [mx, my] = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.stroke();
    }

    // Fuel stations
    FUEL_STATIONS.forEach((f) => {
      const [fx, fy] = toMap(f.x, f.z);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(fx, fy, 5, 0, Math.PI * 2); ctx.fill();
    });

    // 9 Mumbai locations
    LOCATIONS.forEach((loc) => {
      const [lx, ly] = toMap(loc.x, loc.z);
      ctx.fillStyle = loc.color;
      ctx.beginPath(); ctx.arc(lx, ly, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff8e7';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff8e7';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(loc.name, lx, ly - 12);
    });

    // Player auto dot
    const [px, py] = toMap(this.autoState.x, this.autoState.z);
    ctx.fillStyle = '#ffcb05';
    ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#08262e';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  bindUI() {
    document.getElementById('btn-play').addEventListener('click', () => {
      this.sound.init();
      if (!this.activeMission) this.startMission(this.availableMissions[0]);
      else this.setMode('mission');
    });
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
      const cost = Math.max(0, Math.round((100 - this.autoState.health) * 1.4));
      if (cost === 0) { this.showToast('Auto is already in mint condition!'); return; }
      if (this.save.money < cost) { this.showToast(`Need ₹${cost} to repair`); return; }
      this.save.money -= cost;
      this.autoState.health = 100;
      this.sound.playServiceChime();
      this.updateGaragePreviewUI();
      this.showToast(`Repaired for ₹${cost}!`);
    });
    document.getElementById('btn-refuel-garage').addEventListener('click', () => {
      const cost = Math.max(0, Math.round((100 - this.autoState.fuel) * 1.2));
      if (cost === 0) { this.showToast('Tank is already full!'); return; }
      if (this.save.money < cost) { this.showToast(`Need ₹${cost} to refuel`); return; }
      this.save.money -= cost;
      this.autoState.fuel = 100;
      this.sound.playServiceChime();
      this.updateGaragePreviewUI();
      this.showToast(`Refueled for ₹${cost}!`);
    });

    // City Map
    const openMap = () => {
      this.renderFullMap();
      document.getElementById('city-map-menu').classList.remove('hidden');
    };
    document.getElementById('btn-open-map').addEventListener('click', openMap);
    document.getElementById('btn-hud-map').addEventListener('click', openMap);
    document.getElementById('btn-close-map').addEventListener('click', () => {
      document.getElementById('city-map-menu').classList.add('hidden');
    });
    // Quick teleport / GPS waypoint buttons inside City Map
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
    document.querySelectorAll('[data-gfx]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.gfx === this.save.settings.graphics);
      btn.addEventListener('click', () => {
        this.applyGraphics(btn.dataset.gfx);
        document.querySelectorAll('[data-gfx]').forEach((b) => b.classList.toggle('active', b === btn));
        this.showToast(`Graphics: ${btn.dataset.gfx}`);
      });
    });
    document.querySelectorAll('[data-weather]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.weather === this.save.settings.weather);
      btn.addEventListener('click', () => {
        this.save.settings.weather = btn.dataset.weather;
        document.querySelectorAll('[data-weather]').forEach((b) => b.classList.toggle('active', b === btn));
        persistSave(this.save);
      });
    });
    const wireSlider = (id, key) => {
      const el = document.getElementById(id);
      el.value = String(Math.round(this.save.settings[key] * 100));
      el.addEventListener('input', () => {
        this.save.settings[key] = Number(el.value) / 100;
        this.sound.setVolumes(this.save.settings);
        persistSave(this.save);
      });
    };
    wireSlider('vol-music', 'musicVol');
    wireSlider('vol-sfx', 'sfxVol');
    wireSlider('vol-ambient', 'ambientVol');

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      this.save = resetSaveData();
      this.autoState.x = 0; this.autoState.z = 36; this.autoState.yaw = 0;
      this.autoState.fuel = 100; this.autoState.health = 100;
      this.playerAuto.applyColors(this.getActiveCustomColors());
      this.showToast('Save data reset');
    });

    // Pause / Resume / Menu
    document.getElementById('btn-pause').addEventListener('click', () => this.setMode('paused'));
    document.getElementById('btn-resume').addEventListener('click', () => this.setMode(this.activeMission ? 'mission' : 'roaming'));
    document.getElementById('btn-pause-menu').addEventListener('click', () => this.setMode('menu'));

    // HUD Quick Actions
    document.getElementById('btn-cam').addEventListener('click', () => {
      this.camMode = (this.camMode + 1) % 3;
      this.showToast(this.camMode === 2 ? 'Interior Cockpit View' : this.camMode === 1 ? 'Wide Chase Cam' : 'Exterior Cam');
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
      const fCost = Math.max(0, Math.round((100 - this.autoState.fuel) * 1.1));
      const rCost = Math.max(0, Math.round((100 - this.autoState.health) * 1.2));
      const total = fCost + rCost;
      if (total === 0) { this.showToast('Full tank & mint auto!'); return; }
      if (this.save.money < total) { this.showToast(`Need ₹${total}`); return; }
      this.save.money -= total;
      this.autoState.fuel = 100;
      this.autoState.health = 100;
      persistSave(this.save);
      this.sound.playServiceChime();
      this.showToast(`Refueled & Repaired (-₹${total})`);
    } else if (this.nearbyService.type === 'garage') {
      this.setMode('garage');
    }
  }

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'KeyH') this.sound.playHorn(this.save.selectedAuto.horn);
      if (e.code === 'KeyC') {
        this.camMode = (this.camMode + 1) % 3;
      }
      if (e.code === 'KeyE') this.handleContextAction();
      if (e.code === 'KeyQ') this.indicator = this.indicator === -1 ? 0 : -1;
      if (e.code === 'KeyZ') this.indicator = this.indicator === 1 ? 0 : 1;
      if (e.code === 'KeyL') this.headlightsForced = this.headlightsForced === true ? false : true;
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.mode === 'roaming' || this.mode === 'mission') this.setMode('paused');
        else if (this.mode === 'paused') this.setMode(this.activeMission ? 'mission' : 'roaming');
      }
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

    const bindTouch = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      const on = (e) => { e.preventDefault(); this.sound.init(); this.touch[key] = true; el.classList.add('pressed'); };
      const off = (e) => { e.preventDefault(); this.touch[key] = false; el.classList.remove('pressed'); };
      el.addEventListener('touchstart', on, { passive: false });
      el.addEventListener('touchend', off, { passive: false });
      el.addEventListener('touchcancel', off, { passive: false });
      el.addEventListener('mousedown', on);
      el.addEventListener('mouseup', off);
      el.addEventListener('mouseleave', off);
    };
    bindTouch('tc-left', 'left');
    bindTouch('tc-right', 'right');
    bindTouch('tc-gas', 'gas');
    bindTouch('tc-brake', 'brake');
    bindTouch('tc-rev', 'reverse');
    bindTouch('tc-handbrake', 'handbrake');

    const hornEl = document.getElementById('tc-horn');
    hornEl.addEventListener('touchstart', (e) => { e.preventDefault(); this.sound.init(); this.sound.playHorn(this.save.selectedAuto.horn); }, { passive: false });
    hornEl.addEventListener('mousedown', () => { this.sound.init(); this.sound.playHorn(this.save.selectedAuto.horn); });
  }

  // === SIMULATION UPDATE ===
  updateDayNightWeather(dt) {
    if (this.save.settings.dayCycle && (this.mode === 'roaming' || this.mode === 'mission')) {
      this.save.settings.timeOfDay = (this.save.settings.timeOfDay + dt * 0.06) % 24;
    }
    const t = this.save.settings.timeOfDay;
    // Compute daylight 0 (night) -> 1 (midday)
    const dayFactor = THREE.MathUtils.clamp(Math.sin(((t - 6) / 12) * Math.PI) * 1.15, 0, 1);
    const nightFactor = 1 - dayFactor;
    const isCloudy = this.save.settings.weather === 'cloudy';
    const isMonsoon = this.save.settings.weather === 'monsoon';

    // Update sky gradient periodically
    const skyKey = `${Math.round(dayFactor * 10)}_${this.save.settings.weather}`;
    if (skyKey !== this.lastSkyKey) {
      this.lastSkyKey = skyKey;
      const g = this.skyCtx.createLinearGradient(0, 0, 0, 128);
      if (isMonsoon) {
        g.addColorStop(0, dayFactor > 0.3 ? '#1e2c3b' : '#090d14');
        g.addColorStop(1, dayFactor > 0.3 ? '#516579' : '#252a36');
      } else if (isCloudy) {
        g.addColorStop(0, dayFactor > 0.3 ? '#46617d' : '#0f172a');
        g.addColorStop(1, dayFactor > 0.3 ? '#b5c4d2' : '#2b3342');
      } else if (dayFactor < 0.25) {
        g.addColorStop(0, '#0a0e1a');
        g.addColorStop(0.65, '#1d243b');
        g.addColorStop(1, '#3d2c2e');
      } else if (dayFactor < 0.55) {
        g.addColorStop(0, '#275987');
        g.addColorStop(0.6, '#d98a6c');
        g.addColorStop(1, '#f7d49a');
      } else {
        g.addColorStop(0, '#1fa2bc');
        g.addColorStop(0.6, '#8ad2e0');
        g.addColorStop(1, '#f5e8c8');
      }
      this.skyCtx.fillStyle = g;
      this.skyCtx.fillRect(0, 0, 4, 128);
      this.skyTex.needsUpdate = true;
      this.updateEnvFromSky(dayFactor > 0.3 ? 0x62666b : 0x2a272a);
    }

    // Lighting intensities
    const weatherDim = isMonsoon ? 0.52 : isCloudy ? 0.72 : 1.0;
    this.sun.intensity = (0.35 + dayFactor * 1.35) * weatherDim;
    this.hemi.intensity = (0.38 + dayFactor * 0.7) * weatherDim;
    this.scene.fog.color.setHex(
      isMonsoon ? (dayFactor > 0.3 ? 0x45586b : 0x222630) :
      dayFactor < 0.25 ? 0x1a1c28 :
      dayFactor < 0.55 ? 0xdfb895 : 0xc8e4ec
    );
    this.scene.fog.density = isMonsoon ? 0.0052 : isCloudy ? 0.0032 : 0.0019;

    this.world.setWetness(isMonsoon ? 1 : 0);
    this.world.setNightFactor(isMonsoon ? Math.max(0.5, nightFactor) : nightFactor);

    // Rain streaks
    this.rainPoints.visible = isMonsoon;
    if (isMonsoon) {
      this.rainPoints.position.set(this.autoState.x, 0, this.autoState.z);
      const pos = this.rainGeo.attributes.position.array;
      for (let i = 0; i < this.rainCount; i++) {
        pos[i * 3 + 1] -= 38 * dt;
        if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 32;
      }
      this.rainGeo.attributes.position.needsUpdate = true;

      // Animate windshield wiper during monsoon!
      this.wiperPhase += dt * 5.2;
      this.playerAuto.wiperPivot.rotation.z = Math.sin(this.wiperPhase) * 0.75;
    } else {
      this.playerAuto.wiperPivot.rotation.z = THREE.MathUtils.lerp(this.playerAuto.wiperPivot.rotation.z, -0.35, dt * 6);
    }

    // Dynamic auto headlights
    const lightsOn = this.headlightsForced !== null ? this.headlightsForced : (nightFactor > 0.4 || isMonsoon);
    this.playerAuto.headSpot.intensity = lightsOn ? 18 : 0;
    this.playerAuto.hlHaloMat.opacity = lightsOn ? 0.85 : 0;
  }

  updatePlayerPhysics(dt) {
    const a = this.autoState;
    const upg = this.save.upgrades;
    const maxSpeed = 20 + upg.engine * 2.4; // ~22..32 m/s (80..115 km/h)
    const accel = 11.5 + upg.engine * 1.4;
    const brakeForce = 16 + upg.brakes * 2.2;
    const steerRate = 2.05 + upg.handling * 0.14;
    const fuelEfficiency = 0.045 / (1 + (upg.fuel - 1) * 0.18);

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
    a.steerAngle = THREE.MathUtils.lerp(a.steerAngle, steerInput * 0.45, Math.min(1, dt * 10));

    if (Math.abs(a.speed) > 0.25) {
      const turnDir = a.speed >= 0 ? 1 : -1;
      const speedFactor = THREE.MathUtils.clamp(Math.abs(a.speed) / 6, 0.25, 1.0);
      a.yaw += steerInput * steerRate * speedFactor * turnDir * (hb ? 1.35 : 1.0) * dt;
    }

    a.x -= Math.sin(a.yaw) * a.speed * dt;
    a.z -= Math.cos(a.yaw) * a.speed * dt;

    // World bounds clamp
    a.x = THREE.MathUtils.clamp(a.x, -WORLD_BOUND, WORLD_BOUND);
    a.z = THREE.MathUtils.clamp(a.z, -WORLD_BOUND, WORLD_BOUND);

    // Building & seawall AABB collisions
    const radius = 1.15;
    for (let i = 0; i < this.world.colliders.length; i++) {
      const c = this.world.colliders[i];
      if (a.x + radius > c.minX && a.x - radius < c.maxX && a.z + radius > c.minZ && a.z - radius < c.maxZ) {
        if (Math.abs(a.speed) > 4) {
          this.sound.playCollision(Math.abs(a.speed) / maxSpeed);
          const dmg = (Math.abs(a.speed) * 0.45) / (1 + (upg.armor - 1) * 0.2);
          a.health = Math.max(5, a.health - dmg);
          a.suspVel += 2.2;
        }
        a.x = prevX;
        a.z = prevZ;
        a.speed *= -0.3;
        break;
      }
    }

    // Fuel consumption & distance tracking
    const moved = Math.hypot(a.x - prevX, a.z - prevZ);
    if (moved > 0.01) {
      a.fuel = Math.max(0, a.fuel - moved * fuelEfficiency);
      this.save.totalDistanceKm += moved / 1000;
    }

    // Suspension bounce, pitch & roll
    const targetPitch = (gas ? -0.04 : brake ? 0.055 : 0);
    const targetRoll = -steerInput * Math.min(0.11, Math.abs(a.speed) * 0.005);
    a.pitch = THREE.MathUtils.lerp(a.pitch, targetPitch, Math.min(1, dt * 8));
    a.roll = THREE.MathUtils.lerp(a.roll, targetRoll, Math.min(1, dt * 8));
    const stiffness = 60 + upg.suspension * 12;
    const damping = 9 + upg.suspension * 1.4;
    const springF = -stiffness * a.suspY - damping * a.suspVel;
    a.suspVel += springF * dt;
    a.suspY += a.suspVel * dt;

    // Wheel spin & steering visual sync
    a.wheelSpin -= a.speed * dt * 1.85;
    this.playerAuto.root.position.set(a.x, 0, a.z);
    this.playerAuto.root.rotation.y = a.yaw;
    this.playerAuto.body.position.y = a.suspY;
    this.playerAuto.body.rotation.set(a.pitch, 0, a.roll);
    this.playerAuto.frontSteerPivot.rotation.y = a.steerAngle;
    this.playerAuto.handlebar.rotation.y = a.steerAngle;
    this.playerAuto.frontWheel.rotation.x = a.wheelSpin;
    this.playerAuto.rearWheels.forEach((w) => { w.rotation.x = a.wheelSpin; });

    // Brake light brightness
    this.playerAuto.brakeLensMat.color.setHex(a.braking ? 0xff2b20 : 0x991b1b);
    this.playerAuto.brakeHaloMat.opacity = a.braking ? 0.95 : 0.42;

    // Turn indicator blinking & tick-tock click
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

    // Keep shadow camera centered on player
    this.sun.position.set(a.x - 75, 115, a.z + 55);
    this.sun.target.position.set(a.x, 0, a.z);

    // Update audio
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

      let blocked = false;
      // Stop for red/yellow traffic signals before entering intersection
      const sig = this.world.getSignalAt(v.x, v.z, v.axis);
      if (sig === 'red') {
        const dNext = v.axis === 'ns' ? (v.z - Math.round(v.z / 420) * 420) : (v.x - Math.round(v.x / 420) * 420);
        if (Math.sign(-dNext) === v.dir && Math.abs(dNext) > 13 && Math.abs(dNext) < 26) {
          blocked = true;
        }
      }

      // Simple safe distance check against player
      const dPlayer = Math.hypot(v.x - px, v.z - pz);
      if (dPlayer < 9.5) {
        const fwdDot = v.axis === 'ns' ? (pz - v.z) * v.dir : (px - v.x) * v.dir;
        if (fwdDot > 0) blocked = true;
      }

      // Player collision with traffic vehicle
      if (dPlayer < (v.width * 0.5 + 1.05) && Math.abs(this.autoState.speed) > 1.5 && (this.mode === 'roaming' || this.mode === 'mission')) {
        this.sound.playCollision(0.6);
        this.autoState.health = Math.max(5, this.autoState.health - 4);
        this.autoState.speed *= -0.25;
        this.autoState.suspVel += 1.6;
      }

      const targetSpd = blocked ? 0 : v.maxSpeed;
      v.speed = THREE.MathUtils.lerp(v.speed, targetSpd, Math.min(1, dt * 4.5));

      if (v.axis === 'ns') {
        v.z += v.dir * v.speed * dt;
        if (v.z > 440) v.z = -440;
        if (v.z < -440) v.z = 440;
        v.mesh.rotation.y = v.dir > 0 ? Math.PI : 0;
      } else {
        v.x += v.dir * v.speed * dt;
        if (v.x > 440) v.x = -440;
        if (v.x < -440) v.x = 440;
        v.mesh.rotation.y = v.dir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      }
      v.mesh.position.set(v.x, 0, v.z);
    }

    // Pedestrians strolling along sidewalks
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (!p.mesh.visible) continue;
      p.pos += p.dir * p.speed * dt;
      if (p.pos > 420 || p.pos < -420) p.dir *= -1;
      if (p.axis === 'ns') p.mesh.position.set(p.roadCoord + p.side * 14.2, 0, p.pos);
      else p.mesh.position.set(p.pos, 0, p.roadCoord + p.side * 14.2);
    }
  }

  checkNearbyInteractions() {
    const a = this.autoState;
    const btn = document.getElementById('btn-context-action');
    this.nearbyService = null;

    if (this.activeMission) {
      const m = this.activeMission;
      const target = m.phase === 'pickup' ? m.from : m.to;
      const dist = Math.hypot(a.x - target.x, a.z - target.z);
      if (dist < 14) {
        this.nearbyService = { type: m.phase, data: m };
        btn.textContent = m.phase === 'pickup' ? `PICK UP ${m.passengerName.toUpperCase()}` : 'DROP OFF PASSENGER';
        btn.classList.remove('hidden');
        return;
      }
    }

    for (const fs of FUEL_STATIONS) {
      if (Math.hypot(a.x - fs.x, a.z - fs.z) < fs.radius) {
        this.nearbyService = { type: 'fuel', data: fs };
        btn.textContent = 'REFUEL & REPAIR';
        btn.classList.remove('hidden');
        return;
      }
    }

    for (const gs of GARAGE_SPOTS) {
      if (Math.hypot(a.x - gs.x, a.z - gs.z) < gs.radius) {
        this.nearbyService = { type: 'garage', data: gs };
        btn.textContent = 'OPEN GARAGE';
        btn.classList.remove('hidden');
        return;
      }
    }

    btn.classList.add('hidden');
  }

  updateCamera(dt) {
    const a = this.autoState;
    if (this.mode === 'menu') {
      this.garageOrbit += dt * 0.24;
      const cx = a.x + Math.sin(this.garageOrbit) * 6.8;
      const cz = a.z + Math.cos(this.garageOrbit) * 6.8;
      this.camera.position.lerp(new THREE.Vector3(cx, 2.6, cz), Math.min(1, dt * 4));
      this.camera.lookAt(a.x, 1.1, a.z);
      return;
    }

    if (this.mode === 'garage') {
      this.garageOrbit += dt * 0.4;
      this.camera.position.set(a.x + Math.sin(this.garageOrbit) * 4.8, 1.9, a.z + Math.cos(this.garageOrbit) * 4.8);
      this.camera.lookAt(a.x, 0.95, a.z);
      return;
    }

    if (this.camMode === 2) {
      // Interior First-Person Cockpit View
      const eyeX = a.x - Math.sin(a.yaw) * 0.15;
      const eyeZ = a.z - Math.cos(a.yaw) * 0.15;
      this.camera.position.set(eyeX, 1.38 + a.suspY, eyeZ);
      this.camera.lookAt(a.x - Math.sin(a.yaw) * 18, 1.15, a.z - Math.cos(a.yaw) * 18);
    } else {
      const dist = this.camMode === 1 ? 10.6 : 6.9;
      const height = this.camMode === 1 ? 4.8 : 3.2;
      const tx = a.x + Math.sin(a.yaw) * dist;
      const tz = a.z + Math.cos(a.yaw) * dist;
      this.camera.position.lerp(new THREE.Vector3(tx, height + a.suspY * 0.3, tz), Math.min(1, dt * 8.5));
      this.camera.lookAt(a.x - Math.sin(a.yaw) * 6, 1.25, a.z - Math.cos(a.yaw) * 6);
    }
  }

  updateHUD() {
    const kmh = Math.round(Math.abs(this.autoState.speed) * 3.6);
    document.getElementById('hud-speed').textContent = `${kmh}`;
    document.getElementById('hud-money').textContent = `₹${this.save.money}`;
    document.getElementById('hud-fuel-bar').style.width = `${Math.round(this.autoState.fuel)}%`;
    document.getElementById('hud-hp-bar').style.width = `${Math.round(this.autoState.health)}%`;

    const loc = this.world.getNearestLocation(this.autoState.x, this.autoState.z);
    document.getElementById('hud-location').textContent = `${loc.name} · ${loc.marathi}`;

    if (this.activeMission) {
      const m = this.activeMission;
      const target = m.phase === 'pickup' ? m.from : m.to;
      const d = Math.round(Math.hypot(this.autoState.x - target.x, this.autoState.z - target.z));
      document.getElementById('hud-mission').textContent =
        m.phase === 'pickup' ? `PICKUP: ${m.from.label} (${d}m)` : `DROP: ${m.to.label} (${d}m) · ₹${m.reward}`;
      document.getElementById('hud-dist').textContent = `${d}m`;
    } else if (this.gpsWaypoint) {
      const d = Math.round(Math.hypot(this.autoState.x - this.gpsWaypoint.x, this.autoState.z - this.gpsWaypoint.z));
      document.getElementById('hud-mission').textContent = `GPS: ${this.gpsWaypoint.label}`;
      document.getElementById('hud-dist').textContent = `${d}m`;
    } else {
      document.getElementById('hud-mission').textContent = 'FREE ROAM — Open Missions for fares';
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
      const scale = 0.24;
      const ox = w / 2;
      const oy = h / 2;
      const toMini = (x, z) => [ox + (x - this.autoState.x) * scale, oy + (z - this.autoState.z) * scale];

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 6;
      GRID_COORDS.forEach((c) => {
        let [x1, y1] = toMini(c, -450); let [x2, y2] = toMini(c, 450);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        [x1, y1] = toMini(-450, c); [x2, y2] = toMini(450, c);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });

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
        ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.fill();
      }

      // Player heading arrow
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(-this.autoState.yaw);
      ctx.fillStyle = '#ffcb05';
      ctx.beginPath();
      ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(-5, 6); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Pulse beacon ring
    if (this.destBeacon.group.visible) {
      const s = 1 + Math.sin(this.elapsed * 5) * 0.14;
      this.destBeacon.ring.scale.set(s, s, 1);
    }
  }

  animate() {
    requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    this.updateDayNightWeather(dt);

    if (this.mode === 'roaming' || this.mode === 'mission') {
      this.updatePlayerPhysics(dt);
      this.updateTrafficAndPeds(dt);
      this.checkNearbyInteractions();

      const viewDist = (GRAPHICS_PRESETS[this.save.settings.graphics] || GRAPHICS_PRESETS.MEDIUM).viewDistance;
      this.world.updateStreaming(this.autoState.x, this.autoState.z, viewDist);

      // Periodic auto-save of position, fuel & health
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

      // Recompute live route periodically when mission active
      if (this.gpsWaypoint && Math.floor(this.elapsed * 2) % 3 === 0) {
        this.currentRoutePts = this.world.computeRoute(
          this.autoState.x, this.autoState.z,
          this.gpsWaypoint.x, this.gpsWaypoint.z
        );
      }
    } else if (this.mode === 'paused') {
      this.sound.updateContinuous({ active: false });
    } else {
      this.updateTrafficAndPeds(dt);
    }

    this.updateCamera(dt);
    if (this.mode === 'roaming' || this.mode === 'mission') this.updateHUD();
    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__mumbaiGame = new MumbaiAutoGame();
});
