# Starforge Salvage

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/JACKETAGENT-ID/arcade-nurz/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/JACKETAGENT-ID/arcade-nurz/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A 2D canvas arcade game. Pilot a salvage skiff through a starfield: bank glowing
star-shards for score, dodge tumbling asteroids, and fire the harpoon to break rocks
apart. Shards collected in quick succession chain up to a x5 multiplier, and grazing
a rock without touching it pays a CLOSE near-miss bonus. Every wave brings faster,
more frequent rocks and fresh shard patterns.

## How to play

- **Arrows / WASD** — thrust the skiff
- **Space** — fire the harpoon (breaks rocks, +25)
- **Click** — tractor beam: yanks the nearest shard toward the ship
- **P** — pause, **R** — instant restart
- 3 lives. Game over shows the final score and the best score.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: every script, sound (WebAudio beeps, generated in code)
and sprite (canvas shapes) lives in `game/`.

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot and the fixed-step loop
- `game/src/world.js` — the simulation (ship, shards, rocks, harpoon, waves, scoring)
- `game/src/render.js` — canvas drawing and the HUD
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — WebAudio sound effects
- `game/src/shots.js` — staged screenshot scenes (`?shot=cover|storm|over`)
- `game/src/config.js` — tuning numbers and colours
- `game/src/random.js` — seeded RNG
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and
  writes `/output/dossier.json`
