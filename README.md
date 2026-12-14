# AutoBiz

AutoBiz turns a founder's plain-language idea into a structured app blueprint, then (in later
phases) builds, previews, deploys, and markets it.

This repository holds the AutoBiz platform: a Turborepo monorepo with a Next.js 16 web app, an
Express 5 API, and shared packages. See [`docs/SPEC.md`](docs/SPEC.md) for the full technical
specification and [`docs/rules`](docs/rules) for mandatory coding rules.

## Prerequisites

- **Node.js** `>= 24`
- **pnpm** `12` (`corepack enable` or `npm i -g pnpm`)
- Access to a PostgreSQL 17 database with `pgvector` (Supabase)

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy the example env files and fill in your credentials (real `.env*` files are git-ignored):

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

- `apps/api/.env` uses `DATABASE_URL` (Supabase transaction pooler, port `6543`, `prepare: false`) at runtime and `DATABASE_URL_SESSION` (Supabase session pooler, port `5432`) for Drizzle migrations.
- `apps/web/.env.local` points `NEXT_PUBLIC_API_URL` at `http://localhost:4000` in local development.

### 3. Run database migrations

```bash
pnpm db:migrate
```

This enables `pgvector` (`CREATE EXTENSION IF NOT EXISTS vector`) and creates all 16 platform tables, enums, constraints, and the HNSW cosine index on `embeddings`.

### 4. Start development servers

```bash
pnpm dev
```

- Web app: `http://localhost:3000`
- API server: `http://localhost:4000` (`GET /api/health` for liveness)

Or run a single app:

```bash
pnpm --filter @autobiz/api dev
pnpm --filter @autobiz/web dev
```

## Common commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Run web and API dev servers via Turborepo |
| `pnpm build` | Build all packages and apps |
| `pnpm lint` | Run ESLint 10 across all workspaces |
| `pnpm typecheck` | Run TypeScript 6 strict checks across all workspaces |
| `pnpm test` | Run Vitest suites (DB tests skip automatically if `DATABASE_URL` is unset) |
| `pnpm db:generate` | Generate Drizzle SQL migrations from `apps/api/src/db/schema` |
| `pnpm db:migrate` | Apply Drizzle migrations to PostgreSQL |
| `pnpm db:seed` | Seed database fixtures |
| `pnpm format` | Format codebase with Prettier 3 |

## Monorepo layout

- `apps/web` (`@autobiz/web`) — Next.js 16 App Router, React 19, Tailwind CSS 4, shadcn/ui
- `apps/api` (`@autobiz/api`) — Express 5, Better Auth 1.7, Drizzle ORM 0.45, PostgreSQL + pgvector
- `apps/mobile` (`@autobiz/mobile`) — Expo SDK 58 placeholder (later phase)
- `packages/config` (`@autobiz/config`) — Shared tsconfig, ESLint 10 flat presets, Prettier config
- `packages/schemas` (`@autobiz/schemas`) — Zod 4 HTTP API contracts, SSE event schemas, `BlueprintSchema`
- `packages/types` (`@autobiz/types`) — Shared cross-app domain types
- `packages/stores` (`@autobiz/stores`) — Shared Zustand 5 stores
- `packages/api-client` (`@autobiz/api-client`) — Typed fetch client, TanStack Query v5 hooks, SSE helper
