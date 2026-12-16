// Builder domain store: preview panel tab, device mode, what the preview stage shows, element tools
// and the deploy sheet. The panel open / closed state lives in the layout store (builderPanelMode).
import type { CodeEventPayload, SiteStatus } from "@autobiz/types";
import { create } from "zustand";
import type { DeviceModel, PreviewDevice, PreviewTab, PreviewView } from "@/types/builder";

type BuilderActions = {
  builderReset: () => void;
  previewTabSelected: (tab: PreviewTab) => void;
  deviceSelected: (device: PreviewDevice) => void;
  deviceModelSelected: (model: DeviceModel) => void;
  deviceRotated: () => void;
  sandboxStatesShown: () => void;
  previewReloaded: () => void;
  elementSelectToggled: () => void;
  elementSelectEnded: () => void;
  // Live run output: streamed code for the Code tab and the site status for the Preview tab
  codeStreamed: (payload: CodeEventPayload) => void;
  siteEventReceived: (status: SiteStatus, message?: string) => void;
  liveRunCleared: () => void;
  siteFrameReloaded: () => void;
  deploySheetOpened: () => void;
  deploySheetClosed: () => void;
};

type BuilderState = {
  previewTab: PreviewTab;
  device: PreviewDevice;
  deviceModel: DeviceModel;
  landscape: boolean;
  previewView: PreviewView;
  // Bumped on reload so the framed page remounts and scrolls back to the top
  reloadKey: number;
  elementSelectActive: boolean;
  liveCode: { path: string; content: string } | null;
  liveSite: { status: SiteStatus; message: string | null } | null;
  // Bumped to reload only the site iframe
  frameKey: number;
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
  landscape: false,
  previewView: "site",
  reloadKey: 0,
  elementSelectActive: false,
  liveCode: null,
  liveSite: null,
  frameKey: 0,
  deploySheetOpen: false,
  actions: {
    builderReset: () =>
      set({
        previewTab: "preview",
        device: "desktop",
        deviceModel: "iphone-15",
        previewView: "site",
        elementSelectActive: false,
        liveCode: null,
        liveSite: null,
        deploySheetOpen: false,
      }),
    previewTabSelected: (tab) => set({ previewTab: tab }),
    deviceSelected: (device) =>
      set({
        device,
        landscape: device.endsWith("landscape"),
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
    deviceRotated: () => set((s) => ({ landscape: !s.landscape })),
    sandboxStatesShown: () => set({ previewTab: "preview", previewView: "sandbox-states" }),
    previewReloaded: () => set((s) => ({ previewView: "site", reloadKey: s.reloadKey + 1 })),
    elementSelectToggled: () =>
      set((s) => ({
        elementSelectActive: !s.elementSelectActive,
        previewTab: "preview",
        previewView: "site",
      })),
    elementSelectEnded: () => set({ elementSelectActive: false }),
    codeStreamed: (payload) =>
      set((s) => ({
        liveCode: {
          path: payload.path,
          content:
            payload.reset || !s.liveCode || s.liveCode.path !== payload.path
              ? payload.delta
              : s.liveCode.content + payload.delta,
        },
      })),
    siteEventReceived: (status, message) => set({ liveSite: { status, message: message ?? null } }),
    liveRunCleared: () => set({ liveCode: null, liveSite: null }),
    siteFrameReloaded: () => set((s) => ({ frameKey: s.frameKey + 1 })),
    deploySheetOpened: () => set({ deploySheetOpen: true }),
    deploySheetClosed: () => set({ deploySheetOpen: false }),
  },
}));

export const usePreviewTab = () => useBuilderStore((s) => s.previewTab);
export const usePreviewDevice = () => useBuilderStore((s) => s.device);
export const useIsMobilePreview = () => useBuilderStore((s) => MOBILE_DEVICES.includes(s.device));
export const useDeviceModel = () => useBuilderStore((s) => s.deviceModel);
export const useDeviceLandscape = () => useBuilderStore((s) => s.landscape);
export const usePreviewView = () => useBuilderStore((s) => s.previewView);
export const usePreviewReloadKey = () => useBuilderStore((s) => s.reloadKey);
export const useElementSelectActive = () => useBuilderStore((s) => s.elementSelectActive);
export const useLiveCode = () => useBuilderStore((s) => s.liveCode);
export const useLiveSite = () => useBuilderStore((s) => s.liveSite);
export const useSiteFrameKey = () => useBuilderStore((s) => s.frameKey);
export const useDeploySheetOpen = () => useBuilderStore((s) => s.deploySheetOpen);
export const useBuilderActions = () => useBuilderStore((s) => s.actions);
