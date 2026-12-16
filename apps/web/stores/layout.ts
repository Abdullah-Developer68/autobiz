// Layout domain store: sidebar state (expanded / compact, persisted), overlay sidebar, popovers,
// dialogs and the builder panel mode.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { BuilderPanelMode, SidebarState } from "@/types/layout";

type LayoutActions = {
  sidebarExpanded: () => void;
  sidebarCollapsed: () => void;
  // Compact rail "»": overlay when the builder preview panel is open, else expand in place
  sidebarRequested: () => void;
  sidebarOverlayClosed: () => void;
  sidebarToggled: () => void;
  projectPickerOpenChanged: (open: boolean) => void;
  projectPickerToggled: () => void;
  projectPickerClosed: () => void;
  workspaceMenuOpenChanged: (open: boolean) => void;
  workspaceMenuToggled: () => void;
  workspaceMenuClosed: () => void;
  newWorkspaceDialogOpened: () => void;
  newWorkspaceDialogClosed: () => void;
  builderPanelModeChanged: (mode: BuilderPanelMode) => void;
  previewPanelVisibilityChanged: (visible: boolean) => void;
  projectVisited: (projectId: string) => void;
  overlaysClosed: () => void;
};

type LayoutState = {
  sidebarState: SidebarState;
  sidebarOverlayOpen: boolean;
  projectPickerOpen: boolean;
  workspaceMenuOpen: boolean;
  newWorkspaceDialogOpen: boolean;
  builderPanelMode: BuilderPanelMode;
  previewPanelVisible: boolean;
  // Last opened project, used by the Build mode button and the sidebar thread list
  lastProjectId: string | null;
  actions: LayoutActions;
};

const useLayoutStore = create<LayoutState>()(
  persist(
    (set, get) => ({
      sidebarState: "expanded",
      sidebarOverlayOpen: false,
      projectPickerOpen: false,
      workspaceMenuOpen: false,
      newWorkspaceDialogOpen: false,
      builderPanelMode: "split",
      previewPanelVisible: false,
      lastProjectId: null,
      actions: {
        sidebarExpanded: () => set({ sidebarState: "expanded", sidebarOverlayOpen: false }),
        sidebarCollapsed: () =>
          set({ sidebarState: "compact", sidebarOverlayOpen: false, projectPickerOpen: false }),
        sidebarRequested: () =>
          get().previewPanelVisible
            ? set({ sidebarOverlayOpen: true })
            : set({ sidebarState: "expanded", sidebarOverlayOpen: false }),
        sidebarOverlayClosed: () => set({ sidebarOverlayOpen: false, projectPickerOpen: false }),
        sidebarToggled: () =>
          set((s) => ({
            sidebarState: s.sidebarState === "expanded" ? "compact" : "expanded",
            sidebarOverlayOpen: false,
          })),
        projectPickerOpenChanged: (open) =>
          set(
            open
              ? { projectPickerOpen: true, workspaceMenuOpen: false }
              : { projectPickerOpen: false },
          ),
        projectPickerToggled: () =>
          set((s) => ({ projectPickerOpen: !s.projectPickerOpen, workspaceMenuOpen: false })),
        projectPickerClosed: () => set({ projectPickerOpen: false }),
        workspaceMenuOpenChanged: (open) =>
          set(
            open
              ? { workspaceMenuOpen: true, projectPickerOpen: false }
              : { workspaceMenuOpen: false },
          ),
        workspaceMenuToggled: () =>
          set((s) => ({ workspaceMenuOpen: !s.workspaceMenuOpen, projectPickerOpen: false })),
        workspaceMenuClosed: () => set({ workspaceMenuOpen: false }),
        newWorkspaceDialogOpened: () =>
          set({ newWorkspaceDialogOpen: true, workspaceMenuOpen: false }),
        newWorkspaceDialogClosed: () => set({ newWorkspaceDialogOpen: false }),
        builderPanelModeChanged: (mode) => set({ builderPanelMode: mode }),
        previewPanelVisibilityChanged: (visible) =>
          set(
            visible
              ? { previewPanelVisible: true }
              : { previewPanelVisible: false, sidebarOverlayOpen: false },
          ),
        projectVisited: (projectId) => set({ lastProjectId: projectId }),
        overlaysClosed: () =>
          set({ projectPickerOpen: false, workspaceMenuOpen: false, sidebarOverlayOpen: false }),
      },
    }),
    {
      name: "autobiz-layout",
      // Writes wait for rehydration so early actions cannot overwrite the saved preference
      storage: createJSONStorage(() => ({
        getItem: (key) => localStorage.getItem(key),
        setItem: (key, value) => {
          if (useLayoutStore.persist.hasHydrated()) localStorage.setItem(key, value);
        },
        removeItem: (key) => localStorage.removeItem(key),
      })),
      // Only the user's sidebar preference and last project survive reloads
      partialize: (s) => ({ sidebarState: s.sidebarState, lastProjectId: s.lastProjectId }),
      // Rehydrated by AppShell after hydration so server and client markup match
      skipHydration: true,
    },
  ),
);

// Reads persisted layout preferences from localStorage (call once on the client).
export function rehydrateLayoutStore() {
  return useLayoutStore.persist.rehydrate();
}

export const useSidebarState = () => useLayoutStore((s) => s.sidebarState);
export const useSidebarOpen = () => useLayoutStore((s) => s.sidebarState === "expanded");
export const useSidebarOverlayOpen = () => useLayoutStore((s) => s.sidebarOverlayOpen);
export const useProjectPickerOpen = () => useLayoutStore((s) => s.projectPickerOpen);
export const useWorkspaceMenuOpen = () => useLayoutStore((s) => s.workspaceMenuOpen);
export const useNewWorkspaceDialogOpen = () => useLayoutStore((s) => s.newWorkspaceDialogOpen);
export const useBuilderPanelMode = () => useLayoutStore((s) => s.builderPanelMode);
export const usePreviewPanelVisible = () => useLayoutStore((s) => s.previewPanelVisible);
export const useLastProjectId = () => useLayoutStore((s) => s.lastProjectId);
export const useLayoutActions = () => useLayoutStore((s) => s.actions);
