// Web-only builder types shared by the builder store, the builder sample data and the preview panel.

export type PreviewTab = "preview" | "code" | "blueprint";

// Device menu options (builder-main.html "Device Menu")
export type PreviewDevice =
  | "desktop"
  | "laptop"
  | "tablet-portrait"
  | "tablet-landscape"
  | "mobile-portrait"
  | "mobile-landscape";

// Device bar models shown in mobile mode (ui_mobilepreview)
export type DeviceModel = "iphone-15" | "pixel-8" | "ipad-mini" | "desktop";

// What the preview stage shows: the app, or the four sandbox state cards (ui_sandbox)
export type PreviewView = "site" | "sandbox-states";

export type SandboxStateKind = "building" | "self-healing" | "suspended" | "needs-attention";

export type SandboxStep = { label: string; state: "done" | "running" };

export type SandboxStateSample = {
  kind: SandboxStateKind;
  title: string;
  body: string;
  progress?: number;
  steps?: ReadonlyArray<SandboxStep>;
};

export type DeployStepSample = {
  id: string;
  step: number;
  title: string;
  body: string;
  icon: "code" | "key" | "database" | "triangle";
  status: "passed" | "connected" | "running" | "waiting";
  progress?: number;
};

export type CodeFileSample = { path: string; language: string; code: string };
