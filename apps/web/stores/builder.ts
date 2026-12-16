// Builder domain store: preview panel tab, device mode, what the preview stage shows, element tools
// and the deploy sheet. The panel open / closed state lives in the layout store (builderPanelMode).
import { create } from "zustand";
import type { DeviceModel, PreviewDevice, PreviewTab, PreviewView } from "@/types/builder";

type BuilderActions = {
  builderReset: () => void;
  previewTabSelected: (tab: PreviewTab) => void;
  deviceSelected: (device: PreviewDevice) => void;
  deviceModelSelected: (model: DeviceModel) => void;
  sandboxStatesShown: () => void;
  previewReloaded: () => void;
  elementSelectToggled: () => void;
  deploySheetOpened: () => void;
  deploySheetClosed: () => void;
};

type BuilderState = {
  previewTab: PreviewTab;
  device: PreviewDevice;
  deviceModel: DeviceModel;
  previewView: PreviewView;
  // Bumped on reload so the framed page remounts and scrolls back to the top
  reloadKey: number;
  elementSelectActive: boolean;
  deploySheetOpen: boolean;
  actions: BuilderActions;
};

const MOBILE_DEVICES: ReadonlyArray<PreviewDevice> = [
  "tablet-portrait",
  "tablet-landscape",
  "mobile-portrait",
  "mobile-landscape",
];

const useBuilderStore = create<BuilderState>((set) => ({
  previewTab: "preview",
  device: "desktop",
  deviceModel: "iphone-15",
  previewView: "site",
  reloadKey: 0,
  elementSelectActive: true,
  deploySheetOpen: false,
  actions: {
    builderReset: () =>
      set({
        previewTab: "preview",
        device: "desktop",
        deviceModel: "iphone-15",
        previewView: "site",
        deploySheetOpen: false,
      }),
    previewTabSelected: (tab) => set({ previewTab: tab }),
    deviceSelected: (device) =>
      set({
        device,
        previewTab: "preview",
        deviceModel: MOBILE_DEVICES.includes(device)
          ? device.startsWith("tablet")
            ? "ipad-mini"
            : "iphone-15"
          : "desktop",
      }),
    // The device bar "Desktop" option leaves mobile mode
    deviceModelSelected: (model) =>
      set(model === "desktop" ? { deviceModel: model, device: "desktop" } : { deviceModel: model }),
    sandboxStatesShown: () => set({ previewTab: "preview", previewView: "sandbox-states" }),
    previewReloaded: () => set((s) => ({ previewView: "site", reloadKey: s.reloadKey + 1 })),
    elementSelectToggled: () => set((s) => ({ elementSelectActive: !s.elementSelectActive })),
    deploySheetOpened: () => set({ deploySheetOpen: true }),
    deploySheetClosed: () => set({ deploySheetOpen: false }),
  },
}));

export const usePreviewTab = () => useBuilderStore((s) => s.previewTab);
export const usePreviewDevice = () => useBuilderStore((s) => s.device);
export const useIsMobilePreview = () => useBuilderStore((s) => MOBILE_DEVICES.includes(s.device));
export const useDeviceModel = () => useBuilderStore((s) => s.deviceModel);
export const usePreviewView = () => useBuilderStore((s) => s.previewView);
export const usePreviewReloadKey = () => useBuilderStore((s) => s.reloadKey);
export const useElementSelectActive = () => useBuilderStore((s) => s.elementSelectActive);
export const useDeploySheetOpen = () => useBuilderStore((s) => s.deploySheetOpen);
export const useBuilderActions = () => useBuilderStore((s) => s.actions);
