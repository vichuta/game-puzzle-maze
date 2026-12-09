# Wire Maze

![Wire Maze: level select](docs/images/banner.png)

**▶ Play online: https://vichuta.github.io/game-puzzle-maze/**

A grid-path puzzle prototype for kids (40 levels, Nuxt 3 + Tailwind). Bot hacks into a circuit board to reboot the Core: **draw one path, grab every chip, reach the Core.** You can't step on a cell twice, and nothing is lost by stepping back.

## Screenshots

| Boosts: one step, many cells | Spin Nodes turn the unused wires |
|---|---|
| ![Boost level: step counter shows Boost −4](docs/images/gameplay-boost.png) | ![Spin Node level partly solved](docs/images/gameplay-spin.png) |
| **Everything together (Chapter 7)** | **A popup teaches each new tile** |
| ![Wires, spins, portals and key chips in one level](docs/images/gameplay-mixed.png) | ![Wire tutorial popup with a live demo](docs/images/tutorial-popup.png) |

**How to Play page** (`#guide`): rules, every action, feedback and a live demo of every tile

![How to Play page](docs/images/how-to-play.png)

**Level gallery**: 8 chapters, 40 levels, every map is checked by the solver

![Level gallery with map previews](docs/images/level-gallery.png)

## Tiles

| Tile | Rule |
|---|---|
| Data Chip | collect them all, any order |
| Key Chip 1 2 3 | collect in number order |
| Firewall ✕ | blocks the way, so a helper tile is the way round |
| Wire ═ ║ ╗ | enter at an open end, leave by the other end |
| Spin Node ↻ | turns every wire you haven't used yet 90° clockwise |
| Boost » | slides to the end of the arrows, and the whole slide counts as 1 step |
| Portal | jump to the same colour, then pick a direction |

## What it teaches

Grade 3–5 (CSTA 1B), with a bonus chapter for lower secondary: planning a sequence, ordering rules, breaking a board into sub-goals, predicting rule effects, debugging by stepping back, and comparing routes by step count. The in-game **For Teachers** page (`#teachers`) has the learning outcomes and the CSTA mapping.

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3300
pnpm test         # engine rules + all 40 levels verified by the solver
pnpm artifact     # one self-contained file: artifact/index.html
node scripts/readme-shots.cjs   # re-take the screenshots above (after pnpm artifact; uses Edge)
```

- `game/wire-maze/`: pure TS. Rules (`engine.ts`), `solver.ts`, level data, tutorials, curriculum/LO mapping
- `components/wire-maze/`: props-only Vue components. `composables/useWireMaze.ts` holds state
- `scripts/gen-levels.ts`: level generator and difficulty curation (regenerates `levels/data.ts`). Routes follow shapes, every on-route helper tile must be needed, and Boosts are 3–6 cells long
