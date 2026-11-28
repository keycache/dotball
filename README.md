# Dotball

A small, client-side top-down soccer match simulation (React + TypeScript + Vite + Canvas 2D + Tailwind CSS).

## Requirements

- Node.js 20.19+ (or 22.12+)

## Commands

| Command              | Description                               |
| -------------------- | ----------------------------------------- |
| `npm install`        | Install dependencies                      |
| `npm run dev`        | Start the dev server                      |
| `npm run build`      | Type-check and build to `dist/`           |
| `npm run preview`    | Preview the production build              |
| `npm run typecheck`  | Run the TypeScript checks                 |
| `npm run lint`       | Run ESLint                                |
| `npm run format`     | Format with Prettier                      |
| `npm test`           | Run tests once (Vitest)                   |
| `npm run test:watch` | Run tests in watch mode                   |
| `npm run deploy`     | Build and publish `dist/` to GitHub Pages |

## Deployment (GitHub Pages)

The site is served from `https://<user-name>.github.io/dotball/`, so Vite's `base` is set to `/dotball/` in `vite.config.ts`.

`npm run deploy` builds the app and publishes `dist/` to the `gh-pages` branch with the `gh-pages` package. `public/.nojekyll` is copied into `dist/` so GitHub Pages skips Jekyll processing. This pushes to the remote `origin`, so run it only when you intend to publish.

One-time setup: in the repository settings, set **Pages → Source** to the `gh-pages` branch (root).

## Layout

- `src/app` — application shell
- `src/game/models` — core game types and pitch coordinate constants (`FIELD_LENGTH`, `FIELD_WIDTH`)
- `.data/docs` — specification and implementation plan

## Extending the game

Tunable gameplay numbers (speeds, pass/shot/tackle behaviour, half length, goal pause) live in `src/game/config/constants.ts`; probability formulas are in `src/game/systems/probabilities.ts`.

### Add a formation

1. Create `src/data/formations/<id>.json` with `id`, `name` and exactly 11 `slots` (`id`, `position`, `x`, `y`). `x` runs 0 (own goal) to 1 (opponent goal) and `y` 0 to 1 across the pitch, both relative to the team's attacking direction.
2. Import it in `src/data/loadTeams.ts` and add it to the `FORMATIONS` list.

### Add a country and roster

1. Create `src/data/teams/<country>.json` with `id`, `country`, `shortName`, `primaryColor`, `secondaryColor`, `goalkeeperColor`, `formationId` and 11 `players`. Each player has a unique `id`, `firstName`, `lastName`, `position`, a `rating` from 1 to 100 and the `slot` id of the formation slot they start in.
2. Import it in `src/data/loadTeams.ts` and use `buildTeam(data, FORMATIONS)` in the `TEAMS` pair. Nothing in the simulation needs to change; the loader validates the file and throws a clear error if it is malformed.

### Add a player attribute

1. Add the field to the roster JSON and to `RosterData` and `PlayerDefinition` (`src/game/models/types.ts`), and copy it across in `buildTeam`.
2. Use it in a probability function in `src/game/systems/probabilities.ts` (today only `rating` is used) and pass it from the system that calls that function.
3. Add a test next to the probability function.

### Reproducible matches

`new Simulation(TEAMS, 1, createRandom(seed))` is fully deterministic for a given seed. The regression tests in `src/game/engine/matchRegression.test.ts` use fixed seeds.
