// Right-hand Builder preview panel: 61px toolbar (tabs, navigation, element picker, device menu,
// share, publish rocket tooltip) and framed content stage (live site, Mobile, Sandbox, Code, Blueprint).
"use client";

import { useBlueprints, useProject, useSite } from "@autobiz/api-client";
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
import { useMemo } from "react";
import { BlueprintPanel } from "@/components/blueprint";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip } from "@/components/ui/tooltip";
import { previewSrc } from "@/lib/preview";
import { useIsSampleProject } from "@/lib/sample/builder";
import { useModuleToast } from "@/lib/sample/modules";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useApproveAndBuild } from "@/lib/use-approve-and-build";
import { cn } from "@/lib/utils";
import { useLiveBlueprint } from "@/stores/blueprint";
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
import { SandboxStateCard, SandboxStatesGrid, StateCardButton } from "./sandbox-states";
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
  const isSample = useIsSampleProject(projectId);
  const liveBlueprint = useLiveBlueprint();
  const { canEdit } = useActiveWorkspace();
  const { isRunning } = useAgentRunner();
  const { approveAndBuild, isPending: approvePending } = useApproveAndBuild(projectId);

  const projectQuery = useProject(projectId);
  const blueprintsQuery = useBlueprints(projectId);
  const siteQuery = useSite(projectId, { wake: true });
  const siteReady = siteQuery.data?.site.status === "ready";
  const previewPath = siteQuery.data?.site.previewPath ?? null;

  const projectName = projectQuery.data?.project.name ?? "Crumb & Co.";
  const hasApprovedBlueprint = Boolean(
    liveBlueprint?.status === "approved" ||
      projectQuery.data?.latestBlueprint?.status === "approved" ||
      blueprintsQuery.data?.blueprints.some((b) => b.status === "approved"),
  );

  // Newest draft (persisted or streamed) the founder can approve and build
  const draftBlueprint = useMemo(() => {
    const list = [...(blueprintsQuery.data?.blueprints ?? [])];
    if (liveBlueprint && !list.some((b) => b.id === liveBlueprint.id)) {
      list.push(liveBlueprint);
    }
    return (
      list.filter((b) => b.status === "draft").sort((a, b) => b.version - a.version)[0] ?? null
    );
  }, [blueprintsQuery.data?.blueprints, liveBlueprint]);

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

        <button
          type="button"
          aria-label="Collapse preview panel"
          onClick={() => builderPanelModeChanged("chat-only")}
          className="hidden size-7 shrink-0 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink lg:inline-flex"
        >
          <ChevronsRight className="size-4" aria-hidden="true" />
        </button>

        {/* Preview / Code segmented pill; the blueprint opens from "Review blueprint" */}
        <div
          role="tablist"
          aria-label="Workspace view"
          className="inline-flex h-[34px] shrink-0 items-center gap-0.5 rounded-full border border-ab-line bg-[#141414] p-[3px]"
        >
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
        </div>

        {/* Back + Reload */}
        <div className="hidden items-center gap-0.5 sm:flex">
          <button
            type="button"
            aria-label="Back"
            onClick={() => {
              if (previewView === "sandbox-states") previewReloaded();
              else if (previewTab !== "preview") previewTabSelected("preview");
            }}
            className="inline-flex size-7 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Reload preview"
            onClick={() => {
              previewReloaded();
              siteFrameReloaded();
            }}
            className="inline-flex size-7 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
          >
            <RotateCw className="size-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1" />

        {/* Right tools: select-element + comment pill, device popover, share, green publish rocket */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden h-[32px] items-center rounded-full border border-ab-line bg-ab-surface p-0.5 sm:inline-flex">
            <button
              type="button"
              aria-label="Select element"
              title={siteReady ? "Pick an element to change it" : "Available when the site is running"}
              aria-pressed={elementSelect}
              disabled={!siteReady}
              onClick={elementSelectToggled}
              className={cn(
                "inline-flex size-[26px] items-center justify-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                elementSelect ? "bg-[#1E2D22] text-ab-accent" : "text-ab-muted hover:text-ab-ink",
              )}
            >
              <SquareDashedMousePointer className="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Add preview comment"
              onClick={() => moduleToast("sandbox")}
              className="inline-flex size-[26px] items-center justify-center rounded-full text-ab-muted transition-colors hover:text-ab-ink"
            >
              <MessageSquarePlus className="size-3.5" aria-hidden="true" />
            </button>
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Preview device"
                className="inline-flex h-[32px] items-center gap-1 rounded-full border border-ab-line bg-ab-surface px-2.5 text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
              >
                <ActiveDeviceIcon className="size-3.5" aria-hidden="true" />
                <ChevronDown className="size-3" aria-hidden="true" />
              </button>
            </PopoverTrigger>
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

          <button
            type="button"
            aria-label="Share preview"
            onClick={handleShare}
            className="inline-flex size-[32px] items-center justify-center rounded-full border border-ab-line bg-ab-surface text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
          >
            <Share2 className="size-3.5" aria-hidden="true" />
          </button>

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

      {/* Framed preview / blueprint / code stage */}
      <div className="flex min-h-0 flex-1 overflow-hidden p-3">
        <div
          key={reloadKey}
          className="@container flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] border border-ab-line bg-[#141414]"
        >
          {previewTab === "blueprint" && <BlueprintPanel />}
          {previewTab === "code" && <CodeView />}
          {previewTab === "preview" &&
            (previewView === "sandbox-states" ? (
              <div className="min-h-0 flex-1 overflow-y-auto">
                <SandboxStatesGrid />
              </div>
            ) : !isSample && !hasApprovedBlueprint ? (
              <div className="flex flex-1 items-center justify-center p-6">
                <SandboxStateCard
                  className="w-full max-w-[440px]"
                  host={`${projectName.toLowerCase().replace(/[^a-z0-9]+/g, "") || "app"}.autobiz.app`}
                  label={isRunning ? "Planning" : "Not started"}
                  state={
                    isRunning
                      ? {
                          kind: "building",
                          title: "Planning your app",
                          body: "Byte is planning the pages and data. The build starts right after and shows here.",
                        }
                      : draftBlueprint
                        ? {
                            kind: "suspended",
                            title: "Ready to build",
                            body: "This project has a plan but no site yet.",
                          }
                        : {
                            kind: "suspended",
                            title: "Nothing built yet",
                            body: "Describe your app in the chat and Byte builds it here.",
                          }
                  }
                  actions={
                    // Older projects left with only a draft plan (SPEC 12.3)
                    !isRunning && draftBlueprint ? (
                      <StateCardButton
                        onClick={() => void approveAndBuild(draftBlueprint)}
                        disabled={!canEdit || approvePending}
                      >
                        Build site
                      </StateCardButton>
                    ) : undefined
                  }
                />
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
