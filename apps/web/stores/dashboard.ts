// Dashboard domain store for ownership filter and notification popover state.
import { create } from "zustand";

type OwnershipFilter = "all" | "owned" | "shared";

type DashboardActions = {
  ownershipFilterSelected: (filter: OwnershipFilter) => void;
  notificationsToggled: (open: boolean) => void;
  notificationsMarkedRead: () => void;
};

type DashboardState = {
  ownershipFilter: OwnershipFilter;
  notificationsOpen: boolean;
  hasUnreadNotifications: boolean;
  actions: DashboardActions;
};

const useDashboardStore = create<DashboardState>((set) => ({
  ownershipFilter: "all",
  notificationsOpen: false,
  hasUnreadNotifications: true,
  actions: {
    ownershipFilterSelected: (filter) => set({ ownershipFilter: filter }),
    notificationsToggled: (open) => set({ notificationsOpen: open }),
    notificationsMarkedRead: () => set({ hasUnreadNotifications: false }),
  },
}));

export const useDashboardOwnershipFilter = () => useDashboardStore((s) => s.ownershipFilter);
export const useDashboardNotificationsOpen = () => useDashboardStore((s) => s.notificationsOpen);
export const useDashboardHasUnreadNotifications = () =>
  useDashboardStore((s) => s.hasUnreadNotifications);
export const useDashboardActions = () => useDashboardStore((s) => s.actions);
