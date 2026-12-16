// Settings domain store for active section, vault/invite dialogs, audit filter, and local toggles.
import { create } from "zustand";
import type {
  NotificationPreferenceKey,
  RotateTarget,
  SettingsSection,
} from "@/types/settings";

type NotificationPrefs = Record<NotificationPreferenceKey, boolean>;

type SettingsActions = {
  sectionSelected: (section: SettingsSection) => void;
  addKeyDialogOpened: () => void;
  rotateKeyDialogOpened: (target: RotateTarget) => void;
  addKeyDialogClosed: () => void;
  inviteDialogOpened: () => void;
  inviteDialogClosed: () => void;
  auditFilterChanged: (action: string) => void;
  notificationToggled: (key: NotificationPreferenceKey, checked: boolean) => void;
};

type SettingsState = {
  activeSection: SettingsSection;
  addKeyDialogOpen: boolean;
  rotateTarget: RotateTarget | null;
  inviteDialogOpen: boolean;
  auditActionFilter: string;
  notifications: NotificationPrefs;
  actions: SettingsActions;
};

const useSettingsStore = create<SettingsState>((set) => ({
  activeSection: "connected",
  addKeyDialogOpen: false,
  rotateTarget: null,
  inviteDialogOpen: false,
  auditActionFilter: "",
  notifications: {
    buildStatus: true,
    postsApproval: true,
    weeklyAnalytics: false,
  },
  actions: {
    sectionSelected: (section) => set({ activeSection: section }),
    addKeyDialogOpened: () => set({ addKeyDialogOpen: true, rotateTarget: null }),
    rotateKeyDialogOpened: (target) => set({ addKeyDialogOpen: true, rotateTarget: target }),
    addKeyDialogClosed: () => set({ addKeyDialogOpen: false, rotateTarget: null }),
    inviteDialogOpened: () => set({ inviteDialogOpen: true }),
    inviteDialogClosed: () => set({ inviteDialogOpen: false }),
    auditFilterChanged: (action) => set({ auditActionFilter: action }),
    notificationToggled: (key, checked) =>
      set((state) => ({
        notifications: { ...state.notifications, [key]: checked },
      })),
  },
}));

export const useSettingsSection = () => useSettingsStore((s) => s.activeSection);
export const useAddKeyDialogOpen = () => useSettingsStore((s) => s.addKeyDialogOpen);
export const useRotateKeyTarget = () => useSettingsStore((s) => s.rotateTarget);
export const useInviteDialogOpen = () => useSettingsStore((s) => s.inviteDialogOpen);
export const useAuditActionFilter = () => useSettingsStore((s) => s.auditActionFilter);
export const useNotificationPref = (key: NotificationPreferenceKey) =>
  useSettingsStore((s) => s.notifications[key]);
export const useSettingsActions = () => useSettingsStore((s) => s.actions);
