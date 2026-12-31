// Configurable game data for Meter Down Mumbai (Open-World Auto Driver)
// NOTE: Stylised Mumbai-inspired road grid — relative coastal/suburban layout, not 1:1 GPS streets.

export const GRID_COORDS = [-640, -320, 0, 320, 640];
export const ROAD_STEP = 320;
export const ROAD_WIDTH = 24;
export const HALF_ROAD = ROAD_WIDTH / 2;
export const LANE_OFFSET = 5.4; // Indian left-hand traffic lane centers inside 24m avenue
export const WORLD_BOUND = 696;

// Configurable Mumbai fare meter rules (no hardcoded fares scattered in game code)
export const FARE_RULES = {
  baseFare: 23, // First 150m in game scale ("minimum fare ₹23")
  baseDistMeters: 120,
  ratePerMeter: 0.24, // Scales nicely to ~₹60–₹350 realistic-feeling game trips
  waitingRatePerSec: 1.0, // Waiting charge when stopped with meter ON (capped)
  waitingMaxCharge: 40,
  nightSurchargeMult: 1.25, // 23:00–05:00
  rainBonusMult: 1.15, // Monsoon weather surcharge
  fuelCostPerPercent: 1.05,
  repairCostPerPercent: 1.25,
  missionTypeMult: {
    short: 1.0,
    long: 1.2,
    station: 1.1,
    market: 1.08,
    airport: 1.35,
    tourist: 1.25,
    night: 1.25,
    rain: 1.2,
  },
};

// All 20 Connected Mumbai Locations (9 original preserved + 11 expansion areas)
export const LOCATIONS = [
  // Original 9
  { id: 'andheri', name: 'Andheri', marathi: 'अंधेरी', hindi: 'अंधेरी', x: -640, z: -640, color: '#38bdf8', desc: 'Western Express hub & Metro flyover viaduct.' },
  { id: 'ghatkopar', name: 'Ghatkopar', marathi: 'घाटकोपर', hindi: 'घाटकोपर', x: 640, z: -320, color: '#a78bfa', desc: 'Elevated Metro corridor & bustling residential towers.' },
  { id: 'bandra', name: 'Bandra', marathi: 'वांद्रे', hindi: 'बांद्रा', x: -640, z: 0, color: '#f472b6', desc: 'Bandstand promenade, cafes & Linking Road market.' },
  { id: 'dadar', name: 'Dadar', marathi: 'दादर', hindi: 'दादर', x: 0, z: 0, color: '#facc15', desc: 'Iconic TT Circle intersection & flower bazaar.' },
  { id: 'kurla', name: 'Kurla', marathi: 'कुर्ला', hindi: 'कुर्ला', x: 320, z: -320, color: '#fb923c', desc: 'Railway station plaza & bustling commercial lanes.' },
  { id: 'sealink', name: 'Bandra-Worli Sea Link', marathi: 'सी लिंक', hindi: 'सी लिंक', x: -640, z: 160, color: '#2dd4bf', desc: 'Cable-stayed suspension bridge along the west coast.' },
  { id: 'marine_drive', name: 'Marine Drive', marathi: 'मरीन ड्राइव्ह', hindi: 'मरीन ड्राइव', x: -640, z: 640, color: '#60a5fa', desc: "Queen's Necklace seawall, Art Deco row & sunset lamps." },
  { id: 'cst', name: 'CSMT', marathi: 'छत्रपती शिवाजी', hindi: 'सीएसएमटी', x: 0, z: 640, color: '#f59e0b', desc: 'Heritage Gothic domed railway terminus landmark.' },
  { id: 'gateway', name: 'Gateway of India', marathi: 'गेटवे ऑफ इंडिया', hindi: 'गेटवे ऑफ इंडिया', x: 640, z: 640, color: '#34d399', desc: 'Monumental Indo-Saracenic arch by Apollo Bunder.' },

  // 11 Expansion Areas
  { id: 'powai', name: 'Powai', marathi: 'पवई', hindi: 'पवई', x: 320, z: -640, color: '#22d3ee', desc: 'Powai lakefront towers & Hiranandani avenue.' },
  { id: 'vikhroli', name: 'Vikhroli', marathi: 'विक्रोळी', hindi: 'विक्रोली', x: 640, z: -640, color: '#818cf8', desc: 'Eastern Express business park & greenery.' },
  { id: 'sion', name: 'Sion', marathi: 'सायन', hindi: 'सायन', x: 0, z: -320, color: '#fbbf24', desc: 'Sion circle flyover connecting central & harbour lines.' },
  { id: 'chembur', name: 'Chembur', marathi: 'चेंबूर', hindi: 'चेंबूर', x: 640, z: 0, color: '#f97316', desc: 'Eastern suburb avenue & Diamond Garden market.' },
  { id: 'santacruz', name: 'Santacruz', marathi: 'सांताक्रूझ', hindi: 'सांताक्रुज़', x: -320, z: -320, color: '#38bdf8', desc: 'Airport terminal approach & Western Express highway.' },
  { id: 'juhu', name: 'Juhu', marathi: 'जुहू', hindi: 'जुहू', x: -640, z: -320, color: '#fcd34d', desc: 'Coastal palm boulevard & Juhu Chowpatty beach road.' },
  { id: 'worli', name: 'Worli', marathi: 'वरळी', hindi: 'वरली', x: -640, z: 320, color: '#14b8a6', desc: 'Worli Sea Face promenade & Sea Link landing.' },
  { id: 'lower_parel', name: 'Lower Parel', marathi: 'लोअर परळ', hindi: 'लोअर परेल', x: -320, z: 320, color: '#c084fc', desc: 'Mill district high-rises & office avenues.' },
  { id: 'fort', name: 'Fort', marathi: 'फोर्ट', hindi: 'फोर्ट', x: -320, z: 640, color: '#f59e0b', desc: 'Flora Fountain heritage buildings & business square.' },
  { id: 'colaba', name: 'Colaba', marathi: 'कुलाबा', hindi: 'कोलाबा', x: 320, z: 640, color: '#fb7185', desc: 'Colaba Causeway shopping arcade & seaside cafes.' },
  { id: 'bkc', name: 'BKC', marathi: 'बीकेसी', hindi: 'बीकेसी', x: -320, z: 0, color: '#60a5fa', desc: 'Modern Bandra-Kurla Complex glass financial hub.' },
];

// Roadside Passenger Pickup / Drop Stands (all strictly beside connected grid roads!)
export const PICKUP_SPOTS = [
  { id: 'p_dadar', locationId: 'dadar', label: 'Dadar Flower Market', kind: 'market', x: 11.2, z: -48 },
  { id: 'p_dadar_tt', locationId: 'dadar', label: 'Dadar TT Circle Stand', kind: 'station', x: -11.2, z: 48 },
  { id: 'p_bandra', locationId: 'bandra', label: 'Bandra Station West', kind: 'station', x: -592, z: -11.2 },
  { id: 'p_bkc', locationId: 'bkc', label: 'BKC Diamond Plaza', kind: 'short', x: -272, z: 11.2 },
  { id: 'p_andheri', locationId: 'andheri', label: 'Andheri Metro Gate', kind: 'station', x: -592, z: -628.8 },
  { id: 'p_juhu', locationId: 'juhu', label: 'Juhu Beach Chowpatty', kind: 'tourist', x: -628.8, z: -272 },
  { id: 'p_santacruz', locationId: 'santacruz', label: 'Santacruz Airport Gate', kind: 'airport', x: -272, z: -308.8 },
  { id: 'p_sion', locationId: 'sion', label: 'Sion Circle Flyover', kind: 'station', x: 48, z: -308.8 },
  { id: 'p_kurla', locationId: 'kurla', label: 'Kurla Railway Plaza', kind: 'station', x: 308.8, z: -272 },
  { id: 'p_powai', locationId: 'powai', label: 'Powai Lake Promenade', kind: 'tourist', x: 272, z: -628.8 },
  { id: 'p_vikhroli', locationId: 'vikhroli', label: 'Vikhroli Tech Park', kind: 'long', x: 592, z: -628.8 },
  { id: 'p_ghatkopar', locationId: 'ghatkopar', label: 'Ghatkopar Metro Depot', kind: 'station', x: 592, z: -308.8 },
  { id: 'p_chembur', locationId: 'chembur', label: 'Chembur Diamond Market', kind: 'market', x: 628.8, z: -48 },
  { id: 'p_sealink', locationId: 'sealink', label: 'Sea Link Toll Stand', kind: 'tourist', x: -628.8, z: 205 },
  { id: 'p_worli', locationId: 'worli', label: 'Worli Sea Face', kind: 'tourist', x: -592, z: 308.8 },
  { id: 'p_parel', locationId: 'lower_parel', label: 'Lower Parel Mill Gate', kind: 'short', x: -272, z: 308.8 },
  { id: 'p_marine', locationId: 'marine_drive', label: 'Marine Drive Promenade', kind: 'tourist', x: -592, z: 628.8 },
  { id: 'p_fort', locationId: 'fort', label: 'Flora Fountain Square', kind: 'market', x: -272, z: 628.8 },
  { id: 'p_cst', locationId: 'cst', label: 'CSMT Heritage Gate', kind: 'station', x: 48, z: 628.8 },
  { id: 'p_colaba', locationId: 'colaba', label: 'Colaba Causeway Arcade', kind: 'market', x: 272, z: 628.8 },
  { id: 'p_gateway', locationId: 'gateway', label: 'Gateway Jetty Stand', kind: 'tourist', x: 592, z: 628.8 },
];

// Dedicated Auto-Rickshaw Stands (for picking up fresh rides in-world)
export const AUTO_STANDS = [
  { id: 'st_dadar', name: 'Dadar Auto Stand', x: -34, z: -34, radius: 14 },
  { id: 'st_bandra', name: 'Bandra Auto Stand', x: -606, z: -34, radius: 14 },
  { id: 'st_andheri', name: 'Andheri Auto Stand', x: -606, z: -606, radius: 14 },
  { id: 'st_santacruz', name: 'Airport Auto Stand', x: -286, z: -286, radius: 14 },
  { id: 'st_kurla', name: 'Kurla Auto Stand', x: 286, z: -286, radius: 14 },
  { id: 'st_cst', name: 'CSMT Auto Stand', x: -34, z: 606, radius: 14 },
];

// 6 Fuel & CNG Stations across expanded Mumbai
export const FUEL_STATIONS = [
  { id: 'f_dadar', name: 'Dadar CNG & Petrol', x: 34, z: 34, radius: 15 },
  { id: 'f_andheri', name: 'Andheri HP Fuel Bay', x: -606, z: -570, radius: 15 },
  { id: 'f_powai', name: 'Powai CNG Station', x: 286, z: -606, radius: 15 },
  { id: 'f_kurla', name: 'Kurla IndianOil Stop', x: 354, z: -286, radius: 15 },
  { id: 'f_chembur', name: 'Chembur Bharat Gas', x: 606, z: 34, radius: 15 },
  { id: 'f_marine', name: 'Nariman Point CNG', x: -606, z: 606, radius: 15 },
];

// 3 Garage / Service Bays across expanded Mumbai
export const GARAGE_SPOTS = [
  { id: 'g_bandra', name: 'Bandra Auto Works', x: -606, z: 34, radius: 15 },
  { id: 'g_ghatkopar', name: 'Ghatkopar Service Bay', x: 606, z: -286, radius: 15 },
  { id: 'g_parel', name: 'Lower Parel Motors', x: -286, z: 286, radius: 15 },
];

// Upgrade Catalog (preserves all 6 original IDs so existing saves migrate cleanly!)
export const UPGRADE_CATALOG = [
  { id: 'engine', name: 'Engine Tune', desc: 'Higher top speed & brisk pickup', maxLevel: 5, baseCost: 180, costStep: 160 },
  { id: 'brakes', name: 'Drum Brakes', desc: 'Shorter stopping distance & sharper handbrake', maxLevel: 5, baseCost: 140, costStep: 130 },
  { id: 'handling', name: 'Steering Fork', desc: 'More responsive cornering & stability', maxLevel: 5, baseCost: 150, costStep: 140 },
  { id: 'suspension', name: 'Coil Suspension', desc: 'Smoother ride over bumps & curbs', maxLevel: 5, baseCost: 160, costStep: 145 },
  { id: 'fuel', name: 'CNG / Fuel Tank', desc: 'Larger capacity & better mileage', maxLevel: 5, baseCost: 150, costStep: 135 },
  { id: 'armor', name: 'Bumper Guard', desc: 'Reduces collision damage & repair cost', maxLevel: 5, baseCost: 170, costStep: 150 },
];

// Full Auto Customisation (body, canopy, seat design, headlights, wheels, horns)
export const CUSTOMIZATION = {
  bodyColors: [
    { id: 'kaali', name: 'Classic Kaali-Peeli', lower: 0x111317, upper: 0xf5b700, cost: 0 },
    { id: 'suburb', name: 'Suburban Emerald', lower: 0x0f5132, upper: 0xfacc15, cost: 250 },
    { id: 'navy', name: 'Colaba Navy', lower: 0x1e3a8a, upper: 0xfbbf24, cost: 320 },
    { id: 'maroon', name: 'Express Maroon', lower: 0x7f1d1d, upper: 0xfde047, cost: 380 },
    { id: 'matte', name: 'Midnight Stealth', lower: 0x1f2937, upper: 0xf97316, cost: 450 },
  ],
  canopyColors: [
    { id: 'rexine', name: 'Black Rexine', color: 0x17191d, piping: 0xf4f4f0, cost: 0 },
    { id: 'yellow', name: 'Classic Yellow Top', color: 0xf5b700, piping: 0x181c20, cost: 160 },
    { id: 'cream', name: 'Ivory Heritage', color: 0xe7dec8, piping: 0x78350f, cost: 220 },
    { id: 'teal', name: 'Sea Link Teal', color: 0x0d5c63, piping: 0xfff8e7, cost: 260 },
  ],
  seatDesigns: [
    { id: 'brown', name: 'Brown Vinyl', color: 0x4a2e22, cost: 0 },
    { id: 'maroon_seat', name: 'Maroon Quilted', color: 0x6b1d2f, cost: 120 },
    { id: 'sport_seat', name: 'Sport Charcoal', color: 0x26292e, cost: 150 },
    { id: 'teal_seat', name: 'Sea Teal Cushion', color: 0x115e59, cost: 180 },
  ],
  wheels: [
    { id: 'steel', name: 'Steel Dish', rimColor: 0xd4d8de, metalness: 0.72, cost: 0 },
    { id: 'chrome', name: 'Chrome Retro', rimColor: 0xf1f5f9, metalness: 0.94, cost: 180 },
    { id: 'gold_rim', name: 'Gold Alloy', rimColor: 0xfacc15, metalness: 0.85, cost: 260 },
    { id: 'black_rim', name: 'Black Sport', rimColor: 0x1f2937, metalness: 0.55, cost: 220 },
  ],
  headlights: [
    { id: 'halogen', name: 'Warm Halogen', color: 0xfff3c4, cost: 0 },
    { id: 'led', name: 'Ice White LED', color: 0xe0f2fe, cost: 180 },
    { id: 'golden', name: 'Monsoon Yellow Fog', color: 0xfde047, cost: 200 },
  ],
  horns: [
    { id: 'classic', name: 'Dual-Tone Pee-Poo', cost: 0 },
    { id: 'musical', name: 'Mumbai Musical Horn', cost: 200 },
  ],
};

export const PASSENGER_NAMES = [
  'Aarav', 'Priya', 'Rohan', 'Sneha', 'Vikram', 'Neha',
  'Siddharth', 'Ananya', 'Kabir', 'Pooja', 'Amit', 'Kavita',
  'Imran', 'Meera', 'Farhan', 'Tanvi', 'Nikhil', 'Ritu',
  'Suresh', 'Deepa', 'Rajesh', 'Komal',
];

export const PASSENGER_SHIRTS = [
  0xe11d48, 0x2563eb, 0x059669, 0xd97706, 0x7c3aed, 0x0d9488, 0xdb2777, 0xf97316,
];

// Three balanced graphics presets: LOW, MEDIUM, and HIGH
export const GRAPHICS_PRESETS = {
  LOW: {
    id: 'LOW',
    label: 'LOW',
    pixelRatio: 1.0,
    minPixelRatio: 0.72,
    shadows: false,
    shadowSize: 512,
    viewDistance: 290,
    midLodDistance: 460,
    trafficCount: 16,
    pedCount: 10,
    rainCount: 240,
    envReflections: false,
    targetFps: 30,
  },
  MEDIUM: {
    id: 'MEDIUM',
    label: 'MEDIUM',
    pixelRatio: 1.35,
    minPixelRatio: 0.85,
    shadows: true,
    shadowSize: 1024,
    viewDistance: 430,
    midLodDistance: 680,
    trafficCount: 28,
    pedCount: 20,
    rainCount: 560,
    envReflections: true,
    targetFps: 35,
  },
  HIGH: {
    id: 'HIGH',
    label: 'HIGH',
    pixelRatio: 1.75,
    minPixelRatio: 1.0,
    shadows: true,
    shadowSize: 2048,
    viewDistance: 620,
    midLodDistance: 900,
    trafficCount: 36,
    pedCount: 24,
    rainCount: 620,
    envReflections: true,
    targetFps: 45,
  },
};

export function detectDefaultGraphics() {
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  if (isMobile && (mem <= 3 || cores <= 4)) return 'LOW';
  if (!isMobile && mem >= 6 && cores >= 6) return 'HIGH';
  if (isMobile && mem >= 6 && cores >= 8) return 'HIGH';
  return 'MEDIUM';
}

// 4 Closed-Loop Mumbai Racing Circuits built directly on the existing 5x5 arterial road grid (zero extra map download!)
export const RACE_CIRCUITS = [
  {
    id: 'dadar_loop',
    name: 'Dadar Circuit',
    desc: 'Fast central loop via Dadar, Sion, Kurla & Chembur',
    laps: 2,
    startTimeBonus: 28,
    rewardBase: 180,
    waypoints: [
      { x: 0, z: 0 },
      { x: 0, z: -320 },
      { x: 320, z: -320 },
      { x: 640, z: -320 },
      { x: 640, z: 0 },
      { x: 320, z: 0 },
    ],
  },
  {
    id: 'sealink_run',
    name: 'Coastal Sea Link Run',
    desc: 'Marine Drive to Bandra, Worli & Fort along the sea',
    laps: 2,
    startTimeBonus: 32,
    rewardBase: 260,
    waypoints: [
      { x: -640, z: 640 },
      { x: -640, z: 320 },
      { x: -640, z: 0 },
      { x: -320, z: 0 },
      { x: -320, z: 320 },
      { x: -320, z: 640 },
    ],
  },
  {
    id: 'suburban_express',
    name: 'Suburban Express',
    desc: 'High-speed Andheri, Santacruz, Powai & Ghatkopar dash',
    laps: 2,
    startTimeBonus: 34,
    rewardBase: 300,
    waypoints: [
      { x: -640, z: -320 },
      { x: -640, z: -640 },
      { x: -320, z: -640 },
      { x: 320, z: -640 },
      { x: 320, z: -320 },
      { x: -320, z: -320 },
    ],
  },
  {
    id: 'heritage_gp',
    name: 'South Mumbai Heritage GP',
    desc: 'Colaba, Gateway of India, CSMT & Fort grand prix',
    laps: 2,
    startTimeBonus: 32,
    rewardBase: 340,
    waypoints: [
      { x: 0, z: 640 },
      { x: 320, z: 640 },
      { x: 640, z: 640 },
      { x: 640, z: 320 },
      { x: 320, z: 320 },
      { x: 0, z: 320 },
    ],
  },
];

export const AI_RACING_DIFFICULTY = {
  easy: { id: 'easy', label: 'Easy', speedMult: 0.78, accelMult: 0.82 },
  normal: { id: 'normal', label: 'Normal', speedMult: 0.92, accelMult: 0.95 },
  hard: { id: 'hard', label: 'Hard', speedMult: 1.05, accelMult: 1.08 },
};

export const AI_RACING_LIVERIES = [
  { name: 'Emerald Express', lower: 0x065f46, upper: 0xfacc15 },
  { name: 'Cobalt Flash', lower: 0x1e40af, upper: 0xfbbf24 },
  { name: 'Crimson Jet', lower: 0x991b1b, upper: 0xfde047 },
  { name: 'Saffron Storm', lower: 0xc2410c, upper: 0xfef08a },
  { name: 'Violet Rocket', lower: 0x5b21b6, upper: 0xfacc15 },
];
