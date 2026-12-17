// Right-hand Builder preview panel: 61px toolbar (tabs, navigation, element picker, device menu,
// share, publish rocket tooltip) and framed content stage (live site, Mobile, Sandbox, Code).
"use client";

import { useProject, useSite } from "@autobiz/api-client";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronsRight,
  CodeXml,
  Globe,
  Laptop,
  Layers,
  Menu,
  MessageSquarePlus,
  Monitor,
  Rocket,
  RotateCw,
  Share2,
  Smartphone,
  SquareDashedMousePointer,
  Tablet,
  type LucideIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip } from "@/components/ui/tooltip";
import { previewSrc } from "@/lib/preview";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import {
  useBuilderActions,
  useElementSelectActive,
  useIsMobilePreview,
  usePreviewDevice,
  usePreviewReloadKey,
  usePreviewTab,
  usePreviewView,
} from "@/stores/builder";
import { useLayoutActions } from "@/stores/layout";
import { useActiveProjectId } from "@/stores/project";
import { useToastActions } from "@/stores/toast";
import type { PreviewDevice, PreviewTab } from "@/types/builder";
import { CodeView } from "./code-view";
import { MobilePreview } from "./mobile-preview";
import { SandboxStatesGrid } from "./sandbox-states";
import { SiteStage } from "./site-stage";

const DEVICE_OPTIONS: ReadonlyArray<{ id: PreviewDevice; label: string; Icon: LucideIcon }> = [
  { id: "desktop", label: "Desktop", Icon: Monitor },
  { id: "laptop", label: "Laptop", Icon: Laptop },
  { id: "tablet-portrait", label: "Tablet portrait", Icon: Tablet },
  { id: "tablet-landscape", label: "Tablet landscape", Icon: Tablet },
  { id: "mobile-portrait", label: "Mobile portrait", Icon: Smartphone },
  { id: "mobile-landscape", label: "Mobile landscape", Icon: Smartphone },
];

export function PreviewPanel({ publishTooltipOpen }: { publishTooltipOpen?: boolean }) {
  const projectId = useActiveProjectId();
  const previewTab = usePreviewTab();
  const device = usePreviewDevice();
  const isMobile = useIsMobilePreview();
  const previewView = usePreviewView();
  const reloadKey = usePreviewReloadKey();
  const elementSelect = useElementSelectActive();
  const {
    previewTabSelected,
    deviceSelected,
    sandboxStatesShown,
    previewReloaded,
    siteFrameReloaded,
    elementSelectToggled,
    deploySheetOpened,
  } = useBuilderActions();
  const { builderPanelModeChanged, sidebarOverlayOpened } = useLayoutActions();
  const { toastPushed } = useToastActions();
  const moduleToast = useModuleToast();

  const projectQuery = useProject(projectId);
  const siteQuery = useSite(projectId, { wake: true });
  const siteReady = siteQuery.data?.site.status === "ready";
  const previewPath = siteQuery.data?.site.previewPath ?? null;

  const projectName = projectQuery.data?.project.name ?? "Crumb & Co.";

  const activeDeviceOption = DEVICE_OPTIONS.find((d) => d.id === device) ?? DEVICE_OPTIONS[0]!;
  const ActiveDeviceIcon = activeDeviceOption.Icon;

  // Shares the live site when it runs, else the builder page
  const handleShare = async () => {
    const link = siteReady && previewPath ? previewSrc(previewPath) : window.location.href;
    try {
      await navigator.clipboard.writeText(link);
      toastPushed({ title: "Preview link copied", variant: "success" });
    } catch {
      toastPushed({ title: "Share link ready", description: link });
    }
  };

  const tabButtonClass = (tab: PreviewTab) =>
    cn(
      "inline-flex h-full items-center justify-center gap-1.5 rounded-full text-[13px] font-medium transition-colors",
      previewTab === tab
        ? "border border-[#38573F] bg-[#1E2D22] px-3 text-ab-accent"
        : "w-[34px] text-ab-muted hover:text-ab-ink",
    );

  return (
    <div className="flex h-full min-w-0 flex-1 flex-col bg-ab-stage">
      {/* 61px preview toolbar matching builder-main.html & ui_share.png */}
      <div className="flex h-[61px] shrink-0 items-center gap-1.5 border-b border-ab-line bg-ab-bg px-2.5 sm:gap-2.5 sm:px-4">
        <button
          type="button"
          onClick={sidebarOverlayOpened}
          aria-label="Open navigation"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-ab-line text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink lg:hidden"
        >
          <Menu className="size-4" aria-hidden="true" />
        </button>

        <Tooltip content="Collapse preview">
          <button
            type="button"
            aria-label="Collapse preview panel"
            onClick={() => builderPanelModeChanged("chat-only")}
            className="hidden size-7 shrink-0 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink lg:inline-flex"
          >
            <ChevronsRight className="size-5" aria-hidden="true" />
          </button>
        </Tooltip>

        {/* Preview / Code segmented pill */}
        <div
          role="tablist"
          aria-label="Workspace view"
          className="inline-flex h-[34px] shrink-0 items-center gap-0.5 rounded-full border border-ab-line bg-[#141414] p-[2px]"
        >
          <Tooltip content="Preview">
            <button
              type="button"
              role="tab"
              aria-selected={previewTab === "preview"}
              aria-label="Preview"
              onClick={() => previewTabSelected("preview")}
              className={tabButtonClass("preview")}
            >
              <Globe className="size-3.5 shrink-0" aria-hidden="true" />
              {previewTab === "preview" && <span>Preview</span>}
            </button>
          </Tooltip>
          <Tooltip content="Code">
            <button
              type="button"
              role="tab"
              aria-selected={previewTab === "code"}
              aria-label="Code"
              onClick={() => previewTabSelected("code")}
              className={tabButtonClass("code")}
            >
              <CodeXml className="size-3.5 shrink-0" aria-hidden="true" />
              {previewTab === "code" && <span>Code</span>}
            </button>
          </Tooltip>
        </div>

        {/* Back + Reload */}
        <div className="hidden items-center gap-0.5 sm:flex">
          <Tooltip content="Back">
            <button
              type="button"
              aria-label="Back"
              onClick={() => {
                if (previewView === "sandbox-states") previewReloaded();
                else if (previewTab !== "preview") previewTabSelected("preview");
              }}
              className="inline-flex size-[30px] items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
            >
              <ArrowLeft className="size-[15px]" aria-hidden="true" />
            </button>
          </Tooltip>
          <Tooltip content="Reload preview">
            <button
              type="button"
              aria-label="Reload preview"
              onClick={() => {
                previewReloaded();
                siteFrameReloaded();
              }}
              className="inline-flex size-[30px] items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
            >
              <RotateCw className="size-[15px]" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>

        <div className="flex-1" />

        {/* Right tools: select-element + comment pill, device popover, share, green publish rocket */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden h-[32px] items-center gap-0.5 rounded-full border border-ab-line bg-ab-surface p-[2px] sm:inline-flex">
            <Tooltip
              content="Select element"
              description={siteReady ? "Pick an element to change it" : "Available when the site is running"}
            >
              <button
                type="button"
                aria-label="Select element"
                aria-pressed={elementSelect}
                disabled={!siteReady}
                onClick={elementSelectToggled}
                className={cn(
                  "inline-flex h-full w-[28px] items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                  elementSelect ? "bg-[#1E2D22] text-ab-accent" : "text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
                )}
              >
                <SquareDashedMousePointer className="size-[15px]" aria-hidden="true" />
              </button>
            </Tooltip>
            <Tooltip content="Add comment">
              <button
                type="button"
                aria-label="Add preview comment"
                onClick={() => moduleToast("sandbox")}
                className="inline-flex h-full w-[28px] items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
              >
                <MessageSquarePlus className="size-[15px]" aria-hidden="true" />
              </button>
            </Tooltip>
          </div>

          <Popover>
            <Tooltip content="Preview device">
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Preview device"
                  className="inline-flex h-[32px] items-center gap-1 rounded-full border border-ab-line bg-ab-soft px-2 text-ab-muted transition-colors hover:bg-ab-raised hover:text-ab-ink"
                >
                  <ActiveDeviceIcon className="size-[15px]" aria-hidden="true" />
                  <ChevronDown className="size-3" aria-hidden="true" />
                </button>
              </PopoverTrigger>
            </Tooltip>
            <PopoverContent align="end" className="w-[210px] p-1.5">
              <div className="flex flex-col gap-0.5">
                {DEVICE_OPTIONS.map(({ id, label, Icon }) => {
                  const active = previewView === "site" && device === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        previewReloaded();
                        deviceSelected(id);
                      }}
                      className={cn(
                        "flex h-8 items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] transition-colors",
                        active
                          ? "bg-ab-raised font-medium text-ab-ink"
                          : "text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
                      )}
                    >
                      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="flex-1 text-left">{label}</span>
                      {active && <Check className="size-3.5 text-ab-accent" aria-hidden="true" />}
                    </button>
                  );
                })}
                <div className="my-1 h-px bg-ab-line" />
                <button
                  type="button"
                  onClick={sandboxStatesShown}
                  className={cn(
                    "flex h-8 items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] transition-colors",
                    previewView === "sandbox-states"
                      ? "bg-ab-raised font-medium text-ab-ink"
                      : "text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
                  )}
                >
                  <Layers className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="flex-1 text-left">Sandbox states</span>
                  {previewView === "sandbox-states" && (
                    <Check className="size-3.5 text-ab-accent" aria-hidden="true" />
                  )}
                </button>
              </div>
            </PopoverContent>
          </Popover>

          <Tooltip content="Share preview">
            <button
              type="button"
              aria-label="Share preview"
              onClick={handleShare}
              className="inline-flex size-[32px] items-center justify-center rounded-full border border-ab-ring bg-ab-soft text-ab-muted transition-colors hover:bg-ab-raised hover:text-ab-ink"
            >
              <Share2 className="size-4" aria-hidden="true" />
            </button>
          </Tooltip>

          <Tooltip
            content="Publish"
            description={`Deploy ${projectName} to your live URL`}
            side="bottom"
            align="end"
            open={publishTooltipOpen ? true : undefined}
          >
            <button
              type="button"
              aria-label="Publish"
              onClick={deploySheetOpened}
              className="inline-flex size-[32px] items-center justify-center rounded-full bg-ab-accent text-[#111111] transition-colors hover:bg-ab-accent/90"
            >
              <Rocket className="size-4" aria-hidden="true" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Framed preview / code stage */}
      <div className="flex min-h-0 flex-1 overflow-hidden p-3 sm:p-4">
        <div
          key={reloadKey}
          className="@container flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] border border-ab-line bg-[#141414] shadow-[0_12px_32px_#00000066]"
        >
          {previewTab === "code" && <CodeView />}
          {previewTab === "preview" &&
            (previewView === "sandbox-states" ? (
              <div className="min-h-0 flex-1 overflow-y-auto">
                <SandboxStatesGrid />
              </div>
            ) : isMobile ? (
              <MobilePreview />
            ) : (
              <SiteStage />
            ))}
        </div>
      </div>
    </div>
  );
}
