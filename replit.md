# High Speed Lynx

A fast-paced HTML5 Canvas arcade platformer imported from `https://github.com/393460-ai/gameapp`, expanded to a 16-act campaign across five worlds, with a live PostgreSQL leaderboard and about page.

## Run & Operate

- `artifacts/api-server: API Server` — Express API serving `/api/scores`, `/api/scores/summary`, and `/api/healthz`
- `artifacts/high-speed-lynx: web` — React + Vite frontend at `/` embedding the imported HTML5 Canvas game engine (`public/game.html`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from `lib/api-spec/openapi.yaml`
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + HTML5 Canvas game engine (`artifacts/high-speed-lynx/public/game.html`)
- API: Express 5 (`artifacts/api-server`)
- DB: PostgreSQL + Drizzle ORM (`lib/db/src/schema/scores.ts`)
- Validation: Zod (`zod/v4`), Orval OpenAPI codegen (`lib/api-spec/openapi.yaml`)

## Where things live

- `artifacts/high-speed-lynx/public/game.html` — HTML5 Canvas game engine (converted from `game.php`, wired to `/api/scores`) with the 16-act campaign
- `artifacts/high-speed-lynx/src/` — Main Menu (`/`), Game Stage (`/play`), Live Leaderboard (`/leaderboard`), About (`/about`)
- `artifacts/api-server/src/routes/scores.ts` — Leaderboard GET/POST and summary endpoints
- `lib/db/src/schema/scores.ts` — `scores` table definition
- `lib/api-spec/openapi.yaml` — OpenAPI contract for scores and health endpoints

## Architecture decisions

- The original `game.php` engine remains the foundation in `artifacts/high-speed-lynx/public/game.html`; PHP session/JSON calls use URL params + `/api/scores`. The campaign adds five-world progression, saved Air Dash and Ground Slam unlocks, touch controls, and stage-specific mechanics while preserving the established movement and save/checkpoint behavior.
- Scores are persisted in PostgreSQL (`scores` table) rather than a flat `data/leaderboard.json` file so they survive restarts and deployments, pre-seeded with the original repository's leaderboard entries.

## Product

- Main Menu with player name persistence and live top-score summary
- 16-act HTML5 Canvas platformer across five worlds, with coins, Dash, Air Dash, Ground Slam, checkpoints, touch controls, and world bosses
- Live auto-refreshing Leaderboard highlighting the current player
- About page with controls, build story, credits (Myles Whitton), and contact
