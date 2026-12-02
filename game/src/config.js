// LUMEN DRIFT — tuning constants and palette.
// One place for every number a designer would tweak: arena size, ship feel,
// ember values, shard pressure per wave, and the neon palette.

export const ARENA = {
  width: 960,
  height: 600,
};

export const SHIP = {
  radius: 14,
  accel: 1500, // px/s^2 while a direction key is held
  maxSpeed: 340, // px/s
  damping: 3.2, // velocity decay per second with no input
  mouseSteerSpeed: 460, // px/s toward the pointer while the mouse is down
  trailLength: 22,
  invulnerableSeconds: 2.0, // after a shard strike
};

export const EMBER = {
  radius: 9,
  brightRadius: 13,
  basePoints: 10,
  brightPoints: 50, // bright embers drift near shards: risk pays
  driftSpeed: 26,
  spawnEverySeconds: 0.9, // baseline; waves tighten it a little
  maxOnField: 14,
  magnetRadius: 170,
};

export const SHARD = {
  radius: 16,
  minSpeed: 70,
  maxSpeed: 150,
  spawnEverySeconds: 2.4, // wave 1; shrinks as waves rise
  minSpawnEverySeconds: 0.7,
  stormEveryWave: 5, // every 5th wave a shard wall sweeps through
};

export const WAVE = {
  breatherSeconds: 2.5, // calm gap between waves, bonus embers rain in
  shardsPerWave: 3, // extra shards seeded when a wave starts
  speedGrowth: 0.09, // +9% shard speed per wave
  livesStart: 3,
  maxLives: 5,
};

export const COMBO = {
  maxMultiplier: 8,
  stepsPerMultiplier: 4, // every 4 chained embers raises the multiplier by 1
  decaySeconds: 6, // combo fades if no ember is collected in this long
};

export const POWERUP = {
  dropChance: 0.16, // a collected bright ember may drop one of these
  shieldSeconds: 12,
  magnetSeconds: 10,
  slowSeconds: 6,
  slowFactor: 0.45,
};

export const PALETTE = {
  backgroundTop: '#0a0a24',
  backgroundBottom: '#020208',
  nebulaA: 'rgba(88, 60, 220, 0.20)',
  nebulaB: 'rgba(20, 140, 180, 0.16)',
  nebulaC: 'rgba(220, 60, 140, 0.12)',
  star: '#cdd6ff',
  ship: '#ffe9a8',
  shipGlow: '#ffb347',
  trail: 'rgba(255, 179, 71, 0.55)',
  ember: '#ffd94d',
  emberGlow: '#ffae00',
  brightEmber: '#fff3b0',
  shard: '#b388ff',
  shardCore: '#e9dcff',
  shardGlow: '#ff2e63',
  shield: '#4dd8ff',
  magnet: '#7dffb0',
  slow: '#c9a7ff',
  hudText: '#f4f6ff',
  hudDim: '#9aa3c7',
  danger: '#ff4d6d',
  gold: '#ffd94d',
};
