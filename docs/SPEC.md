# AutoBiz Platform — Technical Specification (30% implementation)

This file is the single source of truth for the code in this repository **and** for the
project report (`AutoBiz C1-C5.docx`). The report and the code must say the same thing. If you
change a decision here, the report must change too, and the other way round.

Read before coding: `docs/rules/types.md`, `docs/rules/state-management.md`, `docs/rules/comments.md`.

---

## 1. Scope of the 30% build

| Report module | What is built now | Report requirements covered |
|---|---|---|
| Module 5 – Platform Backend Infrastructure | Sign-up / sign-in / sign-out, sessions, workspaces (create, list, switch, members & roles), projects, encrypted API-key vault, audit log | FR1.1, FR1.2, FR1.3, FR1.6, FR2.1, FR2.2, FR2.3, FR3.1, FR14.1, FR14.2, FR14.5 |
| Module 2 – Requirement Parsing & App Schema Generator | Natural-language prompt → structured, Zod-validated **blueprint** of the app to generate; versioned blueprints; review & approve; re-prompt to revise; retrieval of similar example blueprints with pgvector | FR3.2, FR3.6, FR4.1, FR4.2, FR4.3, FR4.4, FR4.5 (approval only; Daytona provisioning is out of scope) |
| Module 1 – Core AI Agent Orchestration Runtime | Agent "Byte": per-project chat threads, LangGraph run state machine, background job dispatch via Upstash QStash, live progress + token streaming to the browser over SSE | FR5.3, FR5.7 |
| Module 8 – Product Telemetry (PostHog) | PostHog for the **platform itself**: product analytics, error tracking, and LLM (AI) analytics | FR13.2 (funnel definition), FR13.3 (exception capture) — applied to the platform |
| Module 3 + 6 slice – Website builder (Section 13) | After approval Byte writes a small Next.js site, runs it in a Daytona sandbox and shows it live in the Preview tab; chat edits (with an element picked in the preview) change the running site; PDF/DOCX/TXT/MD/CSV/JSON and image uploads feed the model | FR5.1, FR5.2 (Daytona preview through the API proxy instead of signed URLs), FR5.3, FR5.5, FR6.1, FR6.2, FR6.5, and two new requirements: FR3.7 (upload documents and images; text is parsed for the AI) and FR5.9 (pick an element in the preview and send it to the chat) |

Out of scope for 30%: the rest of Daytona sandboxes (Module 3: snapshots, quotas, multi-file
apps), self-healing (4) beyond one compile-error repair, the rest of the live canvas (6),
BYOA deployment (7), video (9), social (10), Expo mobile app (11 — only an empty `apps/mobile`
placeholder), deployment-gate Playwright suite (12). Email OTP / social login / Resend are
described in the report but not built yet; only email + password is built.
The **user interface of every module** is built anyway (complete screens with sample data, see
Section 12), so the whole product can be navigated; only the 30% modules above have working
back ends.

---

## 2. Two separate stacks

| | AutoBiz platform (this repo) | Apps that AutoBiz generates for founders |
|---|---|---|
| Frontend | Next.js 16 (App Router), React 19 | Next.js |
| Backend | Express 5 on Node.js 24+ | Convex functions |
| Database | Supabase PostgreSQL 17 + pgvector | Convex |
| ORM | Drizzle ORM 0.45 + drizzle-kit | — |
| Auth | Better Auth 1.7 (email+password, organization plugin) | Clerk |
| AI | OpenRouter via LangChain/LangGraph + Vercel AI SDK | — |

The platform never uses Convex or Clerk. Convex + Clerk only appear inside generated blueprints.

---

## 3. Libraries (latest stable at build time)

**Monorepo:** Turborepo 2, pnpm workspaces, TypeScript 6 (strict), ESLint 10, Prettier 3.

**Web (`apps/web`):** next 16, react 19, tailwindcss 4 + shadcn/ui, lucide-react, zustand 5
(client/UI state and sharing data between components), @tanstack/react-query 5 (server data:
fetching, caching, mutations), react-hook-form 7 + zod 4, better-auth (client), posthog-js.

**API (`apps/api`):** express 5, better-auth 1.7, drizzle-orm 0.45 + drizzle-kit, postgres
(postgres.js), @langchain/langgraph + @langchain/openai + @langchain/core, ai 7 +
@openrouter/ai-sdk-provider, @upstash/qstash, @upstash/redis, @upstash/ratelimit, posthog-node,
@posthog/ai, helmet, cors, pino + pino-http, zod 4.

**Testing:** vitest (unit + integration), supertest (Express integration), msw (mock OpenRouter),
@playwright/test (Chromium only, end-to-end).

**Mobile (later):** Expo SDK 58 / React Native, NativeWind — shares `packages/*`.

---

## 4. AI models (OpenRouter)

| Purpose | Model | Notes |
|---|---|---|
| Chat, blueprint and website code generation | `meta/muse-ember-1.1` (primary, paid: $0.07 / $0.35 per million input / output tokens) | 1M context; the `:free` variant no longer exists |
| Automatic fallback | `nvidia/nemotron-3.5-super-vl:free`, then `z-ai/glm-5.3:free` | Sent with OpenRouter's `models` fallback array; used when the primary is rate-limited or region-blocked (Muse Ember's providers refuse some regions) |
| Website code fallback | `z-ai/glm-5.3` (paid, about $0.002 per page), then `nvidia/nemotron-3.5-super-vl:free` | `OPENROUTER_SITE_FALLBACK_MODELS`; GLM answers in seconds, the free reasoning model takes over a minute |
| Embeddings | `nvidia/nemotron-3.5-embed-1b:free` | Request `dimensions: 1024`; stored in pgvector `vector(1024)` with an HNSW cosine index |

All model ids come from env vars (`OPENROUTER_CHAT_MODEL`, `OPENROUTER_FALLBACK_MODELS`
comma-separated, `OPENROUTER_EMBED_MODEL`, `EMBEDDING_DIMENSIONS=1024`). OpenRouter base URL:
`https://openrouter.ai/api/v1`. Every LLM call has a timeout and up to 2 retries with backoff.

**Cost rule (budget: $10 of credits).** Prompts are short and give the model one small task:
system prompts stay under ~120 words, the website task is one file (`app/page.tsx`), uploaded
document text is cut to 4,000 characters per run, edits send only the current page plus the
picked element, code calls set `max_tokens` 10,000 and reasoning
effort `low`. Fixed files (package.json, layout, config, inspector script) come from a template,
never from the model. Replies after a build or edit are templated (no extra LLM call).

How the two AI libraries split the work:
- **LangGraph (LangChain TS)** runs the agent's workflow state machine (Section 7). LLM calls
  inside it use `ChatOpenAI` from `@langchain/openai` pointed at OpenRouter, with
  `.withStructuredOutput(BlueprintSchema)` for the blueprint. Embeddings use `OpenAIEmbeddings`
  pointed at OpenRouter.
- **Vercel AI SDK** (`streamText` + `@openrouter/ai-sdk-provider`) streams Byte's
  conversational reply tokens to the chat over SSE.

---

## 5. Monorepo layout

```
codebase/
├── apps/
│   ├── web/                Next.js platform UI (port 3000)
│   │   ├── app/            routes: (auth)/sign-in, (auth)/sign-up, (app)/w/[workspaceSlug]/...,
│   │   │                   (app)/w/[workspaceSlug]/p/[projectId]  (builder: chat + blueprint)
│   │   ├── components/     one folder per domain: auth/, workspace/, project/, chat/,
│   │   │                   blueprint/, settings/, layout/, ui/ (shadcn primitives)
│   │   ├── stores/         web-only Zustand stores, one folder/file per domain
│   │   ├── types/          types shared by 2+ files inside web only
│   │   └── lib/            auth client, query client, posthog, sse helper
│   ├── api/                Express platform API (port 4000)
│   │   └── src/
│   │       ├── modules/    auth/, workspace/, project/, vault/, audit/, chat/, agent/,
│   │       │               blueprint/, telemetry/   (each: routes, service, repository)
│   │       ├── db/         drizzle schema (split by domain), migrations, client, seed
│   │       ├── ai/         OpenRouter chat model, embeddings, prompts
│   │       ├── jobs/       QStash publisher + verified job handler
│   │       ├── middleware/ requireAuth, requireRole, validate (zod), rateLimit, errors
│   │       └── types/      types shared by 2+ files inside api only
│   └── mobile/             Expo app — placeholder only in the 30% build
├── packages/
│   ├── types/              types shared by 2+ apps, one file per domain
│   ├── schemas/            zod schemas shared by apps (API contract, BlueprintSchema)
│   ├── stores/             Zustand stores shared by web and mobile (one per domain)
│   ├── api-client/         typed fetch client + TanStack Query hooks for web and mobile
│   └── config/             shared tsconfig, eslint, prettier presets
├── e2e/                    Playwright tests
└── docs/                   this spec + coding rules
```

Placement rules (from `docs/rules`):
- A type used in one file stays in that file; used by 2+ files of one app → that app's
  `types/`; used by 2+ apps → `packages/types/`. Files named by domain. Move up, never copy.
- Components live in domain-named folders. Stores are named by domain.
- **No prop drilling**: domain data is read from the domain store or a TanStack Query hook.
  Only presentational primitives in `components/ui/` take props (label, onClick, variant...).
- Zustand: store not exported; export atomic selector hooks + one `use<Domain>Actions()`;
  actions are events (`messageSent`, `blueprintApproved`), not setters.
- Comments: short, simple, `//` only, explain the big picture.

---

## 6. Database (Supabase PostgreSQL + Drizzle)

Connection: runtime uses the transaction pooler (`DATABASE_URL`, port 6543, `prepare: false`);
migrations use the session pooler (`DATABASE_URL_SESSION`, port 5432). pgvector is enabled by a
migration (`create extension if not exists vector`). All ids are UUID (`gen_random_uuid()`),
all timestamps `timestamptz` in UTC.

Tables built now (names match the report's data dictionary):

| Table | Owner | Key columns |
|---|---|---|
| `users` | Better Auth | id, name, email (unique), email_verified, image, terms_accepted_at, terms_accepted_ip, created_at, updated_at |
| `sessions` | Better Auth | id, user_id → users, token (unique), expires_at, ip_address, user_agent, active_workspace_id |
| `accounts` | Better Auth | id, user_id → users, provider_id, account_id, password (hash), created_at |
| `verifications` | Better Auth | id, identifier, value, expires_at |
| `workspaces` | Better Auth organization plugin | id, name, slug (unique), plan (default `free`), created_at |
| `workspace_members` | organization plugin | id, workspace_id → workspaces, user_id → users, role (`owner` \| `editor` \| `viewer`), joined_at; unique(workspace_id, user_id) |
| `workspace_invitations` | organization plugin | id, workspace_id, email, role, status, expires_at, inviter_id |
| `audit_logs` | platform | id, workspace_id, actor_id, action, target_type, target_id, metadata jsonb, timestamp (append-only) |
| `projects` | platform | id, workspace_id, name (unique per workspace), description, status (`draft` \| `blueprint_ready` \| `approved`), created_by, created_at, updated_at |
| `blueprints` | platform | id, project_id, version (int, unique per project), status (`draft` \| `approved` \| `superseded`), source_prompt, content jsonb (BlueprintSchema), created_by, created_at, approved_at |
| `api_credentials` | platform | id, workspace_id, provider, label, ciphertext, iv, auth_tag, last4, created_by, created_at (AES-256-GCM, key from `VAULT_ENCRYPTION_KEY`) |
| `chat_threads` | platform | id, project_id, title, created_by, created_at |
| `chat_messages` | platform | id, thread_id, role (`user` \| `assistant` \| `system`), content, run_id, attachments jsonb (`[{ fileId, name, kind }]`), element jsonb (picked preview element or null), created_at |
| `agent_runs` | platform | id, project_id, thread_id, kind (`blueprint` \| `build` \| `edit`), status (`queued` \| `running` \| `succeeded` \| `failed`), current_step, error, attempts, created_at, finished_at |
| `agent_run_events` | platform | id (bigserial), run_id, type (`step` \| `token` \| `blueprint` \| `code` \| `site` \| `error` \| `done`), payload jsonb, created_at |
| `project_files` | platform | id, project_id, uploaded_by, name, mime, size, kind (`document` \| `image`), text (extracted, max 50,000 chars), data bytea, created_at |
| `project_sites` | platform | project_id (PK), sandbox_id, status (`building` \| `ready` \| `error` \| `stopped`), files jsonb (path → source of generated files), error, built_at, updated_at |
| `embeddings` | platform | id, workspace_id (null for global examples), project_id, source_type (`example_blueprint` \| `blueprint` \| `prompt`), source_id, content, embedding vector(1024) (HNSW, cosine), created_at |

Seed: 6 global example blueprints (e.g. bakery storefront, gym booking, SaaS CRM, clinic
appointments, restaurant ordering, freelancer portfolio) with their embeddings, used for retrieval.

---

## 7. Agent runtime (Module 1 + 2)

1. `POST /api/projects/:projectId/runs` with `{ threadId?, prompt }` → validates, stores the user
   message, creates `agent_runs` (queued), publishes a QStash message to
   `POST /api/internal/jobs/agent-run` (signature verified with QStash `Receiver`), returns
   `202 { runId, threadId }` immediately (report CON-8: long jobs never run inside the request).
2. The job handler runs the **LangGraph** graph:
   `understand_request → retrieve_examples (pgvector top-3) → generate_blueprint
   (withStructuredOutput) → validate (Zod; on failure up to 2 repair attempts) →
   persist_blueprint (new draft version; older draft → superseded) → reply (AI SDK streamText)`.
3. Every step writes an `agent_run_events` row and pushes it to live SSE subscribers.
4. `GET /api/runs/:runId/events` is an SSE stream (`text/event-stream`). It replays stored
   events after `Last-Event-ID`, then streams live ones, then closes on `done`/`error`.
5. Local development uses the QStash **local mode** server (`npx @upstash/qstash-cli dev`);
   tests use `JOB_DISPATCH=inline` (handler called directly, no QStash).
6. Approving: `POST /api/projects/:projectId/blueprints/:blueprintId/approve` (owner/editor,
   body `{ threadId? }`) → blueprint `approved`, project `approved`, audit log, PostHog event,
   then a **build** run starts in that thread (Section 13) and the response returns its
   `{ runId, threadId }`.
7. Run kinds: `blueprint` (steps above), `build` and `edit` (Section 13). `POST .../runs` picks
   the kind: `target: "blueprint"` (blueprint tab requests) → blueprint; otherwise a project
   whose blueprint is approved gets `edit` (or `build` when no site exists yet), any other
   project gets `blueprint`. The body may carry `attachmentIds[]` (max 5 uploaded files) and
   `element` (the element picked in the preview).
8. **Build at once (no approval step).** A chat prompt that becomes a `blueprint` run (not a
   `target: "blueprint"` revision) is an auto-build run: when the blueprint is saved, the server
   approves it itself (same effects as item 6) and starts a `build` run in the same thread. That
   build run stores no user message (the founder's prompt already shows), and the blueprint
   run's `done` event carries `nextRun: { runId, threadId, kind }` so the web app follows the
   build without a click. The blueprint reply ends with the fixed sentence "Building the live
   site now. It will appear in the Preview tab." (streamed as a token; not for revisions).

**BlueprintSchema** (in `packages/schemas/blueprint.ts`) describes the app to generate:
`appName, summary, targetUsers[], stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
pages[] { name, route, purpose, protected, components[] }, dataModel[] { table, fields[] { name,
type, required, unique? }, relations[] }, roles[] { name, permissions[] }, features[] { name,
description, priority: must|should|could }, integrations[], acceptanceCriteria[]`.

---

## 8. HTTP API (Express, all JSON, all under `/api`)

Auth (Better Auth handler mounted at `/api/auth/*`): sign-up/email, sign-in/email, sign-out,
get-session, organization endpoints.

| Method & path | Role | Purpose |
|---|---|---|
| GET `/api/me` | any signed-in | current user + workspaces |
| GET/POST `/api/workspaces` | signed-in | list / create workspace (creator = owner) |
| POST `/api/workspaces/:id/activate` | member | switch active workspace |
| GET `/api/workspaces/:id/members`, POST invite, PATCH role, DELETE | owner | members & roles |
| GET/POST `/api/workspaces/:id/projects` | viewer / editor | list / create project |
| GET `/api/projects/:projectId` | viewer | project detail + latest blueprint |
| GET `/api/projects/:projectId/blueprints` | viewer | version history |
| POST `/api/projects/:projectId/blueprints/:blueprintId/approve` | editor | approve |
| GET/POST `/api/projects/:projectId/threads`, GET `/api/threads/:threadId/messages` | viewer / editor | chat threads |
| POST `/api/projects/:projectId/runs` | editor | start agent run (202) `{ threadId?, prompt, target?, attachmentIds?, element? }` → `{ runId, threadId, kind }` |
| GET/POST `/api/projects/:projectId/files` | viewer / editor | list / upload files (multipart field `files`, max 5 files, 10 MB each) |
| GET `/api/files/:fileId/content` | viewer | file bytes (images in chat chips) |
| GET `/api/projects/:projectId/site` | viewer | website state + generated files; `?wake=1` restarts a stopped sandbox |
| POST `/api/projects/:projectId/site/build` | editor | rebuild the website (starts a `build` run) |
| ANY `/preview/:projectId/*` on port 4100 | public (like the sandbox URL) | reverse proxy to the project's Daytona sandbox (HTTP + HMR websocket) |
| GET `/api/runs/:runId/events` | viewer | SSE progress stream |
| GET/POST/DELETE `/api/workspaces/:id/credentials` | owner | API-key vault (returns only `last4`) |
| GET `/api/workspaces/:id/audit-logs` | owner | audit log |
| POST `/api/internal/jobs/agent-run` | QStash signature | job handler |
| GET `/api/health` | public | liveness |

Errors: `{ error: { code, message, details? } }`. Validation with Zod at every boundary
(prompts 1-4,000 characters, FR3.2; project names 3-60 characters, FR3.1).
Account protection: 5 failed sign-ins in a row lock the account for 15 minutes (FR1.2, per-email
counter in Upstash Redis, HTTP 429 `ACCOUNT_LOCKED`). Audit trail also records `consent.accepted`
at sign-up (FR1.6) and every denied request as `access.denied` (FR14.1).
Rate limits (Upstash Ratelimit, sliding window): auth 10/min/IP, runs 20/hour/user, general
120/min/user. Security: helmet, CORS limited to `WEB_ORIGIN` with credentials, HTTP-only secure
session cookies, no secrets in logs.

---

## 9. Telemetry (Module 8, PostHog EU cloud)

- Web: `posthog-js` (host `https://eu.i.posthog.com`), pageviews, `identify(user.id)`, group by
  workspace, exception autocapture.
- API: `posthog-node`; Express error middleware calls `captureException`; business events:
  `user_signed_up`, `workspace_created`, `project_created`, `prompt_submitted`,
  `blueprint_generated`, `blueprint_approved`, `site_built`, `site_edited`, `agent_run_failed`.
- LLM analytics: `@posthog/ai` LangChain callback handler + AI SDK tracing → `$ai_generation`
  events (model, tokens, latency, cost). `@posthog/ai/vercel` `withTracing` supports AI SDK
  v5/v6 models only; AI SDK v7 models (`specificationVersion: "v4"`) are passed through
  unwrapped so the streaming reply still works while LLM tracing is unavailable for it.
- Funnel (FR13.2): `user_signed_up → prompt_submitted → blueprint_generated → blueprint_approved`;
  a pure `calculateFunnel()` util is unit-tested (ATC-08).
- PII: never send prompt text to PostHog for anonymous users; mask emails in error events.

---

## 10. Testing (matches report Chapter 5)

| ID | Test | Tool |
|---|---|---|
| ATC-01 | Blueprint schema validation (valid, malformed, repair) | Vitest |
| ATC-07 | AES-256-GCM vault encrypt/decrypt, tamper detection | Vitest |
| ATC-08 | Funnel conversion calculation | Vitest |
| ATC-16 | Role enforcement (viewer cannot approve/run/manage keys) | Vitest + Supertest |
| — | Agent run pipeline with mocked OpenRouter | Vitest + MSW |
| ATC-17 | Sign-up with consent reaches the dashboard | Playwright |
| ATC-18 | Prompt → generated blueprint → approve (preview step skipped in 30%) | Playwright |
| — | File parsing (PDF, DOCX, text), site prompt size limits, lucide icon guard, run-kind choice | Vitest |

Philosophy: test critical behaviour that tends to break, not everything.

---

## 11. Environment variables

`apps/api/.env`: DATABASE_URL, DATABASE_URL_SESSION, BETTER_AUTH_SECRET, BETTER_AUTH_URL,
WEB_ORIGIN, OPENROUTER_API_KEY, OPENROUTER_CHAT_MODEL, OPENROUTER_FALLBACK_MODELS,
OPENROUTER_EMBED_MODEL, EMBEDDING_DIMENSIONS, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN,
QSTASH_URL, QSTASH_TOKEN, QSTASH_CURRENT_SIGNING_KEY, QSTASH_NEXT_SIGNING_KEY, JOB_DISPATCH
(`qstash` | `inline`), API_PUBLIC_URL, POSTHOG_PROJECT_TOKEN, POSTHOG_HOST, VAULT_ENCRYPTION_KEY,
DAYTONA_API_KEY, OPENROUTER_SITE_MODEL (defaults to `meta/muse-ember-1.1`),
OPENROUTER_SITE_FALLBACK_MODELS, PREVIEW_PORT (4100), PREVIEW_PUBLIC_URL.
`apps/web/.env.local` also: NEXT_PUBLIC_PREVIEW_URL (defaults to `http://localhost:4100`).
`apps/web/.env.local`: NEXT_PUBLIC_API_URL, NEXT_PUBLIC_POSTHOG_KEY, NEXT_PUBLIC_POSTHOG_HOST.
Every app ships a `.env.example` with names only. Real `.env` files are git-ignored.

---

## 12. UI (whole platform, built from the Pencil designs)

The web app implements **every screen of the Pencil canvas** (`../designs/autobiz-builder.pen`,
exports in `../designs/exports/ui_*.png`, exact HTML for 13 screens in
`../designs/handoff/html/`). Export PNGs are 2160x1440 = **1.5x** of the 1440x960 design frame, so
every pixel measurement taken from a PNG is divided by 1.5. Dark theme (`lovable` tokens) is the
default; the primary action colour is the green `ab-accent` (#89C491) with dark text.

**Data sources.** Screens of the 30% modules use the real API (Section 8). Screens of later
modules are complete, clickable UI driven by typed **sample data** in `apps/web/lib/sample/`
(the "Crumb & Co." bakery story from the designs). Interactions that only change what is on
screen work locally (switching tabs and views, opening dialogs and menus, selecting items,
editing drafts, stepping through a sample session such as inserting a sample clip in the video
editor). Actions that would reach an outside service (deploy, publish, post, schedule, generate
or export video, connect a social account, OAuth sign-in, password-reset e-mail) show a toast
naming the module that will deliver them, and never fake a success.

### 12.1 Shell and navigation
| Element | Design | Behaviour |
|---|---|---|
| Expanded sidebar (248 px) | `ui_collapsed`, `ui_expanded`, `ui_dashboard` | Always docked on desktop (`lg+`). Mode switcher (Build / Video / Marketing), project picker ("Select a project"), workspace name, "All threads" with count, thread list with relative times, user card (avatar, name, e-mail, plan badge, workspace switcher menu). Real data: workspaces, projects, threads. |
| Responsive sidebar drawer | `ui_sidebar` | On tablet and mobile (`< lg`), a top-bar menu button opens the expanded sidebar as a slide-over drawer with a dimmed backdrop and close button. No compact sidebar / floating mode rail is used. |
| Project picker | `ui_picker` | Search, project list with industry icon + type, check on current, "Create new project". Real data. |
| Thread outline | `ui_navtop` | Tick marks on the left edge of the chat, one per exchange; hover shows a tooltip with the prompt and the reply start; click scrolls to it. |

### 12.2 Routes
| Route | Screens (design) | Data |
|---|---|---|
| `/sign-in` | `ui_login` | real (Better Auth); Google/GitHub buttons → toast (OAuth later) |
| `/sign-up` | `ui_signup` | real; password strength meter; terms consent |
| `/forgot-password` | `ui_recovery` (3 steps: e-mail, 6-digit code, new password) | UI only; e-mail delivery arrives with Resend later |
| `/w/[slug]` | `ui_dashboard` (Home) | projects, AI-build count, recent activity (audit log) real; live apps, scheduled posts, reels, "Coming up this week" sample |
| `/w/[slug]/p/[projectId]` | builder: `ui_newchat`, `ui_typing`, `ui_setup` (new project dialog), `ui_chatonly`, `ui_navtop`, `ui_collapsed`, `ui_expanded`, `ui_builder`, `ui_blueprint`, `ui_mobilepreview`, `ui_sandbox`, `ui_deploy`, `ui_share` | chat, runs (SSE), blueprints, uploads, live preview (Daytona iframe), code tab, element picker real; sandbox-states gallery and deploy sheet sample |
| `/w/[slug]/p/[projectId]/analytics` | `ui_analytics`, `ui_presentation` (full-screen mode) | sample |
| `/w/[slug]/studio` | `ui_storyboard`, `ui_video`, `ui_videoclip` | sample |
| `/w/[slug]/marketing` | `ui_mkthub` | sample |
| `/w/[slug]/marketing/post` | `ui_post`, `ui_oauth` (connect dialog) | sample |
| `/w/[slug]/marketing/calendar` | `ui_calendar`, `ui_schedule` (schedule agent dialog) | sample |
| `/w/[slug]/settings` | `ui_settings` (sections: Profile, Workspace, Members & roles, Connected services, API keys, Notifications, Billing & usage, Security) | members & roles, API-key vault, audit log (+ JSON export) real; connected services, social accounts, notifications, usage sample |

The Expo mobile screens (`ui_mm1`–`ui_mm5`) belong to Module 11 and are not part of the web app.

### 12.3 Builder layout states
- **Chat only** (preview panel closed): full-width chat, max content width 776 px, top bar with
  mode rail pill, thread title switcher, history, new chat, preview-panel toggle.
- **Chat + preview**: chat column 400 px, preview panel fills the rest. Panel tabs: Preview
  (globe) and Code (`</>`); the Blueprint tab is hidden from the toolbar for now and opens only
  from "Review blueprint". New blueprints and new projects open on Preview. Toolbar: back, reload, select element, comment, device menu
  (desktop / mobile), share, publish (rocket, opens the deploy sheet; tooltip "Publish").
- **Blueprint view** (real, reached via "Review blueprint"): title + status pill ("Ready for review" / "Approved"), version
  switcher, compare, Pages & routes, Data tables, Roles & access, "Changed since vN", change
  request input, Regenerate, Approve and build.
- Agent run progress renders as the "Building your app n/N" card (one row per run step with
  done time / spinner / queued); suggestion chips under the last reply.
- **Preview tab** (real): the project's site in an iframe (`<PREVIEW_URL>/preview/<projectId>/`), framed
  as desktop or inside the phone frame for mobile devices; states "Planning your app" (blueprint run
  in progress), "Building"
  (live step list), "Waking sandbox", "Build failed" (Retry). No hard-coded storefront.
- **No approval step** (Section 7 item 8): a prompt builds the site at once. The Preview empty
  state shows "Planning your app" while the blueprint run works, then the build. Older projects
  left with only a draft blueprint get a "Build site" button there (approves and builds).
- **Code tab** (real): the generated files; while a build or edit streams, `app/page.tsx` fills
  in live.
- **Select element**: the toolbar toggle turns on picking in the iframe (hover outline, click
  to pick, Esc to stop). The picked element appears as a chip above the composer and is sent
  with the next prompt.
- **Composer attachments**: "+" opens a file picker (PDF, DOCX, TXT, MD, CSV, JSON, PNG, JPG,
  WebP, SVG; 10 MB). Files upload at once and show as removable chips; sent messages show
  them as chips too.
- **New thread**: a "+" button next to "All threads" in the sidebar and the "New chat" button in
  the chat top bar create a new thread in the current project right away; it appears at the top
  of the thread list and becomes the active chat.

---

## 13. Website builder (Module 3 + 6 slice)

**Sandbox.** One Daytona sandbox per project (`@daytonaio/sdk`, `language: "typescript"`,
`public: true`, auto-stop after 15 idle minutes, label `app=autobiz`). The site lives in
`/home/daytona/site`: a fixed template (Next.js 16, React 19, lucide-react, Tailwind via the
`@tailwindcss/browser` script, `basePath: /preview/<projectId>`) plus the generated
`app/page.tsx` and uploaded images in `public/uploads/`. `next dev` runs in a Daytona session
on port 3000. Stopped sandboxes are started again on the next build, edit or `?wake=1`.

**Preview proxy.** Browsers get a warning page from Daytona's preview domain, so the API
process proxies `/preview/:projectId/*` to the sandbox with the `X-Daytona-Skip-Preview-Warning`
header (HTTP and the HMR websocket). It listens on its **own port** (`PREVIEW_PORT`, 4100), so
generated code never runs on the API origin; cookies are stripped in both directions and
responses may only be framed by `WEB_ORIGIN` (`frame-ancestors`). The web iframe is also
sandboxed (`allow-scripts allow-same-origin allow-forms allow-popups`, no top navigation).

**Build run** (`kind: build`) steps: `read_context` (approved blueprint + uploaded files) →
`generate_code` (one LLM call, streamed to the Code tab as `code` events) → `prepare_sandbox`
(create or start, write the template, `npm install` once) → `write_files` → `start_preview`
(start `next dev` if needed and load the page; on a compile error, one repair call with the
error text) → `reply` (templated). A `site` event carries the new state; `done` ends the run.

**Edit run** (`kind: edit`): `read_context` (current `app/page.tsx`, picked element, new
attachments) → `generate_code` (returns the full updated page) → `write_files` →
`start_preview` (HMR reloads the iframe; one repair on compile error) → `reply`.

**Guards.** Code fences are stripped; imports other than `react`, `next/*` and `lucide-react`
are removed; unknown lucide icon names are replaced with a safe icon; a page that is not a
default-exported component fails the run with a clear error.

**Element picker protocol** (`postMessage`, inspector script in the template): parent →
iframe `{ type: "autobiz:pick", on: boolean }`; iframe → parent
`{ type: "autobiz:picked", element: { selector, tag, text, html } }` (text ≤ 160, html ≤ 600
chars) and `{ type: "autobiz:pick-ended" }` on Esc. The parent only accepts messages from the
preview origin, and the iframe only from `WEB_ORIGIN`.

**Uploads.** `multer` (memory, 10 MB, 5 files). Text extraction: PDF with `unpdf`, DOCX with
`mammoth`, TXT/MD/CSV/JSON read as UTF-8. Images are stored as bytes and copied into the
sandbox's `public/uploads/` so the model can use them (`/preview/<projectId>/uploads/<name>`).
Blueprint runs also receive the attached document text (cut to 4,000 characters).
