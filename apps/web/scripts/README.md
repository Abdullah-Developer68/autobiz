# scripts

## ui-shot.mjs

Takes PNG screenshots of app routes at the design frame size: viewport 1440x960, `deviceScaleFactor`
1.5, so each PNG is 2160x1440 like `designs/exports/ui_*.png`. It waits for network idle and for
fonts before each shot. Playwright comes from the repo root (`@playwright/test`), so run
`pnpm install` at the root first and `npx playwright install chromium` once if the browser is missing.

```bash
node scripts/ui-shot.mjs <baseUrl> <outDir> <path...> [--viewport=1440x960] [--scale=1.5] [--wait=ms]
```

- `--viewport` sets the browser viewport (default `1440x960`, e.g. `--viewport=768x1024` or
  `--viewport=390x844`). The viewport suffix is appended to the filename when specified.
- `--scale` sets `deviceScaleFactor` (default `1.5` at `1440` wide, `1` otherwise).
- `--wait` is extra settle time after network idle (default 600 ms).
- File names come from the path: `/w/crumb-co/settings` -> `w_crumb-co_settings.png`.

### Running the app in mock mode (no API, no database)

Mock mode serves every `/api/*` call from MSW (`mocks/handlers.ts`, `mocks/fixtures.ts`). The mock
user Amina Yusuf is signed in, with the workspace `crumb-co` and six projects. It only works under
`next dev` (`NODE_ENV=development`).

Another copy of the app may already run on ports 3000 and 4000. Next keeps a lock file in
`<distDir>/dev/lock` and refuses a second `next dev` in the same directory, so the second server uses
its own build directory through `NEXT_DIST_DIR` (read in `next.config.ts`; `.next-*/` is git-ignored):

```bash
cd apps/web
NEXT_DIST_DIR=.next-ui NEXT_PUBLIC_API_MOCKS=1 npx next dev --port 3100
```

Then, from another shell in `apps/web`:

```bash
node scripts/ui-shot.mjs http://localhost:3100 ../../.shots \
  /sign-in /sign-up /forgot-password \
  /w/crumb-co /w/crumb-co/settings \
  /w/crumb-co/p/33333333-3333-4333-8333-333333333331 \
  /w/crumb-co/p/33333333-3333-4333-8333-333333333331/analytics \
  /w/crumb-co/studio /w/crumb-co/marketing \
  /w/crumb-co/marketing/post /w/crumb-co/marketing/calendar

node scripts/ui-shot.mjs http://localhost:3100 ../../.shots --viewport=390x844 \
  /w/crumb-co /w/crumb-co/p/33333333-3333-4333-8333-333333333331 /w/crumb-co/studio
```

Stop the second server with `Ctrl+C`; delete `.next-ui` when done if you want the space back.
Leave the main dev server on port 3000 alone.

Project ids in the fixtures: Crumb & Co. `...331`, Northside Florist `...332`, Hale Yoga Studio `...333`,
Ridge Coffee Roasters `...334`, Lumen Dental `...335`, Pawprint Grooming `...336` (prefix `33333333-3333-4333-8333-333333333`).
