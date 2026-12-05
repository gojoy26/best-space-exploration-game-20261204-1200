# STARFALL SURVEY

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/gojoy26/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/gojoy26/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)

A complete 2D space exploration game that runs offline from static files.
You are the captain of a survey ship charting an unmapped star system:
fly between six planets, scan each one, haul resources home — and mind
your fuel, because the void does not give second chances.

## The mission

Survey all **6 planets** and bring home **120 units of resource**
(ore, ice, gas) before your fuel or hull runs out.

| Planet | World | Rich in |
| --- | --- | --- |
| THALASSA | Ocean world | Ice |
| CINDER | Volcanic plains | Ore |
| PALE | Frozen mirror | Ice |
| VERDANT | Garden world | Relic |
| GALE | Banded gas giant | Gas |
| RUIN | Dead arcology | Relics |

## How to play

- **W A S D / Arrow keys** — thrust the ship (burns fuel)
- **Mouse click** — set an autopilot waypoint; click near a planet to fly to it
- **E** (or click a nearby planet) — scan it when in range (takes 3 seconds)
- **P / Esc** — pause · **R** — restart after a win or loss · **Enter** — launch

Dock at **HAVEN STATION** to refuel and repair. The asteroid belt between
CINDER and PALE will batter your hull — steer around it or pay the price.
Every scan pays credits and fills the discovery log; relics on VERDANT and
RUIN are worth a fortune to the First Survey archive.

Win by surveying all six worlds with 120 units aboard. Lose if your hull
hits zero or you run dry adrift between the stars.

## Running it

Serve `game/` with any static server and open `game/index.html`, or:

```sh
node serve.ts   # http://localhost:8080
```

Screenshots are deterministic staged renders of the game's own code:
`?shot=start|play|scan|end&seed=1`.

## Tech

Vanilla Canvas 2D, no libraries, no network requests, no external assets —
every planet, star and ship is drawn procedurally. The star system is built
from a seeded RNG (`seed=1`), so every replay builds the same sky.
Source is split by job: `config.js` (tuning), `world.js` (physics, scan,
win/lose), `render.js` (all drawing), `input.js` (keyboard/mouse),
`shots.js` (screenshot staging), `main.js` (loop and wiring).

MIT licensed. Built for the make.fun
[best space exploration game](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
bounty.
