// Modular Racing Mode & AI Opponent Engine for Meter Down Mumbai (v4.0.0)
// Zero duplicate city geometry — races run right on the connected 5x5 Mumbai arterial grid!
import * as THREE from '../vendor/three.module.js';
import {
  RACE_CIRCUITS,
  AI_RACING_DIFFICULTY,
  AI_RACING_LIVERIES,
  WORLD_BOUND,
} from './data.js';
import { createTrafficAutoMesh } from './vehicles.js';

export const CHAMPIONSHIP_ORDER = ['dadar_loop', 'sealink_run', 'heritage_gp'];
const POINTS_TABLE = [10, 8, 6, 4, 2, 1];

function normAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function makeBannerTexture(title, bg = '#111827', fg = '#facc15') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // Checkered edge stripes
  const sq = 16;
  for (let x = 0; x < 64; x += sq) {
    for (let y = 0; y < c.height; y += sq) {
      const white = ((x / sq) + (y / sq)) % 2 === 0;
      ctx.fillStyle = white ? '#f8fafc' : '#0f172a';
      ctx.fillRect(x, y, sq, sq);
      ctx.fillRect(c.width - 64 + x, y, sq, sq);
    }
  }
  ctx.fillStyle = fg;
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, c.width / 2, c.height / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildGateArch(label, colorHex, width = 18, height = 7.4) {
  const g = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.28, 0.36, height, 8);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.45 });
  const glowMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 });

  [-width / 2, width / 2].forEach((px) => {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(px, height / 2, 0);
    g.add(post);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.4, 8), glowMat);
    stripe.position.set(px, height - 1.2, 0);
    g.add(stripe);
  });

  const bannerGeo = new THREE.PlaneGeometry(width, 2.0);
  const bannerMat = new THREE.MeshBasicMaterial({
    map: makeBannerTexture(label, label === 'FINISH' ? '#0f172a' : '#0b3a45', '#facc15'),
    side: THREE.DoubleSide,
  });
  const banner = new THREE.Mesh(bannerGeo, bannerMat);
  banner.position.set(0, height - 0.5, 0);
  g.add(banner);

  // Overhead support truss bar
  const bar = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, 0.36, 0.36), postMat);
  bar.position.set(0, height + 0.55, 0);
  g.add(bar);

  // Ground pulsing strip
  const groundMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.8, 2.2), groundMat);
  strip.rotation.x = -Math.PI * 0.5;
  strip.position.y = 0.08;
  g.add(strip);

  g.userData = { strip, bannerMat, glowMat };
  return g;
}

export class RacingManager {
  constructor(scene, sound, save) {
    this.scene = scene;
    this.sound = sound;
    this.save = save;

    this.active = false;
    this.phase = 'idle'; // idle | countdown | racing | finished
    this.raceMode = 'quick'; // quick | time_trial | checkpoint | championship
    this.circuit = RACE_CIRCUITS[0];
    this.difficulty = 'normal';
    this.aiCount = 4;
    this.lapsTotal = 2;

    this.countdown = 3.0;
    this.lastBeepInt = 4;
    this.elapsed = 0;
    this.timeLeft = 0;
    this.outOfTime = false;

    this.playerProgress = { wpIdx: 1, lap: 1, cpPassed: 0, totalCheckpoints: 0, finished: false, finishTime: 0 };
    this.aiRacers = [];
    this.standings = [];
    this.playerPosition = 1;
    this.result = null;

    // Reusable 3D arches & AI group
    this.group = new THREE.Group();
    this.group.visible = false;
    this.scene.add(this.group);

    this.startArch = buildGateArch('START / FINISH', 0xfacc15, 20, 7.6);
    this.cpArch = buildGateArch('CHECKPOINT', 0x38bdf8, 19, 7.2);
    this.group.add(this.startArch);
    this.group.add(this.cpArch);

    // Next-waypoint vertical beacon ring (helps player spot turns early!)
    const ringGeo = new THREE.RingGeometry(4.5, 5.8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.78 });
    this.nextRing = new THREE.Mesh(ringGeo, ringMat);
    this.nextRing.rotation.x = -Math.PI * 0.5;
    this.nextRing.position.y = 0.12;
    this.group.add(this.nextRing);

    // Build reusable pool of 5 AI auto-rickshaw meshes (distinct liveries!)
    this.aiPool = AI_RACING_LIVERIES.map((liv, i) => {
      const mesh = createTrafficAutoMesh(liv);
      mesh.visible = false;
      this.group.add(mesh);
      return {
        id: `ai_${i}`,
        name: liv.name,
        livery: liv,
        mesh,
        x: 0,
        z: 0,
        yaw: 0,
        speed: 0,
        wheelSpin: 0,
        wpIdx: 1,
        lap: 1,
        cpPassed: 0,
        laneOffset: (i % 2 === 0 ? -1 : 1) * (2.1 + (i % 3) * 0.9),
        skillFactor: 0.93 + (i % 5) * 0.032,
        finished: false,
        finishTime: 0,
      };
    });
  }

  getCircuit(id) {
    return RACE_CIRCUITS.find((c) => c.id === id) || RACE_CIRCUITS[0];
  }

  getWaypointAngle(idx) {
    const wps = this.circuit.waypoints;
    const a = wps[idx % wps.length];
    const b = wps[(idx + 1) % wps.length];
    return Math.atan2(-(b.x - a.x), -(b.z - a.z));
  }

  orientGate(arch, wpIdx) {
    const wps = this.circuit.waypoints;
    const p = wps[wpIdx % wps.length];
    const yaw = this.getWaypointAngle(wpIdx);
    arch.position.set(p.x, 0, p.z);
    arch.rotation.y = yaw;
  }

  startRace({ raceMode = 'quick', circuitId = 'dadar_loop', difficulty = 'normal', aiCount = 4, autoState }) {
    this.raceMode = raceMode;
    this.difficulty = ['easy', 'normal', 'hard'].includes(difficulty) ? difficulty : 'normal';
    this.save.racing.difficulty = this.difficulty;

    let resolvedCircuitId = circuitId;
    if (raceMode === 'championship') {
      const round = Math.min(2, Math.max(0, this.save.racing.championship.round || 0));
      resolvedCircuitId = CHAMPIONSHIP_ORDER[round];
      this.save.racing.championship.active = true;
    }

    this.circuit = this.getCircuit(resolvedCircuitId);
    const wps = this.circuit.waypoints;
    this.lapsTotal = raceMode === 'time_trial' ? 1 : this.circuit.laps || 2;
    this.aiCount = raceMode === 'time_trial' || raceMode === 'checkpoint'
      ? 0
      : Math.max(3, Math.min(5, Number(aiCount) || 4));

    this.active = true;
    this.phase = 'countdown';
    this.countdown = 3.2;
    this.lastBeepInt = 4;
    this.elapsed = 0;
    this.outOfTime = false;
    this.result = null;
    this.timeLeft = raceMode === 'checkpoint' ? this.circuit.startTimeBonus : 0;

    // Position Start/Finish arch at waypoint 0 facing waypoint 1
    this.group.visible = true;
    this.orientGate(this.startArch, 0);
    this.orientGate(this.cpArch, 1);
    this.startArch.visible = true;
    this.cpArch.visible = true;
    this.nextRing.visible = true;

    const p0 = wps[0];
    const startYaw = this.getWaypointAngle(0);
    const fwdX = -Math.sin(startYaw);
    const fwdZ = -Math.cos(startYaw);
    const rightX = Math.cos(startYaw);
    const rightZ = -Math.sin(startYaw);

    // Place player slightly behind start line on clean grid slot
    const gridSlots = [
      { row: 1, col: -2.6 },
      { row: 1, col: 2.6 },
      { row: 2, col: -2.6 },
      { row: 2, col: 2.6 },
      { row: 3, col: -2.6 },
      { row: 3, col: 2.6 },
    ];

    const playerSlot = this.aiCount === 0 ? { row: 1, col: 0 } : gridSlots[this.aiCount % gridSlots.length];
    autoState.x = p0.x - fwdX * (6 + playerSlot.row * 4.5) + rightX * playerSlot.col;
    autoState.z = p0.z - fwdZ * (6 + playerSlot.row * 4.5) + rightZ * playerSlot.col;
    autoState.yaw = startYaw;
    autoState.speed = 0;
    autoState.steerAngle = 0;
    autoState.fuel = Math.max(autoState.fuel, 65);
    autoState.health = Math.max(autoState.health, 75);

    const totalCheckpoints = this.lapsTotal * wps.length;
    this.playerProgress = {
      wpIdx: 1,
      lap: 1,
      cpPassed: 0,
      totalCheckpoints,
      finished: false,
      finishTime: 0,
    };

    // Setup AI opponents on the grid
    this.aiRacers = [];
    this.aiPool.forEach((ai, idx) => {
      if (idx < this.aiCount) {
        const slot = gridSlots[idx];
        ai.mesh.visible = true;
        ai.x = p0.x - fwdX * (6 + slot.row * 4.5) + rightX * slot.col;
        ai.z = p0.z - fwdZ * (6 + slot.row * 4.5) + rightZ * slot.col;
        ai.yaw = startYaw;
        ai.speed = 0;
        ai.wheelSpin = 0;
        ai.wpIdx = 1;
        ai.lap = 1;
        ai.cpPassed = 0;
        ai.finished = false;
        ai.finishTime = 0;
        ai.mesh.position.set(ai.x, 0, ai.z);
        ai.mesh.rotation.y = ai.yaw;
        this.aiRacers.push(ai);
      } else {
        ai.mesh.visible = false;
      }
    });

    this.updateRankings(autoState);
    this.updateCheckpointVisuals();
  }

  stop() {
    this.active = false;
    this.phase = 'idle';
    this.group.visible = false;
    this.aiPool.forEach((ai) => { ai.mesh.visible = false; });
    this.aiRacers = [];
    this.result = null;
  }

  getNextWaypoint() {
    const wps = this.circuit.waypoints;
    return wps[this.playerProgress.wpIdx % wps.length];
  }

  updateCheckpointVisuals() {
    const nextWp = this.getNextWaypoint();
    const isFinalGate = this.playerProgress.cpPassed + 1 >= this.playerProgress.totalCheckpoints;
    if (isFinalGate) {
      this.cpArch.visible = false;
      this.startArch.visible = true;
    } else {
      this.orientGate(this.cpArch, this.playerProgress.wpIdx);
      this.cpArch.visible = true;
    }
    this.nextRing.position.set(nextWp.x, 0.14, nextWp.z);
  }

  update(dt, autoState, playerMaxSpeed = 28) {
    if (!this.active) return { freezePlayer: false, finishedNow: false };

    // Pulse gate ground strip
    const pulse = 0.42 + Math.sin(this.elapsed * 6 + performance.now() * 0.004) * 0.18;
    if (this.cpArch.userData.strip) this.cpArch.userData.strip.material.opacity = pulse;
    if (this.startArch.userData.strip) this.startArch.userData.strip.material.opacity = pulse;
    const s = 1 + Math.sin(performance.now() * 0.006) * 0.10;
    this.nextRing.scale.set(s, s, 1);

    if (this.phase === 'countdown') {
      this.countdown -= dt;
      const curInt = Math.ceil(this.countdown);
      if (curInt >= 1 && curInt <= 3 && curInt < this.lastBeepInt) {
        this.lastBeepInt = curInt;
        this.sound.playCountdownBeep(false);
      }
      if (this.countdown <= 0) {
        this.phase = 'racing';
        this.sound.playCountdownBeep(true);
      }
      autoState.speed = 0;
      return { freezePlayer: true, finishedNow: false };
    }

    if (this.phase === 'finished') {
      return { freezePlayer: true, finishedNow: false };
    }

    this.elapsed += dt;

    // Checkpoint mode countdown timer
    if (this.raceMode === 'checkpoint') {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.outOfTime = true;
        return { freezePlayer: true, finishedNow: this.finishRace(autoState, true) };
      }
    }

    // Check player checkpoint gate crossing
    const target = this.getNextWaypoint();
    const dPlayer = Math.hypot(autoState.x - target.x, autoState.z - target.z);
    if (dPlayer < 17) {
      this.playerProgress.cpPassed += 1;
      const wpsLen = this.circuit.waypoints.length;
      if (this.playerProgress.cpPassed >= this.playerProgress.totalCheckpoints) {
        this.playerProgress.finished = true;
        this.playerProgress.finishTime = this.elapsed;
        return { freezePlayer: true, finishedNow: this.finishRace(autoState, false) };
      }
      this.playerProgress.wpIdx = (this.playerProgress.wpIdx + 1) % wpsLen;
      this.playerProgress.lap = Math.floor(this.playerProgress.cpPassed / wpsLen) + 1;
      if (this.raceMode === 'checkpoint') {
        this.timeLeft += 14;
      }
      this.sound.playCheckpointChime();
      this.updateCheckpointVisuals();
    }

    // Update AI auto-rickshaw opponents using similar vehicle kinematics
    this.updateAI(dt, autoState, playerMaxSpeed);
    this.updateRankings(autoState);

    return { freezePlayer: false, finishedNow: false };
  }

  updateAI(dt, autoState, playerMaxSpeed) {
    const diff = AI_RACING_DIFFICULTY[this.difficulty] || AI_RACING_DIFFICULTY.normal;
    const wps = this.circuit.waypoints;
    const totalCps = this.lapsTotal * wps.length;

    for (let i = 0; i < this.aiRacers.length; i++) {
      const ai = this.aiRacers[i];
      if (ai.finished) {
        ai.speed *= Math.pow(0.18, dt);
        continue;
      }

      const wp = wps[ai.wpIdx % wps.length];
      const nextWp = wps[(ai.wpIdx + 1) % wps.length];
      const segYaw = Math.atan2(-(nextWp.x - wp.x), -(nextWp.z - wp.z));
      const rightX = Math.cos(segYaw);
      const rightZ = -Math.sin(segYaw);

      // Gentle lateral offset so AI racers spread organically on the road
      let targetX = wp.x + rightX * ai.laneOffset;
      let targetZ = wp.z + rightZ * ai.laneOffset;

      // Simple lateral avoidance against nearby AI & player
      for (let j = 0; j < this.aiRacers.length; j++) {
        if (i === j) continue;
        const other = this.aiRacers[j];
        const dx = ai.x - other.x;
        const dz = ai.z - other.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.1 && dist < 4.5) {
          targetX += (dx / dist) * 2.2;
          targetZ += (dz / dist) * 2.2;
        }
      }
      const pdx = ai.x - autoState.x;
      const pdz = ai.z - autoState.z;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist > 0.1 && pDist < 4.2) {
        targetX += (pdx / pDist) * 2.4;
        targetZ += (pdz / pDist) * 2.4;
      }

      const desiredYaw = Math.atan2(-(targetX - ai.x), -(targetZ - ai.z));
      const yawErr = normAngle(desiredYaw - ai.yaw);
      const steerRate = 2.65;
      ai.yaw += THREE.MathUtils.clamp(yawErr, -steerRate * dt, steerRate * dt);

      // Slow slightly through sharp corners just like a real auto-rickshaw
      const cornerFactor = Math.max(0.55, 1.0 - Math.abs(yawErr) * 0.48);
      const baseTop = Math.max(19, Math.min(31, playerMaxSpeed * 0.96));
      const targetSpd = baseTop * diff.speedMult * ai.skillFactor * cornerFactor;
      const accel = 11.5 * diff.accelMult;
      if (ai.speed < targetSpd) ai.speed = Math.min(targetSpd, ai.speed + accel * dt);
      else ai.speed = Math.max(targetSpd, ai.speed - 14 * dt);

      const braking = targetSpd < ai.speed - 2.2;
      ai.x = THREE.MathUtils.clamp(ai.x - Math.sin(ai.yaw) * ai.speed * dt, -WORLD_BOUND, WORLD_BOUND);
      ai.z = THREE.MathUtils.clamp(ai.z - Math.cos(ai.yaw) * ai.speed * dt, -WORLD_BOUND, WORLD_BOUND);

      // Soft physical push if player bumps an AI auto
      if (pDist < 2.2 && pDist > 0.05) {
        autoState.speed *= 0.85;
        ai.speed *= 0.88;
      }

      // Check AI waypoint crossing
      if (Math.hypot(ai.x - wp.x, ai.z - wp.z) < 16.5) {
        ai.cpPassed += 1;
        if (ai.cpPassed >= totalCps) {
          ai.finished = true;
          ai.finishTime = this.elapsed;
        } else {
          ai.wpIdx = (ai.wpIdx + 1) % wps.length;
          ai.lap = Math.floor(ai.cpPassed / wps.length) + 1;
        }
      }

      // Animate sculpted AI auto wheels + brake lights
      ai.wheelSpin -= ai.speed * dt * 1.85;
      ai.mesh.position.set(ai.x, 0, ai.z);
      ai.mesh.rotation.y = ai.yaw;
      const ud = ai.mesh.userData;
      if (ud && ud.wheels) {
        ud.wheels.forEach((w) => { w.rotation.x = ai.wheelSpin; });
      }
      if (ud && ud.brakeMat) {
        ud.brakeMat.color.setHex(braking ? 0xff2b20 : 0x991b1b);
      }
    }
  }

  scoreRacer(prog, x, z) {
    if (prog.finished) return 1_000_000 - prog.finishTime;
    const wp = this.circuit.waypoints[prog.wpIdx % this.circuit.waypoints.length];
    const dist = Math.hypot(x - wp.x, z - wp.z);
    return prog.cpPassed * 2000 - dist;
  }

  updateRankings(autoState) {
    const entries = [
      {
        isPlayer: true,
        name: 'YOU (Kaali-Peeli)',
        score: this.scoreRacer(this.playerProgress, autoState.x, autoState.z),
        finished: this.playerProgress.finished,
        finishTime: this.playerProgress.finishTime,
      },
    ];
    this.aiRacers.forEach((ai) => {
      entries.push({
        isPlayer: false,
        name: ai.name,
        score: this.scoreRacer(ai, ai.x, ai.z),
        finished: ai.finished,
        finishTime: ai.finishTime,
      });
    });
    entries.sort((a, b) => b.score - a.score);
    this.standings = entries;
    const pIdx = entries.findIndex((e) => e.isPlayer);
    this.playerPosition = pIdx >= 0 ? pIdx + 1 : 1;
  }

  finishRace(autoState, failedTime = false) {
    this.phase = 'finished';
    this.updateRankings(autoState);

    const pos = this.playerPosition;
    const won = !failedTime && (this.raceMode === 'time_trial' || this.raceMode === 'checkpoint' || pos === 1);
    this.sound.playRaceFinish(won);

    // Rewards, best times & championship progression
    let reward = 0;
    let isNewBest = false;
    let champPointsEarned = 0;
    let champCompleteBonus = 0;
    let champUnlocked = false;

    const rSave = this.save.racing;
    rSave.racesPlayed += 1;
    if (won) rSave.wins += 1;

    if (!failedTime) {
      const prevBest = rSave.bestTimes[this.circuit.id];
      if (prevBest === undefined || this.elapsed < prevBest) {
        rSave.bestTimes[this.circuit.id] = Number(this.elapsed.toFixed(2));
        isNewBest = true;
      }
      const posMult = this.aiCount === 0 ? 1.0 : Math.max(0.35, 1.25 - (pos - 1) * 0.22);
      const diffMult = this.difficulty === 'hard' ? 1.3 : this.difficulty === 'easy' ? 0.85 : 1.0;
      reward = Math.round(this.circuit.rewardBase * posMult * diffMult);
      if (isNewBest && this.raceMode === 'time_trial') reward += 120;
    }

    if (this.raceMode === 'championship') {
      champPointsEarned = failedTime ? 0 : (POINTS_TABLE[pos - 1] ?? 1);
      rSave.championship.points += champPointsEarned;
      if (rSave.championship.round >= CHAMPIONSHIP_ORDER.length - 1) {
        rSave.championship.completed = true;
        rSave.championship.active = false;
        rSave.championship.round = 0;
        if (!rSave.championship.unlockedRewards.includes('champ_gold')) {
          rSave.championship.unlockedRewards.push('champ_gold');
          champUnlocked = true;
        }
        champCompleteBonus = rSave.championship.points >= 20 ? 500 : 250;
        reward += champCompleteBonus;
      } else {
        rSave.championship.round += 1;
      }
    }

    this.save.money += reward;
    this.save.totalEarnings += reward;
    this.save.todayEarnings += reward;

    this.result = {
      raceMode: this.raceMode,
      circuitName: this.circuit.name,
      position: pos,
      totalRacers: 1 + this.aiCount,
      elapsed: this.elapsed,
      failedTime,
      won,
      isNewBest,
      bestTime: rSave.bestTimes[this.circuit.id],
      reward,
      champPointsEarned,
      champTotalPoints: rSave.championship.points,
      champCompleteBonus,
      champUnlocked,
      hasNextChampRound: this.raceMode === 'championship' && this.save.racing.championship.active,
      standings: this.standings,
    };
    return true;
  }

  getHudSnapshot() {
    return {
      phase: this.phase,
      raceMode: this.raceMode,
      countdown: this.countdown,
      position: this.playerPosition,
      totalRacers: 1 + this.aiCount,
      lap: Math.min(this.lapsTotal, this.playerProgress.lap),
      lapsTotal: this.lapsTotal,
      cpPassed: this.playerProgress.cpPassed,
      totalCheckpoints: this.playerProgress.totalCheckpoints,
      elapsed: this.elapsed,
      timeLeft: this.timeLeft,
      nextWaypoint: this.getNextWaypoint(),
      circuitName: this.circuit.name,
      waypoints: this.circuit.waypoints,
      aiPositions: this.aiRacers.map((ai) => ({ x: ai.x, z: ai.z, color: ai.livery.lower })),
    };
  }
}
