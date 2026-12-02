// All canvas drawing: nebula background, entities, and every screen.
// The HUD is drawn on the canvas so a screenshot always shows the whole game:
// score across the top, lives as hearts in the top-left corner, wave top-right,
// and the game-over screen with the final score in big type.

import { ARENA, SHIP, EMBER, PALETTE, COMBO } from './config.js';

function drawBackground(ctx, world) {
  const gradient = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  gradient.addColorStop(0, PALETTE.backgroundTop);
  gradient.addColorStop(1, PALETTE.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Slow-drifting nebula blobs, parallaxed a touch by the ship.
  const driftX = (world.ship ? world.ship.x - ARENA.width / 2 : 0) * -0.02;
  const driftY = (world.ship ? world.ship.y - ARENA.height / 2 : 0) * -0.02;
  drawNebulaBlob(ctx, 200 + driftX, 150 + driftY, 220, PALETTE.nebulaA);
  drawNebulaBlob(ctx, 780 + driftX * 1.6, 420 + driftY * 1.6, 260, PALETTE.nebulaB);
  drawNebulaBlob(ctx, 520 + driftX * 0.6, 90 + driftY * 0.6, 170, PALETTE.nebulaC);

  // Twinkling starfield, deeper stars drift less.
  for (const star of world.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = alpha * star.depth;
    ctx.fillStyle = PALETTE.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawNebulaBlob(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawEmber(ctx, ember) {
  const pulse = 1 + Math.sin(ember.pulse) * 0.15;
  const radius = ember.radius * pulse;
  ctx.save();
  ctx.shadowColor = ember.bright ? '#fff3b0' : PALETTE.emberGlow;
  ctx.shadowBlur = ember.bright ? 26 : 16;
  ctx.fillStyle = ember.bright ? PALETTE.brightEmber : PALETTE.ember;
  ctx.beginPath();
  ctx.arc(ember.x, ember.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(ember.x - radius * 0.3, ember.y - radius * 0.3, radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
  if (ember.bright) {
    ctx.strokeStyle = 'rgba(255, 243, 176, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, radius + 7 + Math.sin(ember.pulse) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShard(ctx, shard) {
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.angle);
  ctx.shadowColor = PALETTE.shardGlow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.shard;
  ctx.beginPath();
  const r = shard.radius;
  ctx.moveTo(0, -r * 1.3);
  ctx.lineTo(r * 0.9, -r * 0.4);
  ctx.lineTo(r * 0.7, r * 0.9);
  ctx.lineTo(-r * 0.6, r * 1.1);
  ctx.lineTo(-r * 1.0, -r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shardCore;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.6);
  ctx.lineTo(r * 0.4, 0);
  ctx.lineTo(0, r * 0.5);
  ctx.lineTo(-r * 0.4, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, world) {
  const ship = world.ship;
  // Glowing trail.
  for (let i = 0; i < ship.trail.length; i++) {
    const point = ship.trail[i];
    const fade = 1 - i / ship.trail.length;
    ctx.globalAlpha = fade * 0.5;
    ctx.fillStyle = PALETTE.trail;
    ctx.beginPath();
    ctx.arc(point.x, point.y, SHIP.radius * 0.6 * fade + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Blink while invulnerable after a hit.
  if (ship.invulnerableTimer > 0 && Math.floor(world.time * 12) % 2 === 0) return;

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.shadowColor = PALETTE.shipGlow;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-SHIP.radius * 0.7, SHIP.radius * 0.8);
  ctx.lineTo(-SHIP.radius * 0.3, 0);
  ctx.lineTo(-SHIP.radius * 0.7, -SHIP.radius * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Shield ring.
  if (world.shieldTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(77, 216, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#4dd8ff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, SHIP.radius + 10 + Math.sin(world.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPowerup(ctx, powerup) {
  const colors = { shield: '#4dd8ff', magnet: '#7dffb0', slow: '#c9a7ff' };
  const labels = { shield: 'S', magnet: 'M', slow: 'T' };
  const color = colors[powerup.kind];
  const pulse = 1 + Math.sin(powerup.pulse) * 0.12;
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(6, 8, 26, 0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(powerup.x, powerup.y, powerup.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labels[powerup.kind], powerup.x, powerup.y + 0.5);
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 10, size / 10);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-7, -3, -11, 3, 0, 9);
  ctx.bezierCurveTo(11, 3, 7, -3, 0, 3);
  ctx.closePath();
  if (filled) {
    ctx.shadowColor = '#ff4d6d';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ff4d6d';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar: score dead centre, lives top-left, wave top-right.
  ctx.fillStyle = 'rgba(4, 6, 20, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, 52);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 5; i++) {
    drawHeart(ctx, 28 + i * 26, 27, 11, i < world.lives);
  }
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('LIVES', 28, 46);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('S C O R E', ARENA.width / 2, 13);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), ARENA.width / 2, 34);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('WAVE', ARENA.width - 28, 13);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(String(world.wave), ARENA.width - 28, 34);

  // Combo meter under the score.
  if (world.multiplier > 1 || world.combo > 0) {
    const barWidth = 120;
    const barX = ARENA.width / 2 - barWidth / 2;
    const barY = 56;
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    ctx.fillRect(barX, barY, barWidth, 5);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(barX, barY, barWidth * (world.comboTimer / COMBO.decaySeconds), 5);
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`COMBO x${world.multiplier}  (${world.combo})`, ARENA.width / 2, barY + 16);
  }

  // Active power-up timers, under the lives.
  let timerY = 62;
  ctx.textAlign = 'left';
  ctx.font = '600 12px system-ui, sans-serif';
  if (world.shieldTimer > 0) {
    ctx.fillStyle = '#4dd8ff';
    ctx.fillText(`SHIELD ${Math.ceil(world.shieldTimer)}s`, 28, timerY);
    timerY += 16;
  }
  if (world.magnetTimer > 0) {
    ctx.fillStyle = '#7dffb0';
    ctx.fillText(`MAGNET ${Math.ceil(world.magnetTimer)}s`, 28, timerY);
    timerY += 16;
  }
  if (world.slowTimer > 0) {
    ctx.fillStyle = '#c9a7ff';
    ctx.fillText(`SLOW ${Math.ceil(world.slowTimer)}s`, 28, timerY);
  }

  // Bottom hint line.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(154, 163, 199, 0.8)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS to fly · hold MOUSE to steer · collect embers, dodge the violet shards · M mute · P pause', ARENA.width / 2, ARENA.height - 12);

  // Wave banner.
  if (world.waveBannerTimer > 0 && world.state === 'playing') {
    const alpha = Math.min(1, world.waveBannerTimer);
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.shadowColor = PALETTE.shipGlow;
    ctx.shadowBlur = 24;
    ctx.fillText(`WAVE ${world.wave}`, ARENA.width / 2, ARENA.height / 2 - 60);
    ctx.shadowBlur = 0;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(world.stormActive ? 'SHARD STORM INCOMING — FIND THE GAP' : 'COLLECT EMBERS · DODGE SHARDS', ARENA.width / 2, ARENA.height / 2 - 26);
    ctx.globalAlpha = 1;
  }

  // Centre announcement, e.g. SHARD STRIKE.
  if (world.messageTimer > 0) {
    ctx.globalAlpha = Math.min(1, world.messageTimer);
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.danger;
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 18;
    ctx.fillText(world.message, ARENA.width / 2, 120);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

function drawTitleScreen(ctx, world) {
  ctx.fillStyle = 'rgba(2, 2, 10, 0.45)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.shipGlow;
  ctx.shadowBlur = 30;
  ctx.fillText('LUMEN DRIFT', ARENA.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText('Pilot your light-ship through the dark nebula.', ARENA.width / 2, 238);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Collect golden embers — chain them to raise your combo up to x8.', ARENA.width / 2, 268);
  ctx.fillText('Bright embers near the violet shards are worth 5x — risk pays.', ARENA.width / 2, 290);
  ctx.fillText('One shard strike costs a life. Every 1500 points earns one back (max 5).', ARENA.width / 2, 312);
  ctx.fillText('Waves never stop coming. Every 5th wave is a shard storm — find the gap.', ARENA.width / 2, 334);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 20px system-ui, sans-serif';
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) ctx.fillText('CLICK OR PRESS SPACE TO FLY', ARENA.width / 2, 388);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS move · hold MOUSE to steer · P pause · M mute', ARENA.width / 2, 424);
  if (world.bestScore > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE  ${world.bestScore}`, ARENA.width / 2, 460);
  }
}

function drawGameOverScreen(ctx, world) {
  ctx.fillStyle = 'rgba(10, 2, 8, 0.62)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', ARENA.width / 2, 170);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(world.causeOfDeath, ARENA.width / 2, 208);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', ARENA.width / 2, 262);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.shipGlow;
  ctx.shadowBlur = 24;
  ctx.fillText(String(world.finalScore), ARENA.width / 2, 330);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.finalWave}  ·  EMBERS ${world.embersCollected}  ·  SHARDS DODGED ${world.shardsDodged}`, ARENA.width / 2, 378);
  if (world.finalScore >= world.bestScore && world.finalScore > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', ARENA.width / 2, 412);
  } else {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE  ${world.bestScore}`, ARENA.width / 2, 412);
  }
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', ARENA.width / 2, 462);
  }
}

function drawPausedOverlay(ctx) {
  ctx.fillStyle = 'rgba(2, 2, 10, 0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('PAUSED', ARENA.width / 2, ARENA.height / 2 - 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press P to keep flying', ARENA.width / 2, ARENA.height / 2 + 24);
}

// The whole frame: background, entities, HUD, then the state overlay.
export function renderFrame(ctx, world, paused) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate(
      (Math.random() - 0.5) * world.shake,
      (Math.random() - 0.5) * world.shake,
    );
  }
  drawBackground(ctx, world);
  for (const ember of world.embers) drawEmber(ctx, ember);
  for (const powerup of world.powerups) drawPowerup(ctx, powerup);
  for (const shard of world.shards) drawShard(ctx, shard);
  if (world.state !== 'title') drawShip(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  if (world.state !== 'title') drawHud(ctx, world);
  if (world.state === 'title') drawTitleScreen(ctx, world);
  if (world.state === 'gameover') drawGameOverScreen(ctx, world);
  if (paused) drawPausedOverlay(ctx);
  ctx.restore();

  // Red damage flash over everything.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 46, 99, ${world.flash * 0.28})`;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  }
}
