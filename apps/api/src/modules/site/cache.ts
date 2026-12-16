// Short-lived in-memory cache of each project's sandbox preview URL and state (proxy + GET /site).
const TTL_MS = 20_000;

type Entry = { sandboxId: string; previewUrl: string | null; state: string; checkedAt: number };

const entries = new Map<string, Entry>();

export const siteCache = {
  get(projectId: string): Entry | null {
    const entry = entries.get(projectId);
    if (!entry || Date.now() - entry.checkedAt > TTL_MS) return null;
    return entry;
  },
  set(projectId: string, entry: Omit<Entry, "checkedAt">): void {
    entries.set(projectId, { ...entry, checkedAt: Date.now() });
  },
  forget(projectId: string): void {
    entries.delete(projectId);
  },
};
