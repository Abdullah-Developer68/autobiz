// Project domain store for dashboard filters, active project context, and new project modal.
import { create } from "zustand";
import type { ProjectFilter, ProjectViewMode } from "@/types/project";

type ProjectActions = {
  projectEntered: (projectId: string) => void;
  projectLeft: () => void;
  searchQueryChanged: (query: string) => void;
  statusFilterSelected: (filter: ProjectFilter) => void;
  viewModeChanged: (mode: ProjectViewMode) => void;
  newProjectDialogOpened: () => void;
  // Send from a new chat without a project: the typed prompt starts the first run after create
  newProjectDialogOpenedWithPrompt: (prompt: string) => void;
  newProjectDialogClosed: () => void;
};

type ProjectState = {
  activeProjectId: string | null;
  searchQuery: string;
  statusFilter: ProjectFilter;
  viewMode: ProjectViewMode;
  newProjectDialogOpen: boolean;
  setupPrompt: string | null;
  actions: ProjectActions;
};

const useProjectStore = create<ProjectState>((set) => ({
  activeProjectId: null,
  searchQuery: "",
  statusFilter: "all",
  viewMode: "grid",
  newProjectDialogOpen: false,
  setupPrompt: null,
  actions: {
    projectEntered: (projectId) => set({ activeProjectId: projectId }),
    projectLeft: () => set({ activeProjectId: null }),
    searchQueryChanged: (query) => set({ searchQuery: query }),
    statusFilterSelected: (filter) => set({ statusFilter: filter }),
    viewModeChanged: (mode) => set({ viewMode: mode }),
    newProjectDialogOpened: () => set({ newProjectDialogOpen: true, setupPrompt: null }),
    newProjectDialogOpenedWithPrompt: (prompt) =>
      set({ newProjectDialogOpen: true, setupPrompt: prompt }),
    newProjectDialogClosed: () => set({ newProjectDialogOpen: false, setupPrompt: null }),
  },
}));

export const useActiveProjectId = () => useProjectStore((s) => s.activeProjectId);
export const useProjectSearchQuery = () => useProjectStore((s) => s.searchQuery);
export const useProjectStatusFilter = () => useProjectStore((s) => s.statusFilter);
export const useProjectViewMode = () => useProjectStore((s) => s.viewMode);
export const useNewProjectDialogOpen = () => useProjectStore((s) => s.newProjectDialogOpen);
export const useNewProjectSetupPrompt = () => useProjectStore((s) => s.setupPrompt);
export const useProjectActions = () => useProjectStore((s) => s.actions);
