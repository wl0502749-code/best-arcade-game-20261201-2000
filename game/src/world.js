// LUMEN DRIFT world: every entity, wave and rule.
// The ship collects embers (combo multiplies their value), dodges void shards
// (one hit costs a life and breaks the combo), and survives escalating waves.
// Bright embers drift close to shards on purpose: the best points sit nearest the danger.

import { ARENA, SHIP, EMBER, SHARD, WAVE, COMBO, POWERUP } from './config.js';
import { makeSeededRandom, randomInRange, randomPick, randomAngle } from './random.js';

export function createWorld(seed) {
  const random = makeSeededRandom(seed);
  const world = {
    random,
    time: 0,
    state: 'title', // title | playing | gameover
    score: 0,
    bestScore: 0,
    lives: WAVE.livesStart,
    wave: 1,
    combo: 0, // chained embers since the last hit
    comboTimer: 0,
    multiplier: 1,
    nextLifeAt: 1500, // score milestone that earns an extra life (max 5 lives)
    embersCollected: 0,
    shardsDodged: 0,
    waveTimer: 0, // counts down the breather between waves
    waveBannerTimer: 0,
    emberSpawnTimer: 0,
    shardSpawnTimer: 0,
    shardsRemaining: 0, // shards still to spawn this wave; the wave clears when none are left
    stormActive: false,
    shake: 0, // screen shake magnitude, decays
    flash: 0, // red damage flash, decays
    slowTimer: 0,
    shieldTimer: 0,
    magnetTimer: 0,
    ship: null,
    embers: [],
    shards: [],
    powerups: [],
    particles: [],
    floaters: [], // floating score text
    stars: [],
    message: '', // centre-screen announcement, e.g. SHARD STRIKE
    messageTimer: 0,
    causeOfDeath: '', // shown on the game-over screen
    finalScore: 0,
    finalWave: 1,
  };
  buildStarfield(world);
  resetShip(world);
  return world;
}

function buildStarfield(world) {
  for (let i = 0; i < 110; i++) {
    world.stars.push({
      x: world.random() * ARENA.width,
      y: world.random() * ARENA.height,
      size: randomInRange(world.random, 0.6, 2.2),
      depth: randomInRange(world.random, 0.2, 1), // parallax depth
      twinkle: randomInRange(world.random, 0, Math.PI * 2),
    });
  }
}

export function resetShip(world) {
  world.ship = {
    x: ARENA.width / 2,
    y: ARENA.height * 0.62,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    trail: [],
    invulnerableTimer: 0,
  };
}

export function startGame(world) {
  world.state = 'playing';
  world.score = 0;
  world.lives = WAVE.livesStart;
  world.wave = 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.nextLifeAt = 1500;
  world.embersCollected = 0;
  world.shardsDodged = 0;
  world.embers = [];
  world.shards = [];
  world.powerups = [];
  world.particles = [];
  world.floaters = [];
  world.slowTimer = 0;
  world.shieldTimer = 0;
  world.magnetTimer = 0;
  world.shake = 0;
  world.flash = 0;
  world.causeOfDeath = '';
  resetShip(world);
  startWave(world, 1);
}

export function startWave(world, waveNumber) {
  world.wave = waveNumber;
  world.waveTimer = WAVE.breatherSeconds;
  world.waveBannerTimer = 2.2;
  world.stormActive = waveNumber % SHARD.stormEveryWave === 0;
  // A wave has a finite shard quota: seed part of it now, spawn the rest over time.
  const quota = 8 + waveNumber * 2;
  const seeded = Math.min(WAVE.shardsPerWave + Math.min(waveNumber, 6), quota);
  for (let i = 0; i < seeded; i++) {
    spawnShard(world, true);
  }
  world.shardsRemaining = quota - seeded;
  // Breather bonus: a rain of embers to grab while the wave warms up.
  for (let i = 0; i < 5; i++) spawnEmber(world, false);
}

function shardSpeedForWave(world) {
  const growth = 1 + (world.wave - 1) * WAVE.speedGrowth;
  return {
    min: SHARD.minSpeed * growth,
    max: SHARD.maxSpeed * growth,
  };
}

function spawnShard(world, fromEdge) {
  const speed = shardSpeedForWave(world);
  const angle = randomAngle(world.random);
  let x;
  let y;
  if (fromEdge) {
    // Enter from a random edge, aimed roughly across the arena.
    const edge = Math.floor(world.random() * 4);
    if (edge === 0) { x = -30; y = world.random() * ARENA.height; }
    else if (edge === 1) { x = ARENA.width + 30; y = world.random() * ARENA.height; }
    else if (edge === 2) { x = world.random() * ARENA.width; y = -30; }
    else { x = world.random() * ARENA.width; y = ARENA.height + 30; }
  } else {
    x = world.random() * ARENA.width;
    y = -30;
  }
  const targetAngle = Math.atan2(ARENA.height / 2 - y, ARENA.width / 2 - x);
  const drift = randomInRange(world.random, -0.5, 0.5);
  const velocity = randomInRange(world.random, speed.min, speed.max);
  world.shards.push({
    x,
    y,
    vx: Math.cos(targetAngle + drift) * velocity,
    vy: Math.sin(targetAngle + drift) * velocity,
    radius: randomInRange(world.random, SHARD.radius * 0.8, SHARD.radius * 1.25),
    spin: randomInRange(world.random, -2.4, 2.4),
    angle: angle,
    points: 5, // a near miss is worth a little: flying close pays
  });
}

// Place one shard at an exact spot (screenshot scenes use this).
export function spawnShardAt(world, x, y, vx, vy) {
  world.shards.push({
    x,
    y,
    vx,
    vy,
    radius: SHARD.radius,
    spin: randomInRange(world.random, -2, 2),
    angle: world.random() * Math.PI * 2,
    points: 5,
  });
}

function spawnShardStormWall(world) {
  // A wall of shards sweeps across with one gap: readable, dodgeable, dramatic.
  const gapY = randomInRange(world.random, 120, ARENA.height - 120);
  const gapHalf = 95;
  const count = 9;
  for (let i = 0; i < count; i++) {
    const y = 40 + (i * (ARENA.height - 80)) / (count - 1);
    if (Math.abs(y - gapY) < gapHalf) continue;
    world.shards.push({
      x: ARENA.width + 40,
      y,
      vx: -randomInRange(world.random, 150, 190),
      vy: 0,
      radius: SHARD.radius,
      spin: randomInRange(world.random, -2, 2),
      angle: world.random() * Math.PI * 2,
      points: 5,
    });
  }
  addFloater(world, ARENA.width / 2, 200, 'SHARD STORM — FIND THE GAP', '#ff4d6d');
}

export function spawnEmber(world, bright) {
  if (world.embers.length >= EMBER.maxOnField) return;
  // Bright embers spawn near a random shard when one exists: the risk spot.
  let x = randomInRange(world.random, 40, ARENA.width - 40);
  let y = randomInRange(world.random, 70, ARENA.height - 60);
  if (bright && world.shards.length > 0) {
    const shard = randomPick(world.random, world.shards);
    x = shard.x + randomInRange(world.random, -90, 90);
    y = shard.y + randomInRange(world.random, -70, 70);
    x = Math.max(40, Math.min(ARENA.width - 40, x));
    y = Math.max(70, Math.min(ARENA.height - 60, y));
  }
  world.embers.push({
    x,
    y,
    vx: randomInRange(world.random, -EMBER.driftSpeed, EMBER.driftSpeed),
    vy: randomInRange(world.random, -EMBER.driftSpeed, EMBER.driftSpeed),
    radius: bright ? EMBER.brightRadius : EMBER.radius,
    bright,
    pulse: world.random() * Math.PI * 2,
  });
}

// Place one ember at an exact spot (screenshot scenes use this).
export function spawnEmberAt(world, x, y, bright) {
  world.embers.push({
    x,
    y,
    vx: randomInRange(world.random, -EMBER.driftSpeed, EMBER.driftSpeed),
    vy: randomInRange(world.random, -EMBER.driftSpeed, EMBER.driftSpeed),
    radius: bright ? EMBER.brightRadius : EMBER.radius,
    bright,
    pulse: world.random() * Math.PI * 2,
  });
}

function spawnPowerup(world, x, y) {
  const kind = randomPick(world.random, ['shield', 'magnet', 'slow']);
  world.powerups.push({ x, y, kind, radius: 13, vy: 30, pulse: 0 });
}

function burstParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = randomAngle(world.random);
    const velocity = randomInRange(world.random, speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: randomInRange(world.random, 0.4, 0.9),
      maxLife: 0.9,
      size: randomInRange(world.random, 2, 5),
      color,
    });
  }
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

function collectEmber(world, ember, sounds) {
  world.embersCollected++;
  world.combo++;
  world.comboTimer = COMBO.decaySeconds;
  world.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(world.combo / COMBO.stepsPerMultiplier));
  const points = (ember.bright ? EMBER.brightPoints : EMBER.basePoints) * world.multiplier;
  world.score += points;
  // Every 1500 points earns an extra life, up to the 5-heart cap.
  if (world.score >= world.nextLifeAt) {
    world.nextLifeAt += 1500;
    if (world.lives < WAVE.maxLives) {
      world.lives++;
      addFloater(world, world.ship.x, world.ship.y - 44, 'EXTRA LIFE', '#ff8fb0');
      sounds.playPowerup();
    }
  }
  addFloater(world, ember.x, ember.y - 14, `+${points}`, ember.bright ? '#fff3b0' : '#ffd94d');
  burstParticles(world, ember.x, ember.y, ember.bright ? '#fff3b0' : '#ffd94d', ember.bright ? 16 : 8, 160);
  if (ember.bright) {
    sounds.playBrightPickup();
    if (world.random() < POWERUP.dropChance) spawnPowerup(world, ember.x, ember.y);
  } else {
    sounds.playPickup(world.multiplier);
  }
}

function hitByShard(world, shard, sounds) {
  if (world.ship.invulnerableTimer > 0) return;
  if (world.shieldTimer > 0) {
    // The shield eats the hit instead of a life: show it clearly.
    world.shieldTimer = 0;
    world.ship.invulnerableTimer = 1.2;
    world.shake = 10;
    world.flash = 0.35;
    addFloater(world, world.ship.x, world.ship.y - 30, 'SHIELD SAVED YOU', '#4dd8ff');
    burstParticles(world, world.ship.x, world.ship.y, '#4dd8ff', 22, 220);
    sounds.playPowerup();
    return;
  }
  world.lives--;
  world.combo = 0;
  world.multiplier = 1;
  world.comboTimer = 0;
  world.ship.invulnerableTimer = SHIP.invulnerableSeconds;
  world.shake = 16;
  world.flash = 0.8;
  world.message = 'SHARD STRIKE';
  world.messageTimer = 1.2;
  burstParticles(world, world.ship.x, world.ship.y, '#ff2e63', 30, 280);
  sounds.playShardHit();
  if (world.lives <= 0) {
    endGame(world, 'A void shard caught your light.', sounds);
  }
}

function endGame(world, cause, sounds) {
  world.state = 'gameover';
  world.finalScore = world.score;
  world.finalWave = world.wave;
  world.causeOfDeath = cause;
  if (world.score > world.bestScore) world.bestScore = world.score;
  burstParticles(world, world.ship.x, world.ship.y, '#ffe9a8', 46, 340);
  sounds.playGameOver();
}

function applyPowerup(world, powerup, sounds) {
  if (powerup.kind === 'shield') {
    world.shieldTimer = POWERUP.shieldSeconds;
    addFloater(world, powerup.x, powerup.y - 16, 'SHIELD', '#4dd8ff');
  } else if (powerup.kind === 'magnet') {
    world.magnetTimer = POWERUP.magnetSeconds;
    addFloater(world, powerup.x, powerup.y - 16, 'EMBER MAGNET', '#7dffb0');
  } else {
    world.slowTimer = POWERUP.slowSeconds;
    addFloater(world, powerup.x, powerup.y - 16, 'SLOW TIME', '#c9a7ff');
  }
  burstParticles(world, powerup.x, powerup.y, '#ffffff', 12, 140);
  sounds.playPowerup();
}

function distanceBetween(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function steerShip(world, input, dt) {
  const ship = world.ship;
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const length = Math.sqrt(ax * ax + ay * ay);
    ship.vx += (ax / length) * SHIP.accel * dt;
    ship.vy += (ay / length) * SHIP.accel * dt;
  } else if (input.mouseDown && input.mouseSeen) {
    // Hold the mouse to steer the ship toward the pointer.
    const dx = input.mouseX - ship.x;
    const dy = input.mouseY - ship.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > 6) {
      ship.vx = (dx / distance) * SHIP.mouseSteerSpeed;
      ship.vy = (dy / distance) * SHIP.mouseSteerSpeed;
    } else {
      ship.vx *= 0.8;
      ship.vy *= 0.8;
    }
  } else {
    // No input: gentle damping so the ship glides to a stop.
    const damp = Math.max(0, 1 - SHIP.damping * dt);
    ship.vx *= damp;
    ship.vy *= damp;
  }
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(SHIP.radius, Math.min(ARENA.width - SHIP.radius, ship.x));
  ship.y = Math.max(56, Math.min(ARENA.height - SHIP.radius, ship.y));
  if (speed > 20) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.trail.unshift({ x: ship.x, y: ship.y });
  if (ship.trail.length > SHIP.trailLength) ship.trail.pop();
}

// One fixed step of the simulation; dt is real seconds, already time-scaled.
export function updateWorld(world, input, dt, sounds) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
  if (world.messageTimer > 0) world.messageTimer -= dt;
  if (world.waveBannerTimer > 0) world.waveBannerTimer -= dt;

  for (const star of world.stars) star.twinkle += dt * 2;

  // Particles and floating text always animate, even on the title screen.
  updateParticles(world, dt);
  updateFloaters(world, dt);

  if (world.state !== 'playing') return;

  if (world.ship.invulnerableTimer > 0) world.ship.invulnerableTimer -= dt;
  if (world.shieldTimer > 0) world.shieldTimer -= dt;
  if (world.magnetTimer > 0) world.magnetTimer -= dt;
  if (world.slowTimer > 0) world.slowTimer -= dt;

  // Combo fades when the player stops collecting.
  if (world.combo > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }

  const timeScale = world.slowTimer > 0 ? POWERUP.slowFactor : 1;
  const step = dt * timeScale;

  steerShip(world, input, step);

  // Wave breather: no new shards, embers rain in, then the wave opens.
  if (world.waveTimer > 0) {
    world.waveTimer -= step;
    if (world.waveTimer <= 0) {
      sounds.playWaveStart();
      if (world.stormActive) spawnShardStormWall(world);
    }
  } else {
    world.shardSpawnTimer -= step;
    const interval = Math.max(
      SHARD.minSpawnEverySeconds,
      SHARD.spawnEverySeconds - (world.wave - 1) * 0.18,
    );
    if (world.shardSpawnTimer <= 0 && world.shardsRemaining > 0) {
      spawnShard(world, true);
      world.shardsRemaining--;
      world.shardSpawnTimer = interval;
    }
  }

  world.emberSpawnTimer -= step;
  if (world.emberSpawnTimer <= 0) {
    const bright = world.random() < 0.22;
    spawnEmber(world, bright);
    world.emberSpawnTimer = EMBER.spawnEverySeconds;
  }

  updateEmbers(world, step);
  updateShards(world, step, sounds);
  updatePowerups(world, step);

  checkEmberPickups(world, sounds);
  checkShardHits(world, sounds);
  checkPowerupPickups(world, sounds);

  // Wave clears when its whole quota has spawned and every shard has left the arena.
  if (world.waveTimer <= 0 && world.shardsRemaining <= 0 && world.shards.length === 0 && world.state === 'playing') {
    world.score += 25 * world.wave; // wave-clear bonus
    addFloater(world, ARENA.width / 2, ARENA.height / 2 + 70, `WAVE ${world.wave} CLEAR  +${25 * world.wave}`, '#7dffb0');
    startWave(world, world.wave + 1);
  }
}

function updateParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.98;
    p.vy *= 0.98;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
}

function updateFloaters(world, dt) {
  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const f = world.floaters[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
}

function updateEmbers(world, dt) {
  for (let i = world.embers.length - 1; i >= 0; i--) {
    const ember = world.embers[i];
    ember.pulse += dt * 4;
    // Magnet power-up pulls nearby embers toward the ship.
    if (world.magnetTimer > 0) {
      const dx = world.ship.x - ember.x;
      const dy = world.ship.y - ember.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < EMBER.magnetRadius && distance > 1) {
        ember.x += (dx / distance) * 260 * dt;
        ember.y += (dy / distance) * 260 * dt;
        continue;
      }
    }
    ember.x += ember.vx * dt;
    ember.y += ember.vy * dt;
    if (ember.x < 20 || ember.x > ARENA.width - 20) ember.vx *= -1;
    if (ember.y < 64 || ember.y > ARENA.height - 20) ember.vy *= -1;
  }
}

function updateShards(world, dt, sounds) {
  for (let i = world.shards.length - 1; i >= 0; i--) {
    const shard = world.shards[i];
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.angle += shard.spin * dt;
    // A shard that leaves the arena is dodged: a little score, a little relief.
    if (shard.x < -60 || shard.x > ARENA.width + 60 || shard.y < -60 || shard.y > ARENA.height + 60) {
      world.shards.splice(i, 1);
      world.shardsDodged++;
      world.score += shard.points;
    }
  }
}

function updatePowerups(world, dt) {
  for (let i = world.powerups.length - 1; i >= 0; i--) {
    const powerup = world.powerups[i];
    powerup.pulse += dt * 5;
    powerup.y += powerup.vy * dt;
    if (powerup.y > ARENA.height - 20) world.powerups.splice(i, 1);
  }
}

function checkEmberPickups(world, sounds) {
  const ship = world.ship;
  for (let i = world.embers.length - 1; i >= 0; i--) {
    const ember = world.embers[i];
    if (distanceBetween(ship, ember) < SHIP.radius + ember.radius + 4) {
      world.embers.splice(i, 1);
      collectEmber(world, ember, sounds);
    }
  }
}

function checkShardHits(world, sounds) {
  const ship = world.ship;
  for (const shard of world.shards) {
    if (distanceBetween(ship, shard) < SHIP.radius + shard.radius - 4) {
      hitByShard(world, shard, sounds);
      if (world.state !== 'playing') return;
      break; // one hit per frame is enough
    }
  }
}

function checkPowerupPickups(world, sounds) {
  const ship = world.ship;
  for (let i = world.powerups.length - 1; i >= 0; i--) {
    const powerup = world.powerups[i];
    if (distanceBetween(ship, powerup) < SHIP.radius + powerup.radius + 4) {
      world.powerups.splice(i, 1);
      applyPowerup(world, powerup, sounds);
    }
  }
}
