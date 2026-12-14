// Browser MSW worker setup used exclusively in dev mock mode.
import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

let started = false;
let startPromise: Promise<void> | null = null;

export async function startMockWorker(): Promise<void> {
  if (typeof window === "undefined" || started) {
    return;
  }
  if (!startPromise) {
    const worker = setupWorker(...handlers);
    startPromise = worker
      .start({
        onUnhandledFrame: "bypass",
        quiet: true,
        serviceWorker: {
          url: "/mockServiceWorker.js",
        },
      })
      .then(() => {
        started = true;
      });
  }
  await startPromise;
}
