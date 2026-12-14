# kite-reef-atlas-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/E29A/kite-reef-atlas-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/E29A/kite-reef-atlas-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Kite Reef Atlas: 90 Species, 9 Waters, 20 Baits, 15 Rods, 14-Day Season, 15 Quests** — a bright kite-tow fishing game in the browser. You fish from a little boat under a rainbow kite: the kite tows your lure, sonar rings spread from the bobber, and hooking a fish the instant a ring crosses it builds a Perfect Ring combo that multiplies the catch's value.

Bounty: https://make.fun/bounty/best-fishing-game-20261213-1200

## How it plays

1. Pick one of **9 waters** (Sunspill Bay, Papaya Channel, Coral Postcard, Mangrove Maze, Kitewind Strait, Amber Lagoon, Moonmilk Deep, Volcano Shelf, Aurora Trench) with keys 1-9. Weather shifts bite speed and rarity each day.
2. **Hold mouse / SPACE** to charge the cast along its orange dotted arc, release to throw. Steer the **kite with A/D** to tow the lure where you want it — farther casts meet bigger, rarer fish.
3. Watch the **sonar rings** spread from the bobber. On **BITE!**, hook inside the window: the closer a ring is to the fish, the higher your **Perfect Ring combo (x1–x5)** and the more the catch is worth.
4. **Fight** the fish underwater: hold to reel, release when the tension needle enters the red or the fish surges, or the line snaps. Nine **legendary fish** (Queen Sunspill, Admiral Kitewind, the Aurora Leviathan…) fight hardest.
5. Every catch is counted on a catch card and in the **90-species atlas logbook** (10 species per water, five rarity tiers, best weights).
6. At the **market**, sell the creel for the day's worth, buy from the **20-bait wall** and **15-rod rack**, chase **15 quests**, then start the next of **14 days**. Day 14 is the Atlas Weigh-In: your heaviest fish is your glory.

Keyboard and mouse both play the whole game (Q cycles bait, E cycles rod, L logbook, M market). WebAudio bleeps, localStorage save. Original code, names and art; no libraries, no network requests — static files under `game/` only.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Hand-in (writes `out/` with `game/`, `screenshots/` and `dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell and canvas
- `game/src/data.js` — 9 waters, 90 species, 20 baits, 15 rods, 15 quests, weather
- `game/src/main.js` — season state, kite-tow cast / ring hook / fight logic, cast/fight/catch/market/logbook rendering, input, audio
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit dossier library, unchanged
- `screenshots/` — four real renders of the game (cast, fight, catch + logbook, market)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
