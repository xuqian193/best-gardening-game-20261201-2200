# sunpatch-hollow

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/xuqian193/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/xuqian193/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Hollow** — a complete, original gardening game. You tend a little
walled garden in a sunny hollow: 24 beds, six crops, four seasons, fickle
weather and a market stall that pays more when you plant in season. Plant
fast radishes for quick cash or wait out a pumpkin for the big payout — but
a dry bed wilts, weeds choke growth, and winter is coming.

## How to play

- **Pick a seed** — click a seed in the pouch, or press `1–6`
- **Plant** — click an empty bed · **Water** — `Q` / `W` or the water tool, then click a bed
- **Harvest** — `H` or click a ripe (gold-ringed) crop · **Dig / clear weeds** — `X`
- **End Day** — `Space` or the big green button: crops grow overnight if they were watered
- **Market stall** — click a row's left half to sell one crop, right half to buy one seed; click a harvest-basket slot to sell one
- **Mute** — `M` · **Restart** — `R`

Rain waters everything for free; sunny days dry the soil fast. In-season crops
grow one day faster and sell for +50%. A weedy bed does not grow until you pull
the weeds, and a bone-dry bed can wither overnight.

## Crops

| Crop | Days | Seed | Sells for | Notes |
| --- | --- | --- | --- | --- |
| Radish | 2 | 3c | 8c | Quick cash |
| Lettuce | 3 | 4c | 12c | Crisp leaves |
| Carrot | 4 | 6c | 18c | Sweet roots |
| Tomato | 5 | 9c | 28c | Sun-ripened |
| Sunflower | 6 | 12c | 40c | Tall & golden |
| Pumpkin | 7 | 18c | 60c | Big reward |

## Seasons (7 days each, 28-day year)

- **Spring** 🌱 — Radish & Lettuce in season
- **Summer** ☀️ — Tomato & Sunflower in season
- **Autumn** 🍂 — Pumpkin & Carrot in season
- **Winter** ❄️ — Carrot & Lettuce in season

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Or open `game/index.html` from any static file server. The game is pure
static files under `game/` — no build step, no network requests, no external
assets. All art is drawn in Canvas 2D and all sound is synthesized live
with WebAudio.

## What is in here

- `game/index.html` — the page (1280×720 canvas, keyboard + mouse)
- `game/src/main.js` — boot, main loop, click/key wiring
- `game/src/config.js` — crops, seasons, prices, balance, layout
- `game/src/world.js` — garden model: plots, growth, weather, economy, seasons
- `game/src/render.js` — canvas drawing: beds, plants at every stage, HUD, calendar, particles
- `game/src/input.js` — mouse/keyboard and click-zone hit tests
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=`)
- `game/src/random.js` — seeded RNG
- `shoot.mjs` / `shots.json` — headless-Chrome screenshot driver
- `tests/playtest.mjs` — real browser playtest (`node tests/playtest.mjs`)
