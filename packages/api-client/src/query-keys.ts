// Domain-scoped TanStack Query key factories for consistent cache invalidation.
import type { ListAuditLogsQuery } from "@autobiz/types";

export const queryKeys = {
  health: {
    all: ["health"] as const,
  },
  auth: {
    all: ["auth"] as const,
    me: () => ["auth", "me"] as const,
  },
  workspace: {
    all: ["workspaces"] as const,
    list: () => ["workspaces", "list"] as const,
    detail: (workspaceId: string) => ["workspaces", workspaceId] as const,
    members: (workspaceId: string) => ["workspaces", workspaceId, "members"] as const,
  },
  project: {
    all: ["projects"] as const,
    list: (workspaceId: string) => ["workspaces", workspaceId, "projects"] as const,
    detail: (projectId: string) => ["projects", projectId] as const,
  },
  blueprint: {
    all: ["blueprints"] as const,
    list: (projectId: string) => ["projects", projectId, "blueprints"] as const,
  },
  site: {
    all: ["site"] as const,
    detail: (projectId: string) => ["projects", projectId, "site"] as const,
  },
  files: {
    all: ["files"] as const,
    list: (projectId: string) => ["projects", projectId, "files"] as const,
  },
  chat: {
    all: ["chat"] as const,
    threads: (projectId: string) => ["projects", projectId, "threads"] as const,
    messages: (threadId: string) => ["threads", threadId, "messages"] as const,
  },
  vault: {
    all: ["vault"] as const,
    credentials: (workspaceId: string) => ["workspaces", workspaceId, "credentials"] as const,
  },
  audit: {
    all: ["audit"] as const,
    logs: (workspaceId: string, query?: ListAuditLogsQuery) =>
      ["workspaces", workspaceId, "audit-logs", query ?? {}] as const,
  },
};
