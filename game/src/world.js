// Starforge Salvage — the simulation. One fixed-step update per call, pure numbers in,
// events out. The skiff drifts with thrust and drag; star-shards spawn in rings, lines
// and arcs; asteroids tumble in from the edges and get faster and more frequent every
// wave; a harpoon bolt breaks rocks, and a click fires the tractor beam that yanks the
// nearest shard toward the ship.
import { FIELD, HARPOON, LIVES, ROCK, SHARD, SHIP, STEP, WAVE_SHARDS } from './config.js';

export const EVENT_COLLECT = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_BREAK = 16;
export const EVENT_NEAR = 32;

const PATTERNS = ['ring', 'line', 'arc', 'scatter'];

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      ship: { x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 0 },
      shards: [],
      rocks: [],
      bolts: [],
      particles: [],
      popups: [],
      stars: [],
      score: 0,
      chain: 0,
      chainTimer: 0,
      lives: LIVES,
      wave: 1,
      waveShards: 0,
      shardTimer: 0.4,
      rockTimer: 1.6,
      boltCooldown: 0,
      shake: 0,
      time: 0,
      collected: 0,
      broken: 0,
      nearMisses: 0,
    };
  }

  function seedStars() {
    state.stars = [];
    for (let i = 0; i < 90; i += 1) {
      state.stars.push({
        x: random.range(0, FIELD.width),
        y: random.range(0, FIELD.height),
        size: random.range(1, 2.6),
        twinkle: random.range(0, Math.PI * 2),
      });
    }
  }

  function spawnShardPattern() {
    const pattern = random.pick(PATTERNS);
    const cx = random.range(120, FIELD.width - 120);
    const cy = random.range(110, FIELD.height - 110);
    const count = SHARD.clusterSize;
    for (let i = 0; i < count; i += 1) {
      let x = cx;
      let y = cy;
      if (pattern === 'ring') {
        const a = (i / count) * Math.PI * 2;
        x = cx + Math.cos(a) * 70;
        y = cy + Math.sin(a) * 70;
      } else if (pattern === 'line') {
        x = cx + (i - (count - 1) / 2) * 52;
        y = cy + Math.sin(i * 1.2) * 24;
      } else if (pattern === 'arc') {
        const a = -Math.PI / 3 + (i / (count - 1)) * (Math.PI * 2) / 3;
        x = cx + Math.cos(a) * 90;
        y = cy + Math.sin(a) * 90;
      } else {
        x = cx + random.range(-90, 90);
        y = cy + random.range(-70, 70);
      }
      state.shards.push({
        x: Math.min(FIELD.width - 30, Math.max(30, x)),
        y: Math.min(FIELD.height - 30, Math.max(60, y)),
        vx: random.range(-SHARD.drift, SHARD.drift),
        vy: random.range(-SHARD.drift, SHARD.drift),
        phase: random.range(0, Math.PI * 2),
        pulled: false,
      });
    }
  }

  function spawnRock() {
    const edge = random.int(0, 3);
    const radius = random.range(ROCK.minRadius, ROCK.maxRadius);
    const speed = ROCK.baseSpeed + ROCK.speedPerWave * (state.wave - 1) + random.range(0, 40);
    let x = 0;
    let y = 0;
    let vx = 0;
    let vy = 0;
    if (edge === 0) { x = -radius; y = random.range(80, FIELD.height); vx = speed; vy = random.range(-40, 40); }
    if (edge === 1) { x = FIELD.width + radius; y = random.range(80, FIELD.height); vx = -speed; vy = random.range(-40, 40); }
    if (edge === 2) { x = random.range(0, FIELD.width); y = 50 - radius; vx = random.range(-40, 40); vy = speed; }
    if (edge === 3) { x = random.range(0, FIELD.width); y = FIELD.height + radius; vx = random.range(-40, 40); vy = -speed; }
    state.rocks.push({
      x, y, vx, vy, radius,
      angle: random.range(0, Math.PI * 2),
      spin: random.range(-1.6, 1.6),
      scored: false,
      bumps: random.int(5, 9),
    });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = random.range(0, Math.PI * 2);
      const s = random.range(speed * 0.3, speed);
      state.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: random.range(0.3, 0.8), maxLife: 0.8, color, size: random.range(2, 5),
      });
    }
  }

  function popup(x, y, text, color) {
    state.popups.push({ x, y, text, color, life: 1.1 });
  }

  function fireBolt() {
    const ship = state.ship;
    state.bolts.push({
      x: ship.x + Math.cos(ship.angle) * (SHIP.radius + 6),
      y: ship.y + Math.sin(ship.angle) * (SHIP.radius + 6),
      vx: Math.cos(ship.angle) * HARPOON.speed + ship.vx * 0.4,
      vy: Math.sin(ship.angle) * HARPOON.speed + ship.vy * 0.4,
      travelled: 0,
    });
    state.boltCooldown = HARPOON.cooldown;
  }

  function collectShard(shard, index) {
    state.shards.splice(index, 1);
    if (state.chainTimer > 0) state.chain = Math.min(SHARD.maxChain, state.chain + 1);
    else state.chain = 1;
    state.chainTimer = SHARD.chainWindow;
    const points = SHARD.points * state.chain;
    state.score += points;
    state.collected += 1;
    state.waveShards += 1;
    burst(shard.x, shard.y, '#ffd94d', 10, 160);
    popup(shard.x, shard.y - 14, `+${points}`, state.chain > 1 ? '#ffd94d' : '#eaf2ff');
    if (state.waveShards >= WAVE_SHARDS) {
      state.wave += 1;
      state.waveShards = 0;
      return EVENT_WAVE;
    }
    return 0;
  }

  function hitRock(rock, index) {
    state.rocks.splice(index, 1);
    state.lives -= 1;
    state.chain = 0;
    state.chainTimer = 0;
    state.ship.invuln = SHIP.invulnerable;
    state.ship.vx = -state.ship.vx * 0.4;
    state.ship.vy = -state.ship.vy * 0.4;
    state.shake = 0.35;
    burst(state.ship.x, state.ship.y, '#ff5d6c', 22, 260);
    popup(state.ship.x, state.ship.y - 30, 'HULL HIT!', '#ff5d6c');
    return state.lives <= 0 ? EVENT_OVER : EVENT_HIT;
  }

  return {
    state,
    reset() {
      const kept = state.stars;
      Object.assign(state, freshState());
      state.stars = kept.length > 0 ? kept : state.stars;
      if (state.stars.length === 0) seedStars();
      spawnShardPattern();
    },
    step(dt, thrust, fire, click) {
      let events = 0;
      const ship = state.ship;
      state.time += dt;
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
      if (ship.invuln > 0) ship.invuln = Math.max(0, ship.invuln - dt);
      if (state.chainTimer > 0) {
        state.chainTimer -= dt;
        if (state.chainTimer <= 0) state.chain = 0;
      }
      if (state.boltCooldown > 0) state.boltCooldown -= dt;

      // --- ship: thrust, drag, clamp inside the field ---
      ship.vx += thrust.x * SHIP.thrust * dt;
      ship.vy += thrust.y * SHIP.thrust * dt;
      ship.vx *= Math.pow(SHIP.drag, dt * 60);
      ship.vy *= Math.pow(SHIP.drag, dt * 60);
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > SHIP.maxSpeed) {
        ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
        ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
      }
      ship.x += ship.vx * dt;
      ship.y += ship.vy * dt;
      if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
      if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
      if (ship.y < 56 + SHIP.radius) { ship.y = 56 + SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
      if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }
      if (speed > 30) ship.angle = Math.atan2(ship.vy, ship.vx);

      // --- tractor beam: a click yanks the nearest shard toward the ship ---
      if (click !== null) {
        let best = null;
        let bestDist = 300;
        for (const shard of state.shards) {
          const d = distance(click, shard);
          if (d < bestDist) { bestDist = d; best = shard; }
        }
        if (best !== null) {
          best.pulled = true;
          burst(best.x, best.y, '#7fe3ff', 6, 90);
        }
      }

      // --- harpoon ---
      if (fire && state.boltCooldown <= 0) fireBolt();

      // --- spawners: shards in patterns, rocks from the edges, faster each wave ---
      state.shardTimer -= dt;
      if (state.shardTimer <= 0) {
        spawnShardPattern();
        state.shardTimer = SHARD.spawnInterval;
      }
      state.rockTimer -= dt;
      if (state.rockTimer <= 0) {
        spawnRock();
        const interval = Math.max(ROCK.minInterval, ROCK.baseInterval * Math.pow(ROCK.intervalScale, state.wave - 1));
        state.rockTimer = interval * random.range(0.7, 1.3);
      }

      // --- shards: drift, twinkle, tractor pull, collect on touch ---
      for (let i = state.shards.length - 1; i >= 0; i -= 1) {
        const shard = state.shards[i];
        shard.phase += dt * 4;
        if (shard.pulled) {
          const dx = ship.x - shard.x;
          const dy = ship.y - shard.y;
          const d = Math.hypot(dx, dy) || 1;
          shard.vx = (dx / d) * 420;
          shard.vy = (dy / d) * 420;
        }
        shard.x += shard.vx * dt;
        shard.y += shard.vy * dt;
        if (distance(shard, ship) < SHIP.radius + SHARD.radius + 6) {
          events |= collectShard(shard, i) | EVENT_COLLECT;
        }
      }

      // --- rocks: tumble across, break under harpoons, hurt the ship, pay near-misses ---
      for (let i = state.rocks.length - 1; i >= 0; i -= 1) {
        const rock = state.rocks[i];
        rock.angle += rock.spin * dt;
        rock.x += rock.vx * dt;
        rock.y += rock.vy * dt;
        if (rock.x < -90 || rock.x > FIELD.width + 90 || rock.y < -40 || rock.y > FIELD.height + 90) {
          state.rocks.splice(i, 1);
          continue;
        }
        const d = distance(rock, ship);
        if (ship.invuln <= 0 && d < rock.radius + SHIP.radius - 2) {
          events |= hitRock(rock, i);
          if (events & EVENT_OVER) return events;
          continue;
        }
        if (!rock.scored && ship.invuln <= 0 && d < rock.radius + SHIP.radius + ROCK.nearMissGap) {
          rock.scored = true;
          state.score += ROCK.nearMissPoints;
          state.nearMisses += 1;
          popup(ship.x, ship.y - 30, `CLOSE! +${ROCK.nearMissPoints}`, '#b6ff7f');
          events |= EVENT_NEAR;
        }
      }

      // --- harpoon bolts: fly straight, break the first rock they touch ---
      for (let i = state.bolts.length - 1; i >= 0; i -= 1) {
        const bolt = state.bolts[i];
        bolt.x += bolt.vx * dt;
        bolt.y += bolt.vy * dt;
        bolt.travelled += Math.hypot(bolt.vx, bolt.vy) * dt;
        let dead = bolt.travelled > HARPOON.range || bolt.x < 0 || bolt.x > FIELD.width || bolt.y < 50 || bolt.y > FIELD.height;
        if (!dead) {
          for (let j = state.rocks.length - 1; j >= 0; j -= 1) {
            const rock = state.rocks[j];
            if (distance(bolt, rock) < rock.radius + 4) {
              state.rocks.splice(j, 1);
              state.score += ROCK.destroyPoints;
              state.broken += 1;
              burst(rock.x, rock.y, '#8a7f74', 16, 220);
              popup(rock.x, rock.y - 12, `+${ROCK.destroyPoints}`, '#b6ff7f');
              events |= EVENT_BREAK;
              dead = true;
              break;
            }
          }
        }
        if (dead) state.bolts.splice(i, 1);
      }

      // --- particles and popups fade ---
      for (let i = state.particles.length - 1; i >= 0; i -= 1) {
        const p = state.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.life -= dt;
        if (p.life <= 0) state.particles.splice(i, 1);
      }
      for (let i = state.popups.length - 1; i >= 0; i -= 1) {
        const p = state.popups[i];
        p.y -= 34 * dt;
        p.life -= dt;
        if (p.life <= 0) state.popups.splice(i, 1);
      }
      return events;
    },
  };
}
