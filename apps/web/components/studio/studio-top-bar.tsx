// Video Studio 56px top bar: inline mode rail, title switcher, undo/redo, aspect ratio, Reel AI and Export.
"use client";

import {
  ChevronDown,
  Clapperboard,
  Film,
  Redo2,
  Share2,
  Undo2,
  Upload,
} from "lucide-react";
import { TopBar } from "@/components/layout";
import { MascotAvatar } from "@/components/ui/avatar";
import { Button, IconButton } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useModuleToast } from "@/lib/sample/modules";
import {
  STUDIO_ASPECT_RATIOS,
  STUDIO_PROJECT_SUBTITLE,
  STUDIO_PROJECT_TITLE,
} from "@/lib/sample/studio";
import { cn } from "@/lib/utils";
import {
  useClipInserted,
  useReelPanelOpen,
  useStudioActions,
  useStudioAspectRatio,
  useStudioViewMode,
} from "@/stores/studio";

export function StudioTopBar() {
  const viewMode = useStudioViewMode();
  const aspectRatio = useStudioAspectRatio();
  const reelPanelOpen = useReelPanelOpen();
  const clipInserted = useClipInserted();
  const {
    viewModeChanged,
    aspectRatioSelected,
    reelPanelToggled,
    sampleClipUndone,
    sampleClipInserted,
  } = useStudioActions();
  const moduleToast = useModuleToast();

  return (
    <TopBar
      className="h-[56px] min-h-[56px] bg-ab-bg px-3"
      left={
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex flex-col items-start rounded-[8px] px-1.5 py-1 text-left transition-colors outline-none hover:bg-ab-soft/70 focus-visible:ring-2 focus-visible:ring-ab-blue/60"
            >
              <span className="flex items-center gap-1.5 text-[13px] font-semibold leading-tight text-ab-ink">
                <span>{STUDIO_PROJECT_TITLE}</span>
                <ChevronDown className="size-3.5 text-ab-muted" aria-hidden="true" />
              </span>
              <span className="mt-0.5 text-[11px] leading-tight text-ab-gray">
                {STUDIO_PROJECT_SUBTITLE}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[228px]">
            <DropdownMenuLabel>Studio view</DropdownMenuLabel>
            <DropdownMenuItem
              icon={<Clapperboard />}
              description="5 scenes · 24s plan"
              checked={viewMode === "storyboard"}
              onSelect={() => viewModeChanged("storyboard")}
            >
              Storyboard
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<Film />}
              description="Timeline & Reel AI clips"
              checked={viewMode === "editor"}
              onSelect={() => viewModeChanged("editor")}
            >
              Video editor
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      }
      right={
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="mr-0.5 hidden items-center gap-0.5 md:flex">
            <IconButton
              label="Undo"
              tone="plain"
              size="sm"
              onClick={() => {
                if (clipInserted) {
                  sampleClipUndone();
                }
              }}
            >
              <Undo2 className="size-4" aria-hidden="true" />
            </IconButton>
            <IconButton
              label="Redo"
              tone="plain"
              size="sm"
              onClick={() => {
                if (viewMode === "editor" && !clipInserted) {
                  sampleClipInserted();
                }
              }}
            >
              <Redo2 className="size-4" aria-hidden="true" />
            </IconButton>
          </div>

          <SegmentedControl
            aria-label="Aspect ratio"
            size="sm"
            value={aspectRatio}
            onValueChange={aspectRatioSelected}
            options={STUDIO_ASPECT_RATIOS}
            className="hidden sm:inline-flex"
            itemClassName="px-2.5 text-[12px]"
          />

          <button
            type="button"
            aria-pressed={reelPanelOpen}
            onClick={reelPanelToggled}
            className={cn(
              "inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full border pl-1.5 pr-2.5 text-[12px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60 sm:gap-2 sm:pr-3",
              reelPanelOpen
                ? "border-ab-border-strong bg-ab-soft text-ab-ink"
                : "border-ab-line bg-ab-surface text-ab-muted hover:text-ab-ink",
            )}
          >
            <MascotAvatar mascot="reel" size={22} className="bg-white/95 object-cover" />
            <span className="hidden xs:inline sm:inline">Reel AI</span>
          </button>

          <IconButton
            label="Share video"
            size="sm"
            tone="ring"
            className="hidden size-[34px] sm:inline-flex"
            onClick={() =>
              moduleToast("video", "Shareable preview links arrive with Module 9.")
            }
          >
            <Share2 className="size-4 text-ab-muted" aria-hidden="true" />
          </IconButton>

          <Button
            variant="primary"
            size="sm"
            className="h-[34px] px-3 text-[12.5px] sm:px-3.5 sm:text-[13px]"
            onClick={() =>
              moduleToast("video", "MP4 rendering and export arrive with Module 9.")
            }
          >
            <Upload className="size-3.5 stroke-[2.2]" aria-hidden="true" />
            <span>Export</span>
          </Button>
        </div>
      }
    />
  );
}
