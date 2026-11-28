// Gobble Dash — every tuning number and colour in one place.
//
// The playfield is a fixed 1280x720 logical area. The renderer scales it to
// fit the window, so no rule below depends on the screen size. Distances are
// in metres: the world scrolls in pixels, and METRES_PER_PIXEL turns scroll
// into the distance the HUD shows.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

export const STEP = 1 / 60;

export const METRES_PER_PIXEL = 1 / 24;

// The turkey runs from the farmyard, through the barn, into the kitchen, and
// out to the forest gate. Each stage starts at a distance in metres.
export const STAGES = [
  { name: 'Farmyard', start: 0, scroll: 250, spawnGap: 1.15 },
  { name: 'Barn', start: 400, scroll: 295, spawnGap: 0.95 },
  { name: 'Kitchen', start: 900, scroll: 340, spawnGap: 0.8 },
];
export const ESCAPE_DISTANCE = 1400;
export const STAGE_BONUS = 150;

export const TURKEY = {
  width: 64,
  height: 56,
  runSpeed: 430,
  jumpVelocity: 950,
  gravity: 2000,
  slideTime: 1.6,
  slideCooldown: 0.25,
  dashSpeed: 340,
  dashTime: 0.35,
  dashCooldown: 3.5,
  dashGapGain: 70,
  minX: 240,
  maxX: 760,
};

// How far behind the turkey the farmer runs, in pixels. A hit or a stumble
// shrinks the gap; corn, a dash and a good hiding place grow it again.
// The farmer catches the turkey when the gap reaches zero.
export const FARMER = {
  startGap: 430,
  maxGap: 560,
  dangerGap: 220,
  hitGapLoss: 100,
  stumbleGapLoss: 60,
  cornGapGain: 10,
  featherGapGain: 40,
  hideGapGain: 170,
  dodgeGapGain: 4,
  driftPerSecond: 1.2,
  searchSeconds: 1.4,
};

export const LIVES = 3;
export const SCORE = { corn: 10, feather: 50, metre: 1 };

// Obstacles are spawned by stage. `kind` decides how the turkey beats one:
// jump it, slide under it, or (for a falling knife) get out of its way.
export const OBSTACLES = {
  fence: { width: 26, height: 48, beat: 'jump' },
  hayBale: { width: 64, height: 62, beat: 'jump' },
  pitchfork: { width: 30, height: 58, beat: 'jump' },
  oven: { width: 110, height: 84, beat: 'jump' },
  rollingPin: { width: 66, height: 26, beat: 'jump', rolls: true },
  beam: { width: 90, height: 34, beat: 'slide', hangY: 40 },
  hangingPan: { width: 54, height: 44, beat: 'slide', hangY: 36 },
  puddle: { width: 90, height: 10, beat: 'stumble' },
  haystack: { width: 110, height: 96, beat: 'hide' },
  knife: { width: 26, height: 62, beat: 'dodge' },
};

export const PICKUPS = {
  corn: { size: 26, points: 10 },
  feather: { size: 30, points: 50 },
  pie: { size: 30, points: 0 },
};

// How often each stage spawns things, in seconds between spawns (with jitter).
export const SPAWN = {
  obstacleEvery: [1.6, 1.45, 1.25],
  obstacleJitter: 0.55,
  cornEvery: 1.1,
  cornJitter: 0.7,
  knifeEvery: 2.6,
  knifeJitter: 1.0,
  featherChance: 0.05,
  pieChance: 0.02,
  haystackEvery: 9,
};

export const PALETTE = {
  // Autumn dusk: the farmyard at golden hour.
  skyTop: '#f7b267',
  skyMid: '#e07a5f',
  skyLow: '#7d4e68',
  sun: '#ffd97a',
  cloud: '#ffe8c2',
  hillFar: '#8a6d4b',
  hillNear: '#6b4f35',
  grass: '#7a9a4d',
  grassDark: '#5d7a38',
  ground: '#a9805a',
  groundDark: '#8a6a45',
  barnWood: '#7a4a26',
  barnWoodDark: '#5d3419',
  barnRoof: '#a33b2e',
  tile: '#e8dcc8',
  tileDark: '#cbb99a',
  kitchenWall: '#f2e3c6',
  oven: '#4a4a52',
  ovenFire: '#ff9f1c',
  knifeBlade: '#d7dce3',
  knifeHandle: '#6b4226',
  turkeyBody: '#8a5a2e',
  turkeyBelly: '#c98d4b',
  turkeyTail: ['#b4552d', '#d2691e', '#e8a33c', '#a03d20'],
  turkeyHead: '#d9c7a7',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a541',
  turkeyLeg: '#e07b39',
  farmerShirt: '#3e6b8e',
  farmerOveralls: '#33506b',
  farmerSkin: '#e8b88a',
  farmerHat: '#d9b36c',
  farmerHatBand: '#7a4a26',
  corn: '#f2c94c',
  cornHusk: '#7a9a4d',
  feather: '#ffd97a',
  pie: '#e07a5f',
  hudPanel: 'rgba(30, 18, 10, 0.72)',
  hudText: '#fff3d6',
  hudDanger: '#ff5d4d',
  heart: '#ff5d6c',
  heartEmpty: 'rgba(255, 255, 255, 0.25)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const BEST_KEY = 'gobble-dash.best';
