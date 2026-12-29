// Configurable game data for Mumbai Auto Driver 3D (ScriptableObject-equivalent)

export const GRID_COORDS = [-420, 0, 420];
export const ROAD_WIDTH = 24;
export const HALF_ROAD = ROAD_WIDTH / 2;
export const LANE_OFFSET = 5.4; // Right/left lanes inside 24m avenue (Indian left-hand driving!)
export const WORLD_BOUND = 468;

// 9 Connected Mumbai Locations on the open-world grid
export const LOCATIONS = [
  {
    id: 'andheri',
    name: 'Andheri',
    marathi: 'अंधेरी',
    x: -420,
    z: -420,
    color: '#38bdf8',
    desc: 'Commercial hub & Western Express flyover viaduct.',
    unlockCost: 0,
  },
  {
    id: 'ghatkopar',
    name: 'Ghatkopar',
    marathi: 'घाटकोपर',
    x: 420,
    z: -420,
    color: '#a78bfa',
    desc: 'Metro viaduct corridor & bustling residential towers.',
    unlockCost: 0,
  },
  {
    id: 'bandra',
    name: 'Bandra',
    marathi: 'वांद्रे',
    x: -420,
    z: 0,
    color: '#f472b6',
    desc: 'Bandstand promenade, cafes & Linking Road market.',
    unlockCost: 0,
  },
  {
    id: 'dadar',
    name: 'Dadar',
    marathi: 'दादर',
    x: 0,
    z: 0,
    color: '#facc15',
    desc: 'Iconic TT Circle intersection & flower bazaar.',
    unlockCost: 0,
  },
  {
    id: 'kurla',
    name: 'Kurla',
    marathi: 'कुर्ला',
    x: 420,
    z: 0,
    color: '#fb923c',
    desc: 'Railway station plaza, market stalls & Eastern Express.',
    unlockCost: 0,
  },
  {
    id: 'sealink',
    name: 'Bandra-Worli Sea Link',
    marathi: 'सी लिंक',
    x: -420,
    z: 210,
    color: '#2dd4bf',
    desc: 'Cable-stayed suspension bridge over the Arabian Sea.',
    unlockCost: 0,
  },
  {
    id: 'marine_drive',
    name: 'Marine Drive',
    marathi: 'मरीन ड्राइव्ह',
    x: -420,
    z: 420,
    color: '#60a5fa',
    desc: "Queen's Necklace seawall, Art Deco row & sunset lamps.",
    unlockCost: 0,
  },
  {
    id: 'cst',
    name: 'CST / CSMT',
    marathi: 'छत्रपती शिवाजी',
    x: 0,
    z: 420,
    color: '#f59e0b',
    desc: 'Heritage Gothic domed railway terminus landmark.',
    unlockCost: 0,
  },
  {
    id: 'gateway',
    name: 'Gateway of India',
    marathi: 'गेटवे ऑफ इंडिया',
    x: 420,
    z: 420,
    color: '#34d399',
    desc: 'Monumental Indo-Saracenic arch by Apollo Bunder.',
    unlockCost: 0,
  },
];

// Roadside Passenger Pickup Stands (safe offsets near intersections/curbs)
export const PICKUP_SPOTS = [
  { id: 'p_dadar', locationId: 'dadar', label: 'Dadar Flower Market', x: 11.2, z: -48 },
  { id: 'p_bandra', locationId: 'bandra', label: 'Bandra Station West', x: -380, z: -11.2 },
  { id: 'p_andheri', locationId: 'andheri', label: 'Andheri Metro Stop', x: -372, z: -408.8 },
  { id: 'p_ghatkopar', locationId: 'ghatkopar', label: 'Ghatkopar Depot', x: 372, z: -408.8 },
  { id: 'p_kurla', locationId: 'kurla', label: 'Kurla Railway Plaza', x: 408.8, z: -48 },
  { id: 'p_marine', locationId: 'marine_drive', label: 'Marine Drive Promenade', x: -368, z: 408.8 },
  { id: 'p_cst', locationId: 'cst', label: 'CSMT Heritage Gate', x: 48, z: 408.8 },
  { id: 'p_gateway', locationId: 'gateway', label: 'Gateway Jetty Stand', x: 372, z: 408.8 },
  { id: 'p_sealink', locationId: 'sealink', label: 'Sea Link Toll Plaza', x: -408.8, z: 255 },
  { id: 'p_bazaar', locationId: 'dadar', label: 'Dadar TT Circle', x: -11.2, z: 54 },
  { id: 'p_worli', locationId: 'marine_drive', label: 'Worli Sea Face', x: -408.8, z: 365 },
  { id: 'p_lower', locationId: 'cst', label: 'Flora Fountain Fort', x: -48, z: 408.8 },
];

// 4 Fuel & Repair Stations across the city
export const FUEL_STATIONS = [
  { id: 'f_dadar', name: 'Dadar CNG & Petrol', x: 34, z: 34, radius: 14 },
  { id: 'f_andheri', name: 'Andheri HP Fuel Bay', x: -386, z: -386, radius: 14 },
  { id: 'f_kurla', name: 'Kurla IndianOil Stop', x: 386, z: -34, radius: 14 },
  { id: 'f_marine', name: 'Nariman Point CNG', x: -386, z: 386, radius: 14 },
];

// Garage Bays inside the open world
export const GARAGE_SPOTS = [
  { id: 'g_bandra', name: 'Bandra Auto Works', x: -386, z: 34, radius: 14 },
  { id: 'g_ghatkopar', name: 'Ghatkopar Service Bay', x: 386, z: -386, radius: 14 },
];

// Auto-Rickshaw Upgrade Catalog
export const UPGRADE_CATALOG = [
  {
    id: 'engine',
    name: 'Engine Tune',
    desc: 'Higher top speed & brisk pickup',
    maxLevel: 5,
    baseCost: 180,
    costStep: 160,
  },
  {
    id: 'brakes',
    name: 'Drum Brakes',
    desc: 'Shorter stopping distance & sharper handbrake',
    maxLevel: 5,
    baseCost: 140,
    costStep: 130,
  },
  {
    id: 'handling',
    name: 'Steering Fork',
    desc: 'More responsive cornering & stability',
    maxLevel: 5,
    baseCost: 150,
    costStep: 140,
  },
  {
    id: 'suspension',
    name: 'Coil Suspension',
    desc: 'Smoother ride over bumps & curbs',
    maxLevel: 5,
    baseCost: 160,
    costStep: 145,
  },
  {
    id: 'fuel',
    name: 'CNG / Fuel Tank',
    desc: 'Larger capacity & better mileage',
    maxLevel: 5,
    baseCost: 150,
    costStep: 135,
  },
  {
    id: 'armor',
    name: 'Bumper Guard',
    desc: 'Reduces collision damage & repair cost',
    maxLevel: 5,
    baseCost: 170,
    costStep: 150,
  },
];

// Auto Variants / Visual Customisation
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

// Passenger names & mission pool templates
export const PASSENGER_NAMES = [
  'Aarav', 'Priya', 'Rohan', 'Sneha', 'Vikram', 'Neha',
  'Siddharth', 'Ananya', 'Kabir', 'Pooja', 'Amit', 'Kavita',
  'Imran', 'Meera', 'Farhan', 'Tanvi', 'Nikhil', 'Ritu',
];

export const PASSENGER_SHIRTS = [
  0xe11d48, 0x2563eb, 0x059669, 0xd97706, 0x7c3aed, 0x0d9488, 0xdb2777, 0xf97316,
];

export const GRAPHICS_PRESETS = {
  LOW: {
    id: 'LOW',
    label: 'LOW',
    pixelRatio: 1.0,
    shadows: false,
    shadowSize: 512,
    viewDistance: 280,
    trafficCount: 16,
    pedCount: 10,
    rainCount: 300,
    envReflections: false,
    motionBlur: false,
  },
  MEDIUM: {
    id: 'MEDIUM',
    label: 'MEDIUM',
    pixelRatio: 1.4,
    shadows: true,
    shadowSize: 1024,
    viewDistance: 440,
    trafficCount: 28,
    pedCount: 18,
    rainCount: 650,
    envReflections: true,
    motionBlur: false,
  },
  HIGH: {
    id: 'HIGH',
    label: 'HIGH',
    pixelRatio: 2.0,
    shadows: true,
    shadowSize: 2048,
    viewDistance: 620,
    trafficCount: 38,
    pedCount: 24,
    rainCount: 1050,
    envReflections: true,
    motionBlur: true,
  },
};

export function detectDefaultGraphics() {
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
  if (isMobile && (mem <= 3 || cores <= 4)) return 'LOW';
  if (isMobile || mem <= 4) return 'MEDIUM';
  return 'HIGH';
}
