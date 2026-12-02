// LUMEN DRIFT — entry point: game loop, state machine, wiring.
// Title -> playing -> game over, with instant restart. In shot mode
// (?shot=start|play|end) the loop renders one deterministic scene instead.

import { ARENA } from './config.js';
import { createInput, consumePressedKey, endFrameInput } from './input.js';
import { createSoundBank } from './audio.js';
import { createWorld, startGame, updateWorld } from './world.js';
import { renderFrame } from './render.js';
import { isShotMode, setupShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const statusLine = document.getElementById('status');
// Screenshot mode (?shot=...&seed=N) builds its world from the URL seed so the
// same shot always renders the same frame; normal play seeds from the clock.
const shotParams = new URLSearchParams(window.location.search);
const seed = isShotMode(window.location.search)
  ? Number(shotParams.get('seed') || '1')
  : (Date.now() % 2147483647) || 1;
const world = createWorld(seed);
const input = createInput(canvas);
const sounds = createSoundBank();

let paused = false;
let lastTimestamp = 0;

function announceStatus() {
  if (!statusLine) return;
  if (world.state === 'title') statusLine.textContent = 'Lumen Drift. Press Space to fly.';
  else if (world.state === 'playing') statusLine.textContent = `Score ${world.score}. Wave ${world.wave}. Lives ${world.lives}.`;
  else statusLine.textContent = `Game over. Final score ${world.finalScore}. Press R to fly again.`;
}

function handleStateKeys() {
  if (consumePressedKey(input, 'KeyM')) {
    const muted = sounds.toggleMute();
    if (statusLine) statusLine.textContent = muted ? 'Sound muted.' : 'Sound on.';
  }
  if (world.state === 'title') {
    if (consumePressedKey(input, 'Space') || consumePressedKey(input, 'Enter') || input.mouseDown) {
      sounds.ensureContext();
      startGame(world);
      announceStatus();
    }
    return;
  }
  if (world.state === 'playing') {
    if (consumePressedKey(input, 'KeyP') || consumePressedKey(input, 'Escape')) {
      paused = !paused;
    }
    return;
  }
  // gameover
  if (consumePressedKey(input, 'KeyR') || consumePressedKey(input, 'Space') || consumePressedKey(input, 'Enter') || input.mouseDown) {
    sounds.ensureContext();
    startGame(world);
    announceStatus();
  }
}

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;

  if (input.anyKeyPressed) sounds.ensureContext();
  handleStateKeys();
  if (!paused) updateWorld(world, input, dt, sounds);
  renderFrame(ctx, world, paused);
  endFrameInput(input);
  requestAnimationFrame(frame);
}

if (isShotMode(window.location.search)) {
  // Screenshot mode: build the deterministic scene and paint exactly one frame.
  setupShotScene(world, window.location.search);
  renderFrame(ctx, world, false);
  announceStatus();
} else {
  announceStatus();
  requestAnimationFrame(frame);
}
