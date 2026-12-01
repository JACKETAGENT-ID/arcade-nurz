// Starforge Salvage — the renderer. Everything is drawn from code on one canvas:
// a gradient void with nebulae and twinkling stars, glowing four-point star-shards,
// tumbling craggy asteroids, a dart-shaped salvage skiff with a thrust flame, and the
// HUD: score across the top, lives in the top-left corner, wave in the top-right.
import { COLORS, FIELD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, x, y, radius, color, core) {
  const pulse = 0.75 + 0.25 * Math.sin(Date.now() / 240 + x);
  const r = radius * pulse;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.fillStyle = COLORS.rock;
  ctx.strokeStyle = COLORS.rockDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < rock.bumps; i += 1) {
    const a = (i / rock.bumps) * Math.PI * 2;
    const r = rock.radius * (0.78 + 0.22 * Math.sin(i * 2.7 + rock.radius));
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.25, -rock.radius * 0.15, rock.radius * 0.18, 0, Math.PI * 2);
  ctx.arc(rock.radius * 0.3, rock.radius * 0.28, rock.radius * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  const flicker = 0.8 + 0.2 * Math.sin(time * 40);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 40) {
    ctx.fillStyle = '#ff9d5c';
    ctx.globalAlpha = 0.85 * flicker;
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(-14 - 10 - speed * 0.03, 0);
    ctx.lineTo(-14, -6);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (ship.invuln > 0 && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.fillStyle = COLORS.ship;
  ctx.strokeStyle = COLORS.shipTrim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0a2030';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, best) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 44);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SCORE', FIELD.width / 2, 62);
  if (state.chain > 1) {
    ctx.fillStyle = COLORS.shard;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`CHAIN x${state.chain}`, FIELD.width / 2, 88);
  }
  ctx.textAlign = 'left';
  for (let i = 0; i < state.lives; i += 1) {
    const x = 28 + i * 30;
    const y = 30;
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(x + 10, y);
    ctx.lineTo(x - 7, y - 7);
    ctx.lineTo(x - 4, y);
    ctx.lineTo(x - 7, y + 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('LIVES', 24, 58);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.wave;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 44);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`BEST ${best}`, FIELD.width - 24, 62);
  ctx.restore();
}

function drawOverlay(ctx, lines, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  let y = 210;
  for (const line of lines) {
    ctx.fillStyle = line.color;
    ctx.font = line.font;
    ctx.fillText(line.text, FIELD.width / 2, y);
    y += line.gap;
  }
  ctx.restore();
  void accent;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = { x: 1, y: 1 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
    scale.x = canvas.width / FIELD.width;
    scale.y = canvas.height / FIELD.height;
  }

  function draw(state, screen, best) {
    resize();
    ctx.setTransform(scale.x, 0, 0, scale.y, 0, 0);
    if (state.shake > 0) {
      const m = state.shake * 22;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, COLORS.spaceTop);
    grad.addColorStop(1, COLORS.spaceBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(-30, -30, FIELD.width + 60, FIELD.height + 60);

    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = COLORS.nebulaA;
    ctx.beginPath();
    ctx.ellipse(240, 180, 260, 120, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.nebulaB;
    ctx.beginPath();
    ctx.ellipse(1020, 560, 300, 130, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (const star of state.stars) {
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.5 + star.twinkle));
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#cdd8ff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;

    for (const shard of state.shards) drawStar(ctx, shard.x, shard.y, 11, COLORS.shard, COLORS.shardCore);
    for (const rock of state.rocks) drawRock(ctx, rock);
    for (const bolt of state.bolts) {
      ctx.strokeStyle = COLORS.harpoon;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bolt.x - bolt.vx * 0.02, bolt.y - bolt.vy * 0.02);
      ctx.lineTo(bolt.x, bolt.y);
      ctx.stroke();
    }
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawShip(ctx, state.ship, state.time);
    for (const p of state.popups) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;

    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, state, best);

    if (screen === SCREEN_TITLE) {
      drawOverlay(ctx, [
        { text: 'STARFORGE SALVAGE', color: COLORS.shard, font: 'bold 54px system-ui, sans-serif', gap: 76 },
        { text: 'Pilot the salvage skiff. Bank star-shards, dodge the rocks.', color: COLORS.text, font: '21px system-ui, sans-serif', gap: 40 },
        { text: 'Arrows / WASD — thrust      Space — fire harpoon      Click — tractor beam', color: COLORS.dim, font: '18px system-ui, sans-serif', gap: 34 },
        { text: 'Chain shards for x5 score. Graze a rock for a CLOSE bonus.', color: COLORS.dim, font: '18px system-ui, sans-serif', gap: 56 },
        { text: 'PRESS SPACE TO LAUNCH', color: COLORS.ship, font: 'bold 24px system-ui, sans-serif', gap: 40 },
        { text: `BEST ${best}`, color: COLORS.dim, font: '16px system-ui, sans-serif', gap: 0 },
      ]);
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay(ctx, [
        { text: 'PAUSED', color: COLORS.text, font: 'bold 48px system-ui, sans-serif', gap: 60 },
        { text: 'Press P to resume — R to restart', color: COLORS.dim, font: '20px system-ui, sans-serif', gap: 0 },
      ]);
    } else if (screen === SCREEN_OVER) {
      drawOverlay(ctx, [
        { text: 'GAME OVER', color: COLORS.danger, font: 'bold 56px system-ui, sans-serif', gap: 84 },
        { text: `FINAL SCORE  ${state.score}`, color: COLORS.text, font: 'bold 34px system-ui, sans-serif', gap: 52 },
        { text: `WAVE ${state.wave}  ·  SHARDS ${state.collected}  ·  ROCKS BROKEN ${state.broken}  ·  NEAR MISSES ${state.nearMisses}`, color: COLORS.dim, font: '18px system-ui, sans-serif', gap: 46 },
        { text: `BEST ${best}`, color: COLORS.shard, font: 'bold 20px system-ui, sans-serif', gap: 56 },
        { text: 'PRESS R TO SALVAGE AGAIN', color: COLORS.ship, font: 'bold 24px system-ui, sans-serif', gap: 0 },
      ]);
    }
  }

  return { draw };
}
