// Workspace route context store bridging URL slug to domain components without prop drilling.
import { create } from "zustand";

type WorkspaceRouteActions = {
  workspaceRouteEntered: (slug: string) => void;
  workspaceRouteLeft: () => void;
};

type WorkspaceRouteState = {
  activeWorkspaceSlug: string | null;
  actions: WorkspaceRouteActions;
};

const useWorkspaceRouteStore = create<WorkspaceRouteState>((set) => ({
  activeWorkspaceSlug: null,
  actions: {
    workspaceRouteEntered: (slug) => set({ activeWorkspaceSlug: slug }),
    workspaceRouteLeft: () => set({ activeWorkspaceSlug: null }),
  },
}));

export const useActiveWorkspaceSlug = () => useWorkspaceRouteStore((s) => s.activeWorkspaceSlug);
export const useWorkspaceRouteActions = () => useWorkspaceRouteStore((s) => s.actions);
