// Persistent local save system for Mumbai Auto Driver 3D
import { detectDefaultGraphics } from './data.js';

const SAVE_KEY = 'mumbai_auto_driver_3d_save_v1';

export function createDefaultSave() {
  return {
    money: 500,
    xp: 0,
    totalTrips: 0,
    totalEarnings: 0,
    totalDistanceKm: 0,
    unlockedAreas: ['dadar', 'bandra', 'marine_drive', 'cst', 'gateway', 'kurla', 'andheri', 'ghatkopar', 'sealink'],
    ownedBodies: ['kaali'],
    ownedCanopies: ['rexine'],
    ownedHeadlights: ['halogen'],
    ownedHorns: ['classic'],
    selectedAuto: {
      body: 'kaali',
      canopy: 'rexine',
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
      fuel: 100, // 0..100 %
      health: 100, // 0..100 %
      x: 0,
      z: 36,
      yaw: 0, // facing -Z (north toward Andheri/Dadar)
    },
    missionHistory: [],
    settings: {
      graphics: detectDefaultGraphics(),
      musicVol: 0.55,
      sfxVol: 0.85,
      ambientVol: 0.65,
      motionBlur: false,
      dayCycle: true,
      weather: 'sunny', // sunny | cloudy | monsoon
      timeOfDay: 15.5, // 24-hour clock (starts golden afternoon)
    },
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    const def = createDefaultSave();
    return {
      ...def,
      ...parsed,
      selectedAuto: { ...def.selectedAuto, ...(parsed.selectedAuto || {}) },
      upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) },
      vehicleState: { ...def.vehicleState, ...(parsed.vehicleState || {}) },
      settings: { ...def.settings, ...(parsed.settings || {}) },
      missionHistory: Array.isArray(parsed.missionHistory) ? parsed.missionHistory.slice(0, 40) : [],
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues on restricted WebViews
  }
}

export function resetSaveData() {
  const fresh = createDefaultSave();
  persistSave(fresh);
  return fresh;
}
