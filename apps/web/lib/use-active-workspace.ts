// Shared hook resolving the active workspace, user, and role permissions from query + stores.
"use client";

import { useMe } from "@autobiz/api-client";
import { useActiveWorkspaceId, useWorkspaceSelectionActions } from "@autobiz/stores";
import type { MeWorkspace, WorkspaceRole } from "@autobiz/types";
import { useEffect, useMemo } from "react";
import { useActiveWorkspaceSlug } from "@/stores/workspace-route";

export function useActiveWorkspace() {
  const slug = useActiveWorkspaceSlug();
  const activeWorkspaceId = useActiveWorkspaceId();
  const { workspaceSyncedFromSession } = useWorkspaceSelectionActions();
  const meQuery = useMe();

  const workspaces = useMemo(() => meQuery.data?.workspaces ?? [], [meQuery.data?.workspaces]);

  const workspace: MeWorkspace | null = useMemo(() => {
    if (workspaces.length === 0) return null;
    if (slug) {
      const bySlug = workspaces.find((w) => w.slug === slug);
      if (bySlug) return bySlug;
    }
    if (activeWorkspaceId) {
      const byId = workspaces.find((w) => w.id === activeWorkspaceId);
      if (byId) return byId;
    }
    if (meQuery.data?.activeWorkspaceId) {
      const byServer = workspaces.find((w) => w.id === meQuery.data?.activeWorkspaceId);
      if (byServer) return byServer;
    }
    return workspaces[0] ?? null;
  }, [workspaces, slug, activeWorkspaceId, meQuery.data?.activeWorkspaceId]);

  useEffect(() => {
    if (workspace && workspace.id !== activeWorkspaceId) {
      workspaceSyncedFromSession(workspace.id);
    }
  }, [workspace, activeWorkspaceId, workspaceSyncedFromSession]);

  const role: WorkspaceRole | null = workspace?.role ?? null;
  const isOwner = role === "owner";
  const canEdit = role === "owner" || role === "editor";

  return {
    user: meQuery.data?.user ?? null,
    workspaces,
    workspace,
    role,
    isOwner,
    canEdit,
    isLoading: meQuery.isLoading,
    isError: meQuery.isError,
    error: meQuery.error,
    refetch: meQuery.refetch,
  };
}
