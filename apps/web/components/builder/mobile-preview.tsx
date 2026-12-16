// Mobile device mode (ui_mobilepreview, FR6.1-FR6.3, FR6.5): device bar with model presets and tools,
// then the live site inside a device frame at the model's viewport size.
"use client";

import { BatteryFull, Link2, QrCode, RefreshCw, RotateCcwSquare, Signal, Smartphone, Wifi } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { DEVICE_MODELS } from "@/lib/devices";
import { previewSrc } from "@/lib/preview";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import { useBuilderActions, useDeviceLandscape, useDeviceModel } from "@/stores/builder";
import { useToastActions } from "@/stores/toast";
import { SiteFrame, SiteStage, useStageState } from "./site-stage";

function useActiveModel() {
  const deviceModel = useDeviceModel();
  const landscape = useDeviceLandscape();
  const model = DEVICE_MODELS.find((m) => m.id === deviceModel) ?? DEVICE_MODELS[0];
  const width = landscape ? model.height : model.width;
  const height = landscape ? model.width : model.height;
  return { model, width, height, landscape };
}

export function MobilePreview() {
  const { status } = useStageState();
  const showSite = status === "ready" || status === "building";
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-[10px] overflow-auto bg-ab-stage p-4">
      <DeviceBar />
      {showSite ? <DeviceFrame /> : <SiteStage />}
    </div>
  );
}

function DeviceBar() {
  const deviceModel = useDeviceModel();
  const { model, width, height } = useActiveModel();
  const { status, site } = useStageState();
  const { deviceModelSelected, deviceRotated, siteFrameReloaded } = useBuilderActions();
  const { toastPushed } = useToastActions();
  const moduleToast = useModuleToast();
  const online = status === "ready";

  const copyLink = async () => {
    if (!site?.previewPath) return;
    try {
      await navigator.clipboard.writeText(previewSrc(site.previewPath));
      toastPushed({ title: "Preview link copied", variant: "success" });
    } catch {
      toastPushed({ title: "Could not copy the link", variant: "error" });
    }
  };

  const tools = [
    { label: "Rotate", Icon: RotateCcwSquare, onClick: deviceRotated },
    { label: "Reload", Icon: RefreshCw, onClick: siteFrameReloaded },
    { label: "Copy preview link", Icon: Link2, onClick: () => void copyLink() },
    { label: "Open on your phone", Icon: QrCode, onClick: () => moduleToast("preview") },
  ];

  return (
    <div className="flex w-full shrink-0 flex-wrap items-center justify-center gap-1.5 @min-[820px]:gap-2.5">
      <div className="flex h-8 items-center gap-1.5 rounded-full border border-ab-line bg-ab-surface px-2.5 @min-[820px]:gap-2 @min-[820px]:px-3">
        <Smartphone className="size-[14px] text-ab-ink" aria-hidden="true" />
        <span className="whitespace-nowrap text-[12px] font-semibold text-ab-ink @min-[820px]:text-[13px]">
          {model.label}
        </span>
        <span className="whitespace-nowrap text-[11.5px] text-ab-gray @min-[820px]:text-[13px]">
          {width} × {height} · 100%
        </span>
        <span
          className={cn(
            "flex items-center gap-1 pl-0.5 text-[11.5px] font-medium @min-[820px]:text-[12px]",
            online ? "text-ab-success" : "text-ab-gray",
          )}
        >
          <span className={cn("size-1.5 rounded-full", online ? "bg-ab-success" : "bg-ab-gray")} />
          {online ? "Online" : "Offline"}
        </span>
      </div>
      <div
        role="radiogroup"
        aria-label="Device"
        className="flex h-8 items-center gap-0.5 rounded-full border border-ab-line p-0.5"
      >
        {DEVICE_MODELS.map((m) => {
          const selected = m.id === deviceModel;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => deviceModelSelected(m.id)}
              className={cn(
                "flex h-full items-center whitespace-nowrap rounded-full border px-2 text-[12px] font-medium transition-colors @min-[820px]:px-3 @min-[820px]:text-[13px]",
                selected
                  ? "border-ab-ring bg-ab-soft text-ab-ink"
                  : "border-transparent text-ab-muted hover:text-ab-ink",
              )}
            >
              {m.label}
            </button>
          );
        })}
      </div>
      <div className="flex h-8 items-center gap-0.5 rounded-full border border-ab-line bg-ab-surface px-0.5">
        {tools.map(({ label, Icon, onClick }) => (
          <Tooltip key={label} content={label}>
            <button
              type="button"
              aria-label={label}
              onClick={onClick}
              className="flex size-7 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
            >
              <Icon className="size-[14px]" aria-hidden="true" />
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

// Device bezel sized to the model's viewport; phones get the notch and status bar
function DeviceFrame() {
  const { model, width, height, landscape } = useActiveModel();
  const isPhone = model.id !== "ipad-mini";
  return (
    <div
      className={cn(
        "relative flex max-w-full shrink-0 flex-col overflow-hidden border-8 border-ab-ring bg-ab-stage",
        isPhone ? "rounded-[48px] sm:rounded-[56px]" : "rounded-[28px]",
      )}
      style={{ width: width + 16, height: Math.min(height, 900) + 16 }}
    >
      {isPhone && !landscape && (
        <div className="relative flex h-[46px] shrink-0 items-center justify-between bg-white px-[22px] pt-1.5 text-[#111]">
          <span className="text-[13px] font-semibold">9:41</span>
          <span className="absolute left-1/2 top-2 h-[26px] w-24 -translate-x-1/2 rounded-full bg-black" />
          <span className="flex items-center gap-1.5">
            <Signal className="size-3" aria-hidden="true" />
            <Wifi className="size-3" aria-hidden="true" />
            <BatteryFull className="size-3.5" aria-hidden="true" />
          </span>
        </div>
      )}
      <SiteFrame />
    </div>
  );
}
