// Video Studio timeline: toolbar, timecode, zoom slider, ruler, clip strip, captions, voiceover, music and playhead.
"use client";

import {
  ArrowLeftRight,
  Magnet,
  Maximize2,
  Mic,
  Music,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { MUSIC_TRACK_LABEL, VOICEOVER_TRACK_LABEL } from "@/lib/sample/studio";
import { cn } from "@/lib/utils";
import {
  useClipInserted,
  useSelectedClipId,
  useStudioActions,
  useStudioPlayheadSec,
  useStudioSnapEnabled,
  useStudioZoom,
  useTimelineClips,
} from "@/stores/studio";

function formatTimecode(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.round((seconds - Math.floor(seconds)) * 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

export function EditorTimeline() {
  const clips = useTimelineClips();
  const selectedClipId = useSelectedClipId();
  const clipInserted = useClipInserted();
  const snapEnabled = useStudioSnapEnabled();
  const zoom = useStudioZoom();
  const playheadSec = useStudioPlayheadSec();
  const {
    clipSelected,
    snapToggled,
    zoomChanged,
    playheadMoved,
    sampleClipUndone,
  } = useStudioActions();

  const totalSec = clips.reduce((sum, clip) => sum + clip.durationSec, 0);
  const playheadPct = Math.max(0, Math.min(100, (playheadSec / totalSec) * 100));

  const rulerMarks = clipInserted
    ? ["0:00", "0:04", "0:08", "0:12", "0:16", "0:20", "0:24"]
    : ["0:00", "0:04", "0:08", "0:12", "0:16", "0:20"];

  const voiceoverSegments = clipInserted
    ? [
        { left: "1%", width: "25%" },
        { left: "29.5%", width: "15.5%" },
        { left: "47.5%", width: "22.5%" },
        { left: "73%", width: "24.5%" },
      ]
    : [
        { left: "1%", width: "30.5%" },
        { left: "35%", width: "25%" },
        { left: "67%", width: "31%" },
      ];

  return (
    <section
      aria-label="Video timeline"
      className="flex h-[262px] shrink-0 flex-col border-t border-ab-line bg-ab-bg select-none"
    >
      <div className="flex h-[44px] shrink-0 items-center justify-between px-4">
        <div className="flex items-center gap-1">
          <IconButton label="Split at playhead" tone="plain" size="xs">
            <Scissors className="size-[15px]" aria-hidden="true" />
          </IconButton>
          <IconButton
            label="Remove selected clip"
            tone="plain"
            size="xs"
            onClick={() => {
              if (clipInserted && selectedClipId === "clip-sourdough-steam") {
                sampleClipUndone();
              }
            }}
          >
            <Trash2 className="size-[15px]" aria-hidden="true" />
          </IconButton>
          <IconButton label="Add track" tone="plain" size="xs">
            <Plus className="size-[15px]" aria-hidden="true" />
          </IconButton>
          <span className="mx-1 h-4 w-px bg-ab-line" aria-hidden="true" />
          <button
            type="button"
            aria-label="Toggle magnetic snap"
            aria-pressed={snapEnabled}
            onClick={snapToggled}
            className={cn(
              "inline-flex size-[30px] items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
              snapEnabled
                ? "border-ab-border-strong bg-ab-soft text-ab-ink"
                : "border-transparent text-ab-muted hover:text-ab-ink",
            )}
          >
            <Magnet className="size-[15px]" aria-hidden="true" />
          </button>
          <IconButton label="Ripple edit" tone="plain" size="xs">
            <ArrowLeftRight className="size-[15px]" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="text-[12px] tabular-nums">
          <span className="font-semibold text-ab-ink">{formatTimecode(playheadSec)}</span>
          <span className="mx-1 text-ab-gray">/</span>
          <span className="text-ab-muted">{formatTimecode(totalSec)}</span>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => zoomChanged(zoom - 10)}
            className="text-ab-muted transition-colors hover:text-ab-ink"
          >
            <ZoomOut className="size-[15px]" aria-hidden="true" />
          </button>
          <div className="relative flex w-[92px] items-center">
            <div className="h-[3px] w-full overflow-hidden rounded-full bg-ab-border-strong">
              <div className="h-full bg-white" style={{ width: `${zoom}%` }} />
            </div>
            <input
              type="range"
              min={10}
              max={100}
              value={zoom}
              aria-label="Timeline zoom"
              onChange={(e) => zoomChanged(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            <span
              className="pointer-events-none absolute size-[11px] -translate-x-1/2 rounded-full bg-white shadow"
              style={{ left: `${zoom}%` }}
              aria-hidden="true"
            />
          </div>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => zoomChanged(zoom + 10)}
            className="text-ab-muted transition-colors hover:text-ab-ink"
          >
            <ZoomIn className="size-[15px]" aria-hidden="true" />
          </button>
          <IconButton label="Fit timeline" tone="plain" size="xs" onClick={() => zoomChanged(52)}>
            <Maximize2 className="size-[14px]" aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col overflow-x-auto px-4 pb-3 pt-1">
        <div
          className="relative flex h-full min-w-[640px] flex-col"
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
            playheadMoved(Number((ratio * totalSec).toFixed(1)));
          }}
        >
          <div
            className="pointer-events-none absolute -bottom-3 top-[2px] z-20"
            style={{ left: `${playheadPct}%` }}
            aria-hidden="true"
          >
            <div className="h-[11px] w-[10px] -translate-x-1/2 rounded-t-[2px] rounded-b-[4px] bg-white shadow" />
            <div className="h-[calc(100%-11px)] w-[1.5px] -translate-x-1/2 bg-white" />
          </div>

          <div className="relative flex h-[22px] items-start">
            {rulerMarks.map((mark, index) => {
              const leftPct = (index * 4 * 100) / totalSec;
              return (
                <div
                  key={mark}
                  className="absolute top-0 flex flex-col items-start"
                  style={{ left: `${leftPct}%` }}
                >
                  <span className="pl-1 text-[10px] leading-none text-ab-gray tabular-nums">
                    {mark}
                  </span>
                  <span className="mt-1 h-[7px] w-px bg-ab-line" aria-hidden="true" />
                </div>
              );
            })}
          </div>

          <div className="mt-1 flex h-[58px] w-full gap-[3px]">
            {clips.map((clip) => {
              const selected = clip.id === selectedClipId && clipInserted;
              return (
                <button
                  key={clip.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    clipSelected(clip.id);
                  }}
                  style={{ flex: `${clip.durationSec} 1 0%` }}
                  className={cn(
                    "group relative h-full min-w-0 overflow-hidden rounded-[8px] border bg-ab-soft text-left outline-none transition-all",
                    selected
                      ? "border-white/90 ring-1 ring-white/50"
                      : "border-transparent hover:border-ab-border-strong",
                  )}
                >
                  <div className="flex h-full w-full">
                    {Array.from({ length: clip.tileCount }).map((_, idx) => (
                      <div key={idx} className="relative h-full min-w-0 flex-1 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={clip.photo}
                          alt=""
                          className="h-full w-full object-cover"
                          draggable={false}
                        />
                      </div>
                    ))}
                  </div>
                  {clip.badge && (
                    <span
                      className={cn(
                        "absolute inline-flex items-center gap-1 rounded-full bg-black/78 px-2.5 py-[3px] text-[11px] font-medium text-white backdrop-blur-[2px]",
                        clip.isGenerated
                          ? "left-1.5 top-1.5"
                          : "left-2 top-1/2 -translate-y-1/2",
                      )}
                    >
                      <Sparkles className="size-3 text-white/90" aria-hidden="true" />
                      <span>{clip.badge}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-[8px] flex h-[22px] w-full gap-[3px]">
            {clips.map((clip) => (
              <div
                key={clip.id}
                style={{ flex: `${clip.durationSec} 1 0%` }}
                className="min-w-0"
              >
                {clip.caption ? (
                  <div className="flex h-full items-center truncate rounded-[6px] border border-ab-line bg-ab-soft px-2.5 text-[10.5px] text-ab-muted">
                    <span className="truncate">{clip.caption}</span>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-[10px] flex flex-col gap-[6px]">
            <div className="flex items-center gap-1.5 text-[10px] leading-none text-ab-gray">
              <Mic className="size-3 text-ab-gray" aria-hidden="true" />
              <span>{VOICEOVER_TRACK_LABEL}</span>
            </div>
            <div className="relative h-[4px] w-full">
              {voiceoverSegments.map((seg, idx) => (
                <span
                  key={idx}
                  className="absolute top-0 h-[3px] rounded-full bg-[#c9c9c9]"
                  style={{ left: seg.left, width: seg.width }}
                />
              ))}
            </div>
          </div>

          <div className="mt-[12px] flex flex-col gap-[6px]">
            <div className="flex items-center gap-1.5 text-[10px] leading-none text-ab-gray">
              <Music className="size-3 text-ab-gray" aria-hidden="true" />
              <span>{MUSIC_TRACK_LABEL}</span>
            </div>
            <div className="h-[3px] w-full rounded-full bg-[#6e6e6e]" />
          </div>
        </div>
      </div>
    </section>
  );
}
