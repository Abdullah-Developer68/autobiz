// Shared workspace selection store following docs/rules/state-management.md.
import { create } from "zustand";

type WorkspaceSelectionActions = {
  workspaceSelected: (workspaceId: string) => void;
  workspaceSyncedFromSession: (workspaceId: string | null) => void;
  workspaceSelectionCleared: () => void;
};

type WorkspaceSelectionState = {
  activeWorkspaceId: string | null;
  actions: WorkspaceSelectionActions;
};

// Keep the raw store private so components only subscribe through atomic hooks.
const useWorkspaceSelectionStore = create<WorkspaceSelectionState>((set) => ({
  activeWorkspaceId: null,
  actions: {
    workspaceSelected: (workspaceId) => set({ activeWorkspaceId: workspaceId }),
    workspaceSyncedFromSession: (workspaceId) => set({ activeWorkspaceId: workspaceId }),
    workspaceSelectionCleared: () => set({ activeWorkspaceId: null }),
  },
}));

export const useActiveWorkspaceId = () =>
  useWorkspaceSelectionStore((state) => state.activeWorkspaceId);

export const useWorkspaceSelectionActions = () =>
  useWorkspaceSelectionStore((state) => state.actions);
