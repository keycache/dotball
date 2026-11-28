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
