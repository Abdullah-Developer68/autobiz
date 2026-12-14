# End-to-end tests (Playwright, Chromium only)

Covers the report's Playwright acceptance tests:

| ID     | File                             | Flow                                                                 |
| ------ | -------------------------------- | -------------------------------------------------------------------- |
| ATC-17 | `tests/atc-17-sign-up.spec.ts`   | Sign-up with terms consent → workspace dashboard                     |
| ATC-18 | `tests/atc-18-blueprint.spec.ts` | New project → prompt → blueprint appears → approve → status approved |

## Running

```bash
pnpm test:e2e:install          # once: downloads Chromium
pnpm test:e2e --list           # list tests without starting servers
pnpm test:e2e                  # starts API + web, runs the tests
```

`playwright.config.ts` (repo root) starts both servers unless they are already running
(`reuseExistingServer` outside CI). Env vars:

| Var                  | Default                          | Purpose                                                            |
| -------------------- | -------------------------------- | ------------------------------------------------------------------ |
| `E2E_API_PORT`       | `4000`                           | API port (`PORT`, `BETTER_AUTH_URL`, `API_PUBLIC_URL` are derived) |
| `E2E_WEB_PORT`       | `3000`                           | Web port (`next dev --port`)                                       |
| `E2E_API_URL`        | `http://localhost:$E2E_API_PORT` | API base URL, passed to web as `NEXT_PUBLIC_API_URL`               |
| `E2E_BASE_URL`       | `http://localhost:$E2E_WEB_PORT` | Playwright `baseURL`, passed to API as `WEB_ORIGIN`                |
| `E2E_SKIP_WEBSERVER` | unset                            | Set to `1` to test servers you started yourself                    |
| `JOB_DISPATCH`       | `inline`                         | Agent jobs run in-process, no QStash needed                        |

The API still reads the rest of its config (database, OpenRouter key) from `apps/api/.env`.
ATC-18 calls the real model, so it has a 4 minute timeout.

## Selector contract (for the UI)

The tests use accessible roles and labels only. The UI must expose these exact names.
`getByLabel` means a visible `<label htmlFor>` (or `aria-label`) on the control.

### Sign-up page — `/sign-up`

| Element          | Selector                                                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Name input       | `getByLabel("Full name")`                                                                                                                      |
| Email input      | `getByLabel("Email")`                                                                                                                          |
| Password input   | `getByLabel("Password", { exact: true })` (a "Confirm password" field is fine)                                                                 |
| Consent checkbox | `getByRole("checkbox", { name: "I agree to the Terms of Service and Privacy Policy" })` — native checkbox or shadcn `Checkbox` with that label |
| Submit           | `getByRole("button", { name: "Create account" })`                                                                                              |

Submitting without consent must keep the user on `/sign-up` (validation error, no account).

### Sign-in page — `/sign-in`

| Element          | Selector                                                         |
| ---------------- | ---------------------------------------------------------------- |
| Email / password | `getByLabel("Email")`, `getByLabel("Password", { exact: true })` |
| Submit           | `getByRole("button", { name: "Sign in" })`                       |

### After sign-up

The user must end on the workspace dashboard, URL `/w/:workspaceSlug` (no trailing segment).
If the app shows a first-workspace step instead, it must use `getByLabel("Workspace name")` and
`getByRole("button", { name: "Create workspace" })`, then land on `/w/:workspaceSlug`.

### Workspace dashboard — `/w/:workspaceSlug`

| Element               | Selector                                          |
| --------------------- | ------------------------------------------------- |
| New project           | `getByRole("button", { name: "New project" })`    |
| Project name (dialog) | `getByLabel("Project name")`                      |
| Create (dialog)       | `getByRole("button", { name: "Create project" })` |

After creating, the app navigates to the builder at `/w/:workspaceSlug/p/:projectId`.

### Builder — `/w/:workspaceSlug/p/:projectId`

| Element          | Selector                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| Chat input       | `getByRole("textbox", { name: "Message" })` (e.g. `<textarea aria-label="Message">`)                   |
| Send             | `getByRole("button", { name: "Send" })`                                                                |
| Blueprint panel  | `getByRole("region", { name: "Blueprint" })` (e.g. `<section aria-label="Blueprint">`)                 |
| Blueprint status | `getByTestId("blueprint-status")` inside the panel; text is `Ready for review` (draft) then `Approved` |
| Approve          | `getByRole("button", { name: "Approve blueprint" })`                                                   |
