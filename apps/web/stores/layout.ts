// Layout domain store for sidebar, popovers, dialogs, and builder panel mode.
import { create } from "zustand";

type BuilderPanelMode = "split" | "chat-only";

type LayoutActions = {
  sidebarToggled: () => void;
  sidebarOpened: () => void;
  sidebarClosed: () => void;
  projectPickerToggled: () => void;
  projectPickerClosed: () => void;
  workspaceMenuToggled: () => void;
  workspaceMenuClosed: () => void;
  newWorkspaceDialogOpened: () => void;
  newWorkspaceDialogClosed: () => void;
  builderPanelModeChanged: (mode: BuilderPanelMode) => void;
  overlaysClosed: () => void;
};

type LayoutState = {
  sidebarOpen: boolean;
  projectPickerOpen: boolean;
  workspaceMenuOpen: boolean;
  newWorkspaceDialogOpen: boolean;
  builderPanelMode: BuilderPanelMode;
  actions: LayoutActions;
};

const useLayoutStore = create<LayoutState>((set) => ({
  sidebarOpen: true,
  projectPickerOpen: false,
  workspaceMenuOpen: false,
  newWorkspaceDialogOpen: false,
  builderPanelMode: "split",
  actions: {
    sidebarToggled: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
    sidebarOpened: () => set({ sidebarOpen: true }),
    sidebarClosed: () => set({ sidebarOpen: false }),
    projectPickerToggled: () =>
      set((s) => ({ projectPickerOpen: !s.projectPickerOpen, workspaceMenuOpen: false })),
    projectPickerClosed: () => set({ projectPickerOpen: false }),
    workspaceMenuToggled: () =>
      set((s) => ({ workspaceMenuOpen: !s.workspaceMenuOpen, projectPickerOpen: false })),
    workspaceMenuClosed: () => set({ workspaceMenuOpen: false }),
    newWorkspaceDialogOpened: () =>
      set({ newWorkspaceDialogOpen: true, workspaceMenuOpen: false }),
    newWorkspaceDialogClosed: () => set({ newWorkspaceDialogOpen: false }),
    builderPanelModeChanged: (mode) => set({ builderPanelMode: mode }),
    overlaysClosed: () => set({ projectPickerOpen: false, workspaceMenuOpen: false }),
  },
}));

export const useSidebarOpen = () => useLayoutStore((s) => s.sidebarOpen);
export const useProjectPickerOpen = () => useLayoutStore((s) => s.projectPickerOpen);
export const useWorkspaceMenuOpen = () => useLayoutStore((s) => s.workspaceMenuOpen);
export const useNewWorkspaceDialogOpen = () => useLayoutStore((s) => s.newWorkspaceDialogOpen);
export const useBuilderPanelMode = () => useLayoutStore((s) => s.builderPanelMode);
export const useLayoutActions = () => useLayoutStore((s) => s.actions);
