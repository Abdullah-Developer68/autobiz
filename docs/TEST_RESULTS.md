# Test results — 30% implementation & full-app UI (16 Dec 2026)

Environment: Node.js 26.15, pnpm 12.21, Supabase PostgreSQL 17.12 (pgvector 0.8.2), Chromium
(Playwright 1.66). Unit/integration: Vitest 5 + Supertest + MSW. CI: GitHub Actions on every push
(lint, typecheck, unit tests; DB tests skip without credentials).

## Summary

| Suite | Result |
|---|---|
| Vitest (apps/api) | 9 files, **41 / 41 passed** |
| Playwright e2e (Chromium, real API + real OpenRouter model) | **3 / 3 passed** (2.2 min) |
| Lint, typecheck, production build (all 8 workspaces) | passed |

## Automated test cases from the report (Chapter 5)

| ID | What is checked | Tool | Result |
|---|---|---|---|
| ATC-01 | BlueprintSchema accepts valid and all 6 seeded blueprints, rejects malformed ones; validate/repair fixes a malformed model output on retry (1st or 2nd attempt) and fails cleanly after 2 attempts | Vitest | Passed (6 tests) |
| ATC-07 | AES-256-GCM vault: lossless round trip, unique 12-byte IV per call, tampered ciphertext / tag / IV / wrong key rejected, 32-byte key enforced; HTTP API returns only `last4` | Vitest + Supertest | Passed (5 tests) |
| ATC-08 | Funnel conversion: empty data, drop-offs, out-of-order events, repeated events, users outside the funnel | Vitest | Passed (5 tests) |
| ATC-16 | Role enforcement: viewer cannot create projects, start runs, create threads, approve, manage keys, members or audit logs; editor cannot manage keys; non-members blocked; last owner protected; every denial written to the audit log as `access.denied`; project names outside 3-60 characters rejected | Vitest + Supertest | Passed (6 tests) |
| ATC-17 | Sign-up without consent is blocked; sign-up with consent lands on the workspace dashboard | Playwright | Passed (2 tests) |
| ATC-18 | Create project → prompt → generated blueprint → approve → status Approved (live preview step is out of the 30% scope) | Playwright (real model) | Passed (1.7 min) |
| — | Agent run pipeline with mocked OpenRouter: events in order, blueprint v1 persisted, re-prompt creates v2 and supersedes v1 | Vitest + MSW | Passed |
| — | SSE replay after `Last-Event-ID` returns only newer events | Vitest + Supertest | Passed |
| — | QStash raw-body signature verified; duplicate deliveries are idempotent | Vitest + Supertest | Passed |
| — | Sign-up consent (users row + `consent.accepted` audit entry), personal workspace, account locked for 15 min after 5 failed sign-ins (HTTP 429), counter cleared by a successful sign-in | Vitest + Supertest | Passed (4 tests) |
| — | Telemetry facade no-op when disabled, emails masked, LLM privacy mode for anonymous calls, AI SDK v7 models passed through unwrapped (no `withTracing` crash); 5xx errors captured, 4xx not | Vitest | Passed (10 tests) |

## Live model smoke run

Primary `meta/muse-ember-1.1:free` was unavailable (region-blocked / rate-limited), OpenRouter
fell back to `nvidia/nemotron-3.5-super-vl:free`. Full LangGraph run including 3-example pgvector
retrieval, blueprint generation, validation, persistence and the streamed reply: about 82 s.
Embeddings (`nvidia/nemotron-3.5-embed-1b:free`, 1024 dimensions): about 0.9 s.
