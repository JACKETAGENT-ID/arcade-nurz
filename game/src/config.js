// Starforge Salvage — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  thrust: 900,
  drag: 0.92,
  maxSpeed: 420,
  invulnerable: 2.0,
};

export const LIVES = 3;

/** localStorage key for the best score on this machine. */
export const BEST_KEY = 'starforge-salvage-best';

/** A wave lasts until this many shards are banked; then the next wave starts. */
export const WAVE_SHARDS = 10;

export const SHARD = {
  radius: 9,
  points: 10,
  /** Collecting within this many seconds of the last pickup raises the chain. */
  chainWindow: 3.0,
  maxChain: 5,
  drift: 18,
  spawnInterval: 1.1,
  clusterSize: 4,
};

export const ROCK = {
  minRadius: 14,
  maxRadius: 42,
  baseSpeed: 70,
  speedPerWave: 16,
  baseInterval: 2.4,
  intervalScale: 0.86,
  minInterval: 0.7,
  destroyPoints: 25,
  /** Passing this close without touching earns the near-miss bonus. */
  nearMissGap: 46,
  nearMissPoints: 15,
};

export const HARPOON = {
  speed: 720,
  cooldown: 0.45,
  range: 520,
};

export const COLORS = {
  spaceTop: '#070b1e',
  spaceBottom: '#141a38',
  nebulaA: '#2b1d52',
  nebulaB: '#0e2f45',
  shard: '#ffd94d',
  shardCore: '#fff3b0',
  rock: '#8a7f74',
  rockDark: '#5d5348',
  ship: '#7fe3ff',
  shipTrim: '#ff9d5c',
  harpoon: '#b6ff7f',
  text: '#eaf2ff',
  dim: '#93a3c4',
  danger: '#ff5d6c',
  wave: '#c9a7ff',
};
