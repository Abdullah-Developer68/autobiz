// Screenshots app routes at the design frame size (default 1440x960 @1.5x = 2160x1440 PNGs).
// Usage: node scripts/ui-shot.mjs <baseUrl> <outDir> <path...> [--viewport=1440x960] [--scale=1.5] [--wait=ms]
// See scripts/README.md for running the app in mock mode next to the main dev server.
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Playwright is a devDependency of the repo root, not of apps/web
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const require = createRequire(path.join(repoRoot, "package.json"));
const { chromium } = require("@playwright/test");

const args = process.argv.slice(2);
const flags = Object.fromEntries(
  args
    .filter((a) => a.startsWith("--"))
    .map((a) => {
      const [k, v = "true"] = a.slice(2).split("=");
      return [k, v];
    }),
);
const [baseUrl, outDir, ...paths] = args.filter((a) => !a.startsWith("--"));

if (!baseUrl || !outDir || paths.length === 0) {
  console.error(
    "Usage: node scripts/ui-shot.mjs <baseUrl> <outDir> <path...> [--viewport=1440x960] [--scale=1.5] [--wait=ms]",
  );
  process.exit(1);
}

const [vw, vh] = (flags.viewport ?? "1440x960").split("x").map(Number);
const scale = Number(flags.scale ?? (vw === 1440 ? 1.5 : 1));
const settleMs = Number(flags.wait ?? 600);
const suffix = flags.viewport ? `.${flags.viewport}` : "";

// "/w/crumb-co/p/123?thread=x" -> "w_crumb-co_p_123_thread-x.png"
function fileNameFor(route) {
  const slug = route
    .replace(/^\/+/, "")
    .replace(/[/?&=#]+/g, "_")
    .replace(/_+$/, "");
  return `${slug || "root"}${suffix}.png`;
}

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: vw, height: vh },
  deviceScaleFactor: scale,
  colorScheme: "dark",
});

const page = await context.newPage();
let failed = 0;
for (const route of paths) {
  const url = new URL(route, baseUrl).toString();
  const file = path.join(outDir, fileNameFor(route));
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
    // Let MSW responses, fonts and enter animations settle
    await page.evaluate(() => document.fonts.ready);
    // Hide the Next dev-tools badge (bottom-left, over the account row)
    await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
    await page.waitForTimeout(settleMs);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    await page.screenshot({ path: file });
    console.log(
      `ok   ${route} -> ${file}${overflow > 0 ? ` [OVERFLOW +${overflow}px]` : ""}`,
    );
  } catch (error) {
    failed += 1;
    console.error(`fail ${route}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

await browser.close();
process.exit(failed ? 1 : 0);
