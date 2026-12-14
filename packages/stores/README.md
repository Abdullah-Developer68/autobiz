# Shared Stores (`@autobiz/stores`)

This package holds Zustand stores shared across **2 or more apps** (currently `apps/web` and the upcoming `apps/mobile`).

## Placement guide

- **Put a store here** when both web and mobile need the same client-side domain state (for example, `activeWorkspaceId`).
- **Put a store in `apps/web/stores/`** (or `apps/mobile/stores/`) when the state is specific to one platform's UI (for example, web sidebar collapse state, split-pane width, modal state, or builder tab selection).
- **Do not put server data in Zustand** — use TanStack Query hooks from `@autobiz/api-client` for server data.

All stores must follow `docs/rules/state-management.md`: keep the raw store unexported, expose atomic selector hooks, and group event-named actions under `use<Domain>Actions()`.
