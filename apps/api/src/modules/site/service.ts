// Website service: site state for the Preview/Code tabs, waking stopped sandboxes, preview targets,
// and a per-project lock so two runs never write the same sandbox at once.
import type { ProjectSite, SiteStatus } from "@autobiz/types";
import { logger } from "../../lib/logger";
import { siteCache } from "./cache";
import { siteRepository } from "./repository";
import { sandboxClient } from "./sandbox";
import { sitePreviewPath } from "./template";

const locks = new Map<string, Promise<unknown>>();
const waking = new Set<string>();

// Runs fn after any earlier work on the same project has finished
export function withProjectLock<T>(projectId: string, fn: () => Promise<T>): Promise<T> {
  const previous = locks.get(projectId) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(fn);
  const settled = next.catch(() => undefined);
  locks.set(projectId, settled);
  void settled.then(() => {
    if (locks.get(projectId) === settled) locks.delete(projectId);
  });
  return next;
}

// Reads the sandbox state from Daytona (cached for a few seconds)
async function sandboxState(projectId: string, sandboxId: string) {
  const cached = siteCache.get(projectId);
  if (cached && cached.sandboxId === sandboxId) return cached;

  const sandbox = await sandboxClient.get(sandboxId);
  if (!sandbox) {
    const entry = { sandboxId, previewUrl: null, state: "missing" };
    siteCache.set(projectId, entry);
    return entry;
  }
  const previewUrl = sandboxClient.isRunning(sandbox) ? await sandboxClient.previewUrl(sandbox) : null;
  const entry = { sandboxId, previewUrl, state: sandbox.state ?? "unknown" };
  siteCache.set(projectId, entry);
  return entry;
}

// Starts a stopped sandbox and its preview server in the background
function wake(projectId: string, sandboxId: string): void {
  if (waking.has(projectId)) return;
  waking.add(projectId);
  void withProjectLock(projectId, async () => {
    const sandbox = await sandboxClient.get(sandboxId);
    if (!sandbox) return;
    await sandboxClient.start(sandbox);
    if (!(await sandboxClient.isServerUp(sandbox, projectId))) {
      await sandboxClient.startServer(sandbox);
    }
    await sandboxClient.checkPage(sandbox, projectId);
  })
    .catch((err) => logger.warn({ err, projectId }, "Could not wake the project sandbox"))
    .finally(() => {
      waking.delete(projectId);
      siteCache.forget(projectId);
    });
}

export const siteService = {
  async getSite(projectId: string, options: { wake: boolean }): Promise<ProjectSite> {
    const row = await siteRepository.findByProject(projectId);
    const base: ProjectSite = {
      projectId,
      status: "none",
      previewPath: null,
      files: [],
      error: null,
      builtAt: null,
      updatedAt: null,
    };
    if (!row) return base;

    const files = Object.entries(row.files).map(([path, content]) => ({ path, content }));
    let status: SiteStatus = row.status;
    let error = row.error;

    // A ready site is only ready while its sandbox runs
    if (row.status === "ready" && row.sandboxId) {
      if (waking.has(projectId)) {
        status = "starting";
      } else {
        const state = await sandboxState(projectId, row.sandboxId);
        if (state.state === "missing") {
          status = "error";
          error = "The sandbox was removed. Rebuild the site to create a new one.";
        } else if (state.state !== "started") {
          if (options.wake) {
            wake(projectId, row.sandboxId);
            status = "starting";
          } else {
            status = "stopped";
          }
        }
      }
    }

    return {
      projectId,
      status,
      previewPath: row.sandboxId ? `${sitePreviewPath(projectId)}/` : null,
      files,
      error,
      builtAt: row.builtAt ? row.builtAt.toISOString() : null,
      updatedAt: row.updatedAt.toISOString(),
    };
  },

  // Sandbox URL the preview proxy forwards to, or null when the site is not running
  async previewTarget(projectId: string): Promise<string | null> {
    const cached = siteCache.get(projectId);
    if (cached) return cached.previewUrl;
    const row = await siteRepository.findByProject(projectId);
    if (!row?.sandboxId) return null;
    const state = await sandboxState(projectId, row.sandboxId);
    return state.previewUrl;
  },
};
