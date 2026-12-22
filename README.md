# Neon Harbor Kart GP

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/ajigans/neon-harbor-kart-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/ajigans/neon-harbor-kart-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An original 8-kart night race around a neon harbor: container yards, a
lighthouse hairpin, a marina sweeper and a dock shortcut. Three laps
against seven AI rivals, item boxes (rocket boost, harbor slick, bubble
shield, homing buoy), drift mini-turbos, off-track gravel, live standings,
minimap, lap counter and a chequered finish you can cross first.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```
node serve.ts   # http://localhost:8080
```

- **Drive:** WASD / arrow keys / hold the mouse
- **Drift:** SHIFT or SPACE — release after a charge for a mini-turbo
- **Item:** E, F, Enter or click
- **Pause / restart / mute:** P / R / M

## Layout

- `game/src/track.js` — circuit spline, centerline, shortcut, item rows
- `game/src/kart.js` — kart state and arcade physics (drift, boost, spin)
- `game/src/items.js` — item boxes, comeback-weighted draws, hazards
- `game/src/ai.js` — rival racing lines, braking, dodging, item use
- `game/src/render.js` — harbor scenery, track ribbon, karts
- `game/src/hud.js` — lap/position/timer HUD, standings, minimap, screens
- `game/src/input.js`, `game/src/audio.js` — controls and WebAudio synth
- `game/src/main.js` — race director and `?shot=` screenshot presets
- `main.ts` — hands `game/` + `screenshots/` in with a dossier

No build step, no dependencies, no network: plain canvas 2D and ES modules.
MIT licensed.
