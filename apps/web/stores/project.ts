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
  newProjectDialogClosed: () => void;
};

type ProjectState = {
  activeProjectId: string | null;
  searchQuery: string;
  statusFilter: ProjectFilter;
  viewMode: ProjectViewMode;
  newProjectDialogOpen: boolean;
  actions: ProjectActions;
};

const useProjectStore = create<ProjectState>((set) => ({
  activeProjectId: null,
  searchQuery: "",
  statusFilter: "all",
  viewMode: "grid",
  newProjectDialogOpen: false,
  actions: {
    projectEntered: (projectId) => set({ activeProjectId: projectId }),
    projectLeft: () => set({ activeProjectId: null }),
    searchQueryChanged: (query) => set({ searchQuery: query }),
    statusFilterSelected: (filter) => set({ statusFilter: filter }),
    viewModeChanged: (mode) => set({ viewMode: mode }),
    newProjectDialogOpened: () => set({ newProjectDialogOpen: true }),
    newProjectDialogClosed: () => set({ newProjectDialogOpen: false }),
  },
}));

export const useActiveProjectId = () => useProjectStore((s) => s.activeProjectId);
export const useProjectSearchQuery = () => useProjectStore((s) => s.searchQuery);
export const useProjectStatusFilter = () => useProjectStore((s) => s.statusFilter);
export const useProjectViewMode = () => useProjectStore((s) => s.viewMode);
export const useNewProjectDialogOpen = () => useProjectStore((s) => s.newProjectDialogOpen);
export const useProjectActions = () => useProjectStore((s) => s.actions);
