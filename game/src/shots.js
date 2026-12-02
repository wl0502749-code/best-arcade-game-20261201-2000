// Deterministic screenshot scenes for `?shot=start|play|end&seed=N`.
// Each scene builds the same frame from the same seed, so a screenshot is a
// real render of the game's own code, not a mock-up. The game never reads
// these query values during normal play.

import { ARENA } from './config.js';
import { startGame, startWave, spawnEmber, spawnEmberAt, spawnShardAt, updateWorld } from './world.js';

// A silent sound bank: screenshots must not need audio.
const silentSounds = {
  playPickup() {},
  playBrightPickup() {},
  playShardHit() {},
  playPowerup() {},
  playWaveStart() {},
  playGameOver() {},
};

const noInput = {
  left: false,
  right: false,
  up: false,
  down: false,
  mouseDown: false,
  mouseX: ARENA.width / 2,
  mouseY: ARENA.height / 2,
  mouseSeen: false,
  pressedKeys: new Set(),
  anyKeyPressed: false,
};

// Returns true when the URL asks for a screenshot scene.
export function isShotMode(search) {
  const params = new URLSearchParams(search);
  return ['start', 'play', 'end'].includes(params.get('shot'));
}

export function setupShotScene(world, search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');

  if (shot === 'start') {
    // Title screen over a living nebula: embers and shards placed clear of the
    // centre text so every line stays readable.
    world.state = 'title';
    spawnEmberAt(world, 130, 170, false);
    spawnEmberAt(world, 840, 300, false);
    spawnEmberAt(world, 210, 510, false);
    spawnEmberAt(world, 770, 520, false);
    spawnEmberAt(world, 880, 130, false);
    spawnEmberAt(world, 110, 330, true);
    spawnShardAt(world, 180, 420, 40, -25);
    spawnShardAt(world, 780, 180, -50, 30);
    spawnShardAt(world, 640, 480, -30, -40);
    world.waveBannerTimer = 0;
    return;
  }

  if (shot === 'play') {
    // Mid-game, wave 3, combo running: steer the ship through a scripted
    // path for a few seconds so the field is full and the score is real.
    startGame(world);
    world.wave = 3;
    world.score = 1240;
    world.combo = 11;
    world.multiplier = 3;
    world.comboTimer = 5;
    world.embersCollected = 27;
    startWave(world, 3);
    const scripted = { ...noInput };
    const steps = 150; // ~2.5 simulated seconds at 60fps
    for (let i = 0; i < steps; i++) {
      scripted.right = i < 45;
      scripted.up = i >= 45 && i < 90;
      scripted.left = i >= 90 && i < 120;
      scripted.down = i >= 120;
      updateWorld(world, scripted, 1 / 60, silentSounds);
      if (world.state !== 'playing') break;
    }
    // Keep a wave banner out of the frame; the HUD carries the story.
    world.waveBannerTimer = 0;
    world.messageTimer = 0;
    return;
  }

  if (shot === 'end') {
    // Game over with a real final score, wave and best score.
    startGame(world);
    world.score = 2870;
    world.wave = 5;
    world.embersCollected = 61;
    world.shardsDodged = 34;
    world.bestScore = 2870;
    world.lives = 0;
    world.ship.x = ARENA.width / 2;
    world.ship.y = ARENA.height * 0.55;
    world.ship.vx = 0;
    world.ship.vy = 0;
    for (let i = 0; i < 8; i++) spawnEmber(world, i === 3);
    startWave(world, 5);
    world.waveBannerTimer = 0;
    // Play a few frames so particles and the ship trail settle naturally.
    for (let i = 0; i < 20; i++) updateWorld(world, noInput, 1 / 60, silentSounds);
    // The settling frames may have collected an ember: pin the score and combo
    // back so the HUD and the final score agree, and clear any floater the
    // settling frames spawned (e.g. an EXTRA LIFE notice over the final score).
    world.score = 2870;
    world.combo = 0;
    world.multiplier = 1;
    world.comboTimer = 0;
    world.floaters = [];
    world.state = 'gameover';
    world.finalScore = 2870;
    world.finalWave = 5;
    world.causeOfDeath = 'A void shard caught your light.';
    world.lives = 0;
  }
}

export { silentSounds, noInput };
