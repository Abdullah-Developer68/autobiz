// Settings domain store for active settings section, vault dialog, and audit filters.
import { create } from "zustand";
import type { SettingsSection } from "@/types/settings";

type SettingsActions = {
  sectionSelected: (section: SettingsSection) => void;
  addKeyDialogOpened: () => void;
  addKeyDialogClosed: () => void;
  auditFilterChanged: (action: string) => void;
};

type SettingsState = {
  activeSection: SettingsSection;
  addKeyDialogOpen: boolean;
  auditActionFilter: string;
  actions: SettingsActions;
};

const useSettingsStore = create<SettingsState>((set) => ({
  activeSection: "members",
  addKeyDialogOpen: false,
  auditActionFilter: "",
  actions: {
    sectionSelected: (section) => set({ activeSection: section }),
    addKeyDialogOpened: () => set({ addKeyDialogOpen: true }),
    addKeyDialogClosed: () => set({ addKeyDialogOpen: false }),
    auditFilterChanged: (action) => set({ auditActionFilter: action }),
  },
}));

export const useSettingsSection = () => useSettingsStore((s) => s.activeSection);
export const useAddKeyDialogOpen = () => useSettingsStore((s) => s.addKeyDialogOpen);
export const useAuditActionFilter = () => useSettingsStore((s) => s.auditActionFilter);
export const useSettingsActions = () => useSettingsStore((s) => s.actions);
