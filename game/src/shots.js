// The screenshot scenes behind ?shot=cover|storm|over. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (thrust toward the nearest shard, steer clear of the closest rock, fire the harpoon
// when a rock lines up ahead), so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 9;
const STORM_SECONDS = 55;
const OVER_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Seconds until the ship, moving in `direction`, runs into a rock; Infinity if never. */
function timeToHit(state, dir, horizon) {
  const ship = state.ship;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - 16, Math.max(16, ship.x + dir.x * 420 * t));
    const y = Math.min(FIELD.height - 16, Math.max(72, ship.y + dir.y * 420 * t));
    for (const rock of state.rocks) {
      const rx = rock.x + rock.vx * t;
      const ry = rock.y + rock.vy * t;
      const dx = rx - x;
      const dy = ry - y;
      if (Math.hypot(dx, dy) < rock.radius + 26) return t;
    }
  }
  return Infinity;
}

/** Steer toward the nearest shard when that way is clear, else away from the nearest rock. */
function autopilot(state, horizon, reckless) {
  const ship = state.ship;
  let shard = null;
  let shardDist = Infinity;
  for (const s of state.shards) {
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (d < shardDist) { shardDist = d; shard = s; }
  }
  let dir = { x: 0, y: 0 };
  if (shard !== null) {
    dir = { x: shard.x - ship.x, y: shard.y - ship.y };
    const len = Math.hypot(dir.x, dir.y) || 1;
    dir = { x: dir.x / len, y: dir.y / len };
  }
  const look = reckless ? 0.25 : horizon;
  if (timeToHit(state, dir, look) !== Infinity) {
    const escapes = [
      { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
      { x: 0.7, y: 0.7 }, { x: -0.7, y: 0.7 }, { x: 0.7, y: -0.7 }, { x: -0.7, y: -0.7 },
    ];
    let best = dir;
    let bestTime = timeToHit(state, dir, look);
    for (const e of escapes) {
      const t = timeToHit(state, e, look);
      if (t > bestTime) { bestTime = t; best = e; }
    }
    dir = best;
  }
  let fire = false;
  for (const rock of state.rocks) {
    const dx = rock.x - ship.x;
    const dy = rock.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 380 && Math.abs(Math.atan2(dy, dx) - ship.angle) < 0.35) { fire = true; break; }
  }
  return { dir, fire };
}

/**
 * Set `world` to the named scene (cover, storm or over; any other name is cover) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const scene = name === 'storm' ? 'storm' : name === 'over' ? 'over' : 'cover';
  if (scene === 'cover') {
    for (let i = 0; i < COVER_SECONDS / STEP; i += 1) {
      const pilot = autopilot(world.state, 0.7, false);
      world.step(STEP, pilot.dir, pilot.fire, null);
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  const limit = scene === 'over' ? OVER_LIMIT_SECONDS : STORM_SECONDS;
  const reckless = scene === 'over';
  for (let i = 0; i < limit / STEP; i += 1) {
    const pilot = autopilot(world.state, 0.7, reckless);
    if (world.step(STEP, pilot.dir, pilot.fire, null) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
