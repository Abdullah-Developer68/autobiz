// Storyboard step matching ui_storyboard.png: stepper, AI Ad Studio header, 5 scene cards and footer actions.
"use client";

import {
  ChevronDown,
  Clapperboard,
  Info,
  RefreshCw,
  Sparkles,
  Video,
} from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { TagChip } from "@/components/ui/chip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Stepper } from "@/components/ui/stepper";
import { useModuleToast } from "@/lib/sample/modules";
import {
  CAMERA_MOVES,
  STORYBOARD_HEADER,
  STORYBOARD_STEPS,
} from "@/lib/sample/studio";
import { cn } from "@/lib/utils";
import {
  useSelectedSceneId,
  useStoryboardMode,
  useStoryboardScenes,
  useStudioActions,
} from "@/stores/studio";
import type { StoryboardGenerationMode } from "@/types/studio";

const MODE_OPTIONS: ReadonlyArray<{ value: StoryboardGenerationMode; label: string }> = [
  { value: "enhance", label: "Enhance my demo" },
  { value: "scratch", label: "Generate from scratch" },
];

export function StoryboardStage() {
  const mode = useStoryboardMode();
  const scenes = useStoryboardScenes();
  const selectedSceneId = useSelectedSceneId();
  const {
    storyboardModeChanged,
    sceneSelected,
    sceneCameraMoveChanged,
    viewModeChanged,
  } = useStudioActions();
  const moduleToast = useModuleToast();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-ab-stage px-4 pb-5 pt-4 xl:px-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Stepper steps={STORYBOARD_STEPS} current={1} fill={false} size="sm" />
        <SegmentedControl
          aria-label="Generation mode"
          size="sm"
          value={mode}
          onValueChange={storyboardModeChanged}
          options={MODE_OPTIONS}
          itemClassName="px-2.5 sm:px-3 text-[12px]"
        />
      </div>

      <section
        aria-label="AI Ad Studio summary"
        className="mt-[14px] rounded-[14px] border border-ab-line bg-ab-surface px-4 py-[14px] xl:px-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-ab-gray">
              {STORYBOARD_HEADER.eyebrow}
            </p>
            <h1 className="mt-1 text-[16px] font-semibold leading-snug tracking-[-0.015em] text-ab-ink sm:text-[17px]">
              {STORYBOARD_HEADER.headline}
            </h1>
          </div>

          <div className="flex w-full shrink-0 flex-col items-start gap-2 pt-0.5 sm:w-[180px] sm:items-end">
            <span className="text-[12px] text-ab-muted tabular-nums">
              {STORYBOARD_HEADER.progressLabel}
            </span>
            <ProgressBar
              value={STORYBOARD_HEADER.progressPercent}
              tone="white"
              track="soft"
              height={5}
              aria-label={STORYBOARD_HEADER.progressLabel}
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[11.5px] text-ab-gray">Pulled from your app:</span>
          {STORYBOARD_HEADER.appChips.map((chip) => (
            <TagChip
              key={chip}
              icon={<Sparkles className="size-3 text-ab-muted" aria-hidden="true" />}
              className="h-[25px] border-ab-line bg-ab-bg px-2 text-[11px] text-ab-body"
            >
              {chip}
            </TagChip>
          ))}
        </div>
      </section>

      <section
        aria-label="Storyboard scenes"
        className="mt-[14px] grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      >
        {scenes.map((scene) => {
          const selected = scene.id === selectedSceneId;
          return (
            <article
              key={scene.id}
              onClick={() => sceneSelected(scene.id)}
              className={cn(
                "flex cursor-pointer flex-col rounded-[14px] border bg-ab-surface p-[7px] transition-colors xl:min-h-[448px] 2xl:min-h-[476px]",
                selected
                  ? "border-[#757575]"
                  : "border-ab-line hover:border-ab-border-strong",
              )}
            >
              <div className="relative h-[240px] w-full shrink-0 overflow-hidden rounded-[10px] bg-ab-soft xl:h-[268px] 2xl:h-[310px]">
                <Image
                  src={scene.photo}
                  alt={scene.title}
                  fill
                  sizes="(min-width: 1280px) 180px, 50vw"
                  className="object-cover"
                />
                <span className="absolute left-2 top-2 inline-flex h-[20px] items-center rounded-full bg-black/70 px-2 text-[10.5px] font-medium text-white backdrop-blur-[2px]">
                  Scene {scene.number} · {scene.durationSec}s
                </span>
              </div>

              <div className="flex min-h-0 flex-1 flex-col px-1 pb-1 pt-2.5">
                <h2 className="text-[13px] font-semibold leading-tight text-ab-ink">
                  {scene.title}
                </h2>
                <p className="mt-1 text-[11px] leading-[1.35] text-ab-muted">
                  {scene.description}
                </p>
                <p className="mt-1.5 text-[11px] italic leading-[1.35] text-ab-body">
                  {scene.quote}
                </p>

                <div className="mt-auto pt-2" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="inline-flex h-[24px] items-center gap-1 rounded-full border border-ab-line bg-ab-soft px-2 text-[10.5px] text-ab-body transition-colors outline-none hover:border-ab-border-strong focus-visible:ring-2 focus-visible:ring-ab-blue/60"
                      >
                        <Video className="size-3 text-ab-muted" aria-hidden="true" />
                        <span>{scene.cameraMove}</span>
                        <ChevronDown className="size-3 text-ab-gray" aria-hidden="true" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="min-w-[160px]">
                      <DropdownMenuLabel>Camera move</DropdownMenuLabel>
                      {CAMERA_MOVES.map((move) => (
                        <DropdownMenuItem
                          key={move}
                          checked={scene.cameraMove === move}
                          onSelect={() => sceneCameraMoveChanged(scene.id, move)}
                        >
                          {move}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <footer className="mt-[16px] flex flex-wrap items-center justify-between gap-2.5 xl:flex-nowrap">
        <p className="flex min-w-0 items-center gap-1.5 text-[11px] text-ab-gray">
          <Info className="size-3.5 shrink-0 text-ab-gray" aria-hidden="true" />
          <span className="truncate">{STORYBOARD_HEADER.footerHint}</span>
        </p>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="md"
            className="h-[35px] whitespace-nowrap border-ab-ring bg-ab-stage px-3 text-[12px]"
            onClick={() =>
              moduleToast("video", "AI storyboard regeneration arrives with Module 9.")
            }
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Regenerate scenes
          </Button>
          <Button
            variant="primary"
            size="md"
            className="h-[35px] whitespace-nowrap px-3 text-[12px]"
            onClick={() => viewModeChanged("editor")}
          >
            <Clapperboard className="size-3.5" aria-hidden="true" />
            Generate video in Studio
          </Button>
        </div>
      </footer>
    </div>
  );
}
