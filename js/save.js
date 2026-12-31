// Versioned persistent save system with safe migration from v1 -> v2, validation & recovery
import { detectDefaultGraphics, LOCATIONS } from './data.js';

const SAVE_KEY = 'mumbai_auto_driver_3d_save_v2';
const LEGACY_KEY_V1 = 'mumbai_auto_driver_3d_save_v1';
const SAVE_VERSION = 2;

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function createDefaultSave() {
  return {
    saveVersion: SAVE_VERSION,
    money: 500,
    xp: 0,
    totalTrips: 0,
    totalEarnings: 0,
    todayDate: todayKey(),
    todayEarnings: 0,
    fuelSpent: 0,
    repairSpent: 0,
    garageSpent: 0,
    totalDistanceKm: 0,
    visitedAreas: ['dadar'],
    unlockedAreas: LOCATIONS.map((l) => l.id),
    ownedBodies: ['kaali'],
    ownedCanopies: ['rexine'],
    ownedSeats: ['brown'],
    ownedWheels: ['steel'],
    ownedHeadlights: ['halogen'],
    ownedHorns: ['classic'],
    selectedAuto: {
      body: 'kaali',
      canopy: 'rexine',
      seat: 'brown',
      wheel: 'steel',
      headlight: 'halogen',
      horn: 'classic',
    },
    upgrades: {
      engine: 1,
      brakes: 1,
      handling: 1,
      suspension: 1,
      fuel: 1,
      armor: 1,
    },
    vehicleState: {
      fuel: 100,
      health: 100,
      x: 0,
      z: 36,
      yaw: 0,
    },
    missionHistory: [],
    racing: {
      bestTimes: {}, // circuitId -> seconds
      wins: 0,
      racesPlayed: 0,
      difficulty: 'normal',
      championship: {
        active: false,
        round: 0, // 0..2
        points: 0,
        completed: false,
        unlockedRewards: [],
      },
    },
    settings: {
      graphics: detectDefaultGraphics(), // 'LOW' | 'MEDIUM' | 'HIGH'
      trafficDensity: 'normal', // 'low' | 'normal'
      language: 'en', // 'en' | 'mr' | 'hi'
      musicVol: 0.55,
      sfxVol: 0.85,
      ambientVol: 0.65,
      dayCycle: true,
      weather: 'sunny', // 'sunny' | 'cloudy' | 'monsoon'
      timeOfDay: 9.5,
      steerSensitivity: 1.0, // 0.6 .. 1.6
      camSmoothness: 1.0, // 0.5 .. 1.6
      controlLayout: 'standard', // 'compact' | 'standard' | 'wide'
      showFps: false,
    },
  };
}

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeSave(parsed) {
  const def = createDefaultSave();
  if (!parsed || typeof parsed !== 'object') return def;

  // Support LOW, MEDIUM, and HIGH presets cleanly
  let gfx = parsed.settings?.graphics || def.settings.graphics;
  if (gfx !== 'LOW' && gfx !== 'MEDIUM' && gfx !== 'HIGH') gfx = def.settings.graphics;

  const sameDay = parsed.todayDate === todayKey();
  const safeArray = (arr, fallback) => (Array.isArray(arr) && arr.length > 0 ? Array.from(new Set([...fallback, ...arr])) : [...fallback]);
  const rIn = parsed.racing || {};
  const cIn = rIn.championship || {};

  const out = {
    ...def,
    ...parsed,
    saveVersion: SAVE_VERSION,
    money: Math.max(0, Math.round(Number(parsed.money ?? def.money) || 0)),
    xp: Math.max(0, Math.round(Number(parsed.xp ?? 0) || 0)),
    totalTrips: Math.max(0, Math.round(Number(parsed.totalTrips ?? 0) || 0)),
    totalEarnings: Math.max(0, Math.round(Number(parsed.totalEarnings ?? 0) || 0)),
    todayDate: todayKey(),
    todayEarnings: sameDay ? Math.max(0, Math.round(Number(parsed.todayEarnings ?? 0) || 0)) : 0,
    fuelSpent: Math.max(0, Math.round(Number(parsed.fuelSpent ?? 0) || 0)),
    repairSpent: Math.max(0, Math.round(Number(parsed.repairSpent ?? 0) || 0)),
    garageSpent: Math.max(0, Math.round(Number(parsed.garageSpent ?? 0) || 0)),
    totalDistanceKm: Math.max(0, Number(parsed.totalDistanceKm ?? 0) || 0),
    visitedAreas: safeArray(parsed.visitedAreas, ['dadar']),
    unlockedAreas: LOCATIONS.map((l) => l.id),
    ownedBodies: safeArray(parsed.ownedBodies, ['kaali']),
    ownedCanopies: safeArray(parsed.ownedCanopies, ['rexine']),
    ownedSeats: safeArray(parsed.ownedSeats, ['brown']),
    ownedWheels: safeArray(parsed.ownedWheels, ['steel']),
    ownedHeadlights: safeArray(parsed.ownedHeadlights, ['halogen']),
    ownedHorns: safeArray(parsed.ownedHorns, ['classic']),
    selectedAuto: { ...def.selectedAuto, ...(parsed.selectedAuto || {}) },
    upgrades: {
      engine: clampNum(parsed.upgrades?.engine, 1, 5, 1),
      brakes: clampNum(parsed.upgrades?.brakes, 1, 5, 1),
      handling: clampNum(parsed.upgrades?.handling, 1, 5, 1),
      suspension: clampNum(parsed.upgrades?.suspension, 1, 5, 1),
      fuel: clampNum(parsed.upgrades?.fuel, 1, 5, 1),
      armor: clampNum(parsed.upgrades?.armor, 1, 5, 1),
    },
    vehicleState: {
      fuel: clampNum(parsed.vehicleState?.fuel, 0, 100, 100),
      health: clampNum(parsed.vehicleState?.health, 5, 100, 100),
      x: clampNum(parsed.vehicleState?.x, -680, 680, 0),
      z: clampNum(parsed.vehicleState?.z, -680, 680, 36),
      yaw: Number.isFinite(Number(parsed.vehicleState?.yaw)) ? Number(parsed.vehicleState.yaw) : 0,
    },
    missionHistory: Array.isArray(parsed.missionHistory) ? parsed.missionHistory.slice(0, 50) : [],
    racing: {
      bestTimes: (rIn.bestTimes && typeof rIn.bestTimes === 'object') ? { ...rIn.bestTimes } : {},
      wins: Math.max(0, Math.round(Number(rIn.wins ?? 0) || 0)),
      racesPlayed: Math.max(0, Math.round(Number(rIn.racesPlayed ?? 0) || 0)),
      difficulty: ['easy', 'normal', 'hard'].includes(rIn.difficulty) ? rIn.difficulty : 'normal',
      championship: {
        active: Boolean(cIn.active),
        round: clampNum(cIn.round, 0, 2, 0),
        points: Math.max(0, Math.round(Number(cIn.points ?? 0) || 0)),
        completed: Boolean(cIn.completed),
        unlockedRewards: Array.isArray(cIn.unlockedRewards) ? cIn.unlockedRewards : [],
      },
    },
    settings: {
      ...def.settings,
      ...(parsed.settings || {}),
      graphics: gfx,
      trafficDensity: parsed.settings?.trafficDensity === 'low' ? 'low' : 'normal',
      language: ['en', 'mr', 'hi'].includes(parsed.settings?.language) ? parsed.settings.language : 'en',
      musicVol: clampNum(parsed.settings?.musicVol, 0, 1, 0.55),
      sfxVol: clampNum(parsed.settings?.sfxVol, 0, 1, 0.85),
      ambientVol: clampNum(parsed.settings?.ambientVol, 0, 1, 0.65),
      steerSensitivity: clampNum(parsed.settings?.steerSensitivity, 0.6, 1.6, 1.0),
      camSmoothness: clampNum(parsed.settings?.camSmoothness, 0.5, 1.6, 1.0),
      controlLayout: ['compact', 'standard', 'wide'].includes(parsed.settings?.controlLayout)
        ? parsed.settings.controlLayout
        : 'standard',
      weather: ['sunny', 'cloudy', 'monsoon'].includes(parsed.settings?.weather)
        ? parsed.settings.weather
        : 'sunny',
      timeOfDay: clampNum(parsed.settings?.timeOfDay, 0, 24, 9.5),
      dayCycle: parsed.settings?.dayCycle !== false,
      showFps: Boolean(parsed.settings?.showFps),
    },
  };
  return out;
}

export function hasSavedGame() {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_KEY_V1));
  } catch {
    return false;
  }
}

export function loadSave() {
  try {
    const rawV2 = localStorage.getItem(SAVE_KEY);
    if (rawV2) {
      return sanitizeSave(JSON.parse(rawV2));
    }
    // Safe migration from legacy v1 save — never loses player progress!
    const rawV1 = localStorage.getItem(LEGACY_KEY_V1);
    if (rawV1) {
      const migrated = sanitizeSave(JSON.parse(rawV1));
      persistSave(migrated);
      return migrated;
    }
    return createDefaultSave();
  } catch {
    // Recovery on corrupted JSON: return fresh valid save without crashing
    return createDefaultSave();
  }
}

export function persistSave(data) {
  try {
    data.saveVersion = SAVE_VERSION;
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors inside restricted WebViews
  }
}

export function resetSaveData() {
  const fresh = createDefaultSave();
  persistSave(fresh);
  return fresh;
}
