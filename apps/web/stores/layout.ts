// Layout domain store: desktop sidebar collapse/widths, mobile drawer, popovers, dialogs, and builder panel mode.
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { CHAT_WIDTH, SIDEBAR_WIDTH, clampPaneWidth } from "@/lib/pane-size";
import type { BuilderPanelMode } from "@/types/layout";

type LayoutActions = {
  sidebarCollapsed: () => void;
  sidebarExpanded: () => void;
  sidebarToggled: () => void;
  sidebarOverlayOpened: () => void;
  sidebarOverlayClosed: () => void;
  sidebarOverlayToggled: () => void;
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
  sidebarResized: (width: number) => void;
  chatPaneResized: (width: number) => void;
  overlaysClosed: () => void;
};

type LayoutState = {
  sidebarOpen: boolean;
  sidebarOverlayOpen: boolean;
  projectPickerOpen: boolean;
  workspaceMenuOpen: boolean;
  newWorkspaceDialogOpen: boolean;
  builderPanelMode: BuilderPanelMode;
  previewPanelVisible: boolean;
  // Last opened project, used by the Build mode button and the sidebar thread list
  lastProjectId: string | null;
  // Desktop pane widths, dragged with the resize handles
  sidebarWidth: number;
  chatWidth: number;
  actions: LayoutActions;
};

const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      sidebarOverlayOpen: false,
      projectPickerOpen: false,
      workspaceMenuOpen: false,
      newWorkspaceDialogOpen: false,
      builderPanelMode: "split",
      previewPanelVisible: false,
      lastProjectId: null,
      sidebarWidth: SIDEBAR_WIDTH.defaultValue,
      chatWidth: CHAT_WIDTH.defaultValue,
      actions: {
        sidebarCollapsed: () =>
          set({ sidebarOpen: false, projectPickerOpen: false, workspaceMenuOpen: false }),
        sidebarExpanded: () => set({ sidebarOpen: true }),
        sidebarToggled: () =>
          set((s) => ({
            sidebarOpen: !s.sidebarOpen,
            projectPickerOpen: false,
            workspaceMenuOpen: false,
          })),
        sidebarOverlayOpened: () => set({ sidebarOverlayOpen: true }),
        sidebarOverlayClosed: () => set({ sidebarOverlayOpen: false, projectPickerOpen: false }),
        sidebarOverlayToggled: () =>
          set((s) => ({
            sidebarOverlayOpen: !s.sidebarOverlayOpen,
            projectPickerOpen: false,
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
        sidebarResized: (width) =>
          set({
            sidebarWidth: clampPaneWidth(width, SIDEBAR_WIDTH.min, SIDEBAR_WIDTH.max),
          }),
        chatPaneResized: (width) =>
          set({
            chatWidth: clampPaneWidth(width, CHAT_WIDTH.min, CHAT_WIDTH.max),
          }),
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
      partialize: (s) => ({
        sidebarOpen: s.sidebarOpen,
        lastProjectId: s.lastProjectId,
        sidebarWidth: s.sidebarWidth,
        chatWidth: s.chatWidth,
      }),
      // Rehydrated by AppShell after hydration so server and client markup match
      skipHydration: true,
    },
  ),
);

// Reads persisted layout preferences from localStorage (call once on the client).
export function rehydrateLayoutStore() {
  return useLayoutStore.persist.rehydrate();
}

export const useSidebarOpen = () => useLayoutStore((s) => s.sidebarOpen);
export const useSidebarOverlayOpen = () => useLayoutStore((s) => s.sidebarOverlayOpen);
export const useProjectPickerOpen = () => useLayoutStore((s) => s.projectPickerOpen);
export const useWorkspaceMenuOpen = () => useLayoutStore((s) => s.workspaceMenuOpen);
export const useNewWorkspaceDialogOpen = () => useLayoutStore((s) => s.newWorkspaceDialogOpen);
export const useBuilderPanelMode = () => useLayoutStore((s) => s.builderPanelMode);
export const usePreviewPanelVisible = () => useLayoutStore((s) => s.previewPanelVisible);
export const useLastProjectId = () => useLayoutStore((s) => s.lastProjectId);
export const useSidebarWidth = () => useLayoutStore((s) => s.sidebarWidth);
export const useChatWidth = () => useLayoutStore((s) => s.chatWidth);
export const useLayoutActions = () => useLayoutStore((s) => s.actions);
