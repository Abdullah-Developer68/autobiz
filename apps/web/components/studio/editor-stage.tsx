// Video editor center stage matching ui_video.png and ui_videoclip.png: floating toolbar, preview canvas, transport and timeline.
"use client";

import {
  Aperture,
  ArrowUpRight,
  BetweenVerticalStart,
  Copy,
  Crop,
  Eraser,
  FlipHorizontal2,
  Gauge,
  Layers,
  Maximize2,
  MousePointer2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  Scissors,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  Volume2,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  useActiveToolbarTool,
  useClipInserted,
  useSelectedClipId,
  useStudioActions,
  useStudioAspectRatio,
  useStudioPlaying,
  useTimelineClips,
} from "@/stores/studio";
import type { EditorToolbarToolId } from "@/types/studio";
import { EditorTimeline } from "./editor-timeline";

type ToolSpec = { id: EditorToolbarToolId; label: string; Icon: LucideIcon };

const TOOLBAR_GROUPS: ReadonlyArray<ReadonlyArray<ToolSpec>> = [
  [
    { id: "select", label: "Select", Icon: MousePointer2 },
    { id: "crop", label: "Crop", Icon: Crop },
    { id: "split", label: "Split", Icon: Scissors },
    { id: "ripple", label: "Insert gap", Icon: BetweenVerticalStart },
    { id: "speed", label: "Speed", Icon: Gauge },
  ],
  [
    { id: "volume", label: "Audio", Icon: Volume2 },
    { id: "adjust", label: "Adjust", Icon: SlidersHorizontal },
    { id: "filters", label: "Filters", Icon: Aperture },
    { id: "effects", label: "Effects", Icon: WandSparkles },
    { id: "eraser", label: "Remove object", Icon: Eraser },
  ],
  [
    { id: "flip", label: "Flip", Icon: FlipHorizontal2 },
    { id: "layers", label: "Layers", Icon: Layers },
    { id: "transform", label: "Motion", Icon: ArrowUpRight },
    { id: "duplicate", label: "Duplicate", Icon: Copy },
    { id: "delete", label: "Delete", Icon: Trash2 },
  ],
];

const FRAME_CLASSES = {
  "9:16": "h-[min(444px,100%)] aspect-[9/16] max-w-full",
  "16:9": "w-[min(498px,100%)] aspect-video max-h-full",
  "1:1": "h-[min(368px,100%)] aspect-square max-w-full",
} as const;

export function EditorStage() {
  const aspectRatio = useStudioAspectRatio();
  const activeTool = useActiveToolbarTool();
  const clips = useTimelineClips();
  const selectedClipId = useSelectedClipId();
  const clipInserted = useClipInserted();
  const playing = useStudioPlaying();
  const { toolbarToolSelected, playToggled, playheadMoved } = useStudioActions();

  const activeClip = clips.find((c) => c.id === selectedClipId) ?? clips[0];
  const previewPhoto = clipInserted
    ? (activeClip?.previewPhoto ?? "/images/photos/sliced-bread.webp")
    : (activeClip?.previewPhoto ?? "/images/photos/sourdough-loaf.webp");
  const previewCaption = clipInserted
    ? (activeClip?.previewCaption ?? "Sliced fresh, still warm.")
    : (activeClip?.previewCaption ?? "Baked fresh at 4am.");

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-ab-stage">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-between px-3 py-[14px] sm:px-6">
        <div
          role="toolbar"
          aria-label="Clip editing tools"
          className="inline-flex h-[38px] max-w-full shrink-0 items-center overflow-x-auto rounded-full border border-ab-line bg-ab-surface px-2"
        >
          {TOOLBAR_GROUPS.map((group, groupIndex) => (
            <div key={groupIndex} className="flex items-center gap-1">
              {groupIndex > 0 && (
                <span className="mx-1.5 h-4 w-px bg-ab-line" aria-hidden="true" />
              )}
              {group.map(({ id, label, Icon }) => {
                const selected = activeTool === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    aria-pressed={selected}
                    onClick={() => toolbarToolSelected(id)}
                    className={cn(
                      "inline-flex size-[30px] items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                      selected
                        ? "bg-ab-soft text-ab-ink"
                        : "text-ab-muted hover:bg-ab-soft/60 hover:text-ab-ink",
                    )}
                  >
                    <Icon className="size-[15px] stroke-[1.75]" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center py-3">
          <div
            className={cn(
              "relative overflow-hidden rounded-[12px] bg-black shadow-[0_18px_50px_#00000099]",
              FRAME_CLASSES[aspectRatio],
            )}
          >
            <Image
              src={previewPhoto}
              alt={previewCaption}
              fill
              priority
              sizes="500px"
              className="object-cover"
            />
            <div className="pointer-events-none absolute inset-x-3 bottom-[16px] flex justify-center">
              <span className="rounded-[9px] bg-black/80 px-3.5 py-1.5 text-[15px] font-bold leading-tight text-white shadow-lg backdrop-blur-[2px]">
                {previewCaption}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-[18px] pb-0.5">
          <button
            type="button"
            aria-label="Jump to start"
            onClick={() => playheadMoved(0)}
            className="text-ab-muted transition-colors hover:text-ab-ink"
          >
            <SkipBack className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Step back 5 seconds"
            onClick={() => playheadMoved(3.4)}
            className="text-ab-muted transition-colors hover:text-ab-ink"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause preview" : "Play preview"}
            onClick={playToggled}
            className="inline-flex size-[36px] items-center justify-center rounded-full bg-white text-[#111111] shadow transition-colors hover:bg-white/90"
          >
            {playing ? (
              <Pause className="size-4 stroke-[2]" aria-hidden="true" />
            ) : (
              <Play className="size-4 translate-x-[1px] stroke-[2]" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            aria-label="Step forward 5 seconds"
            onClick={() => playheadMoved(13.4)}
            className="text-ab-muted transition-colors hover:text-ab-ink"
          >
            <RotateCw className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Jump to end"
            onClick={() => playheadMoved(24)}
            className="text-ab-muted transition-colors hover:text-ab-ink"
          >
            <SkipForward className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Toggle loop"
            className="text-ab-muted transition-colors hover:text-ab-ink"
          >
            <Repeat className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Fullscreen preview"
            className="text-ab-muted transition-colors hover:text-ab-ink"
          >
            <Maximize2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <EditorTimeline />
    </div>
  );
}
