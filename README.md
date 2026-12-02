# Sunny Patch

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/vienridehcm-art/makefun-gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/vienridehcm-art/makefun-gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A cosy gardening game, built for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200). Twelve beds through four seasons of ten days: plant seeds, water them, watch them grow overnight, and pick them at the perfect moment. Watered beds grow; dry beds sleep. Each season rewards one crop double — plant for the season, not just for today.

## How to play

- **Mouse** — pick seeds and tools, click beds to plant, water and pick
- **1–4** — select a seed (Lettuce, Carrot, Tomato, Pumpkin)
- **W** — watering can · **H** — harvest tool
- **Space / Enter** — end the day · **P** — pause · **M** — mute · **R** — restart

Coins sit at the top left, the season calendar (season, day of 10, day of 40) at the top centre, and your seed and harvest inventories along the bottom. Harvested crops sell at once; coins buy more seeds from the seed cards.

## The crops

| Crop | Grows in | Sells for | Season bonus |
|------|----------|-----------|--------------|
| Lettuce | 2 days | 6 coins | Spring: double pay, grows 1 night faster |
| Carrot | 3 days | 12 coins | Summer: double pay, grows 1 night faster |
| Tomato | 4 days | 18 coins | Autumn: double pay, grows 1 night faster |
| Pumpkin | 6 days | 40 coins | Winter: double pay, grows 1 night faster |

## Features

- 12 beds with crops at clearly different growth stages (sprout → growing → ready, ripe crops sparkle)
- Soil moisture that carries between days — water today, grow tonight
- A season calendar with a progress bar and a season-bonus crop
- End-of-day summary (what grew overnight, what is ready to pick) and a year-end summary with per-crop counts and total coins earned
- Synthesised WebAudio sound effects and a soft ambient loop — no audio files
- Title, pause and year-end screens; instant restart
- Seeded runs (`?seed=N`) and staged screenshot scenes (`?shot=title|cover|action|harvest`)

## Run it

Static files only — no build step, no network requests:

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static file server and open `index.html`.

## Layout

- `game/index.html` — the page, canvas and styles
- `game/src/config.js` — tuning numbers, crops, seasons and palette
- `game/src/random.js` — seeded random generator
- `game/src/audio.js` — synthesised WebAudio effects and the ambient loop
- `game/src/input.js` — keyboard and mouse
- `game/src/world.js` — state, planting, watering, growth, harvest and seasons
- `game/src/render.js` — canvas drawing, HUD and screens
- `game/src/shots.js` — deterministic staged scenes for screenshots
- `game/src/main.js` — boot and the fixed-step game loop
- `shots.json` — the screenshot scenes and seeds

MIT licensed. Original game: no copied names, characters, art, music or levels.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vckb6aay&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
