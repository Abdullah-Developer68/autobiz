// Schedule an AI agent dialog (ui_schedule): multi-day picker, cadence, post time, channels, and options.
"use client";

import { CalendarCheck, Check, Clock, Sparkles, X } from "lucide-react";
import { MascotAvatar } from "@/components/ui/avatar";
import { BrandIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import {
  DECEMBER_2026_DAYS,
  MARKETING_PROJECTS,
  SCHEDULE_CHANNELS,
} from "@/lib/sample/marketing";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import {
  useMarketingActions,
  useScheduleAgent,
  useScheduleAskBeforePosting,
  useScheduleCadence,
  useScheduleChannels,
  useScheduleDialogOpen,
  useSchedulePostTime,
  useScheduleProjectId,
  useScheduleSelectedDays,
  useScheduleUseReadyAds,
  useScheduleWriteNewPosts,
} from "@/stores/marketing";
import type { ScheduleCadence } from "@/types/marketing";
import { MarketingProjectSelect } from "./marketing-shared";

const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"] as const;

const CADENCE_OPTIONS: ReadonlyArray<{ value: ScheduleCadence; label: string }> = [
  { value: "once", label: "Once" },
  { value: "weekly", label: "Every week" },
  { value: "biweekly", label: "Every 2 weeks" },
];

export function ScheduleAgentDialog() {
  const open = useScheduleDialogOpen();
  const agent = useScheduleAgent();
  const projectId = useScheduleProjectId();
  const selectedDays = useScheduleSelectedDays();
  const cadence = useScheduleCadence();
  const postTime = useSchedulePostTime();
  const selectedChannels = useScheduleChannels();
  const useReadyAds = useScheduleUseReadyAds();
  const writeNewPosts = useScheduleWriteNewPosts();
  const askBeforePosting = useScheduleAskBeforePosting();

  const {
    scheduleDialogClosed,
    scheduleAgentSelected,
    scheduleProjectSelected,
    scheduleDayToggled,
    scheduleCadenceSelected,
    schedulePostTimeSelected,
    scheduleChannelToggled,
    scheduleOptionToggled,
  } = useMarketingActions();
  const moduleToast = useModuleToast();

  const agentLabel = agent === "bizzy" ? "Bizzy" : "Reel";
  const project = MARKETING_PROJECTS.find((p) => p.id === projectId) ?? MARKETING_PROJECTS[0]!;

  const daysCount = selectedDays.length;
  const channelsCount = selectedChannels.length;
  const totalPosts = daysCount * channelsCount;
  const minDay = daysCount > 0 ? Math.min(...selectedDays) : null;
  const maxDay = daysCount > 0 ? Math.max(...selectedDays) : null;
  const dateRange =
    minDay === null
      ? "Pick days"
      : minDay === maxDay
        ? `Dec ${minDay}`
        : `Dec ${minDay} – Dec ${maxDay}`;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && scheduleDialogClosed()}>
      <DialogContent
        showClose={false}
        className="flex max-h-[calc(100vh-2rem)] w-[560px] max-w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden rounded-[20px] border border-ab-input-line bg-[#1e1e1e] p-0"
      >
        <div className="flex items-center gap-3.5 border-b border-ab-line px-6 py-3.5">
          <MascotAvatar mascot={agent} size={38} />
          <div className="min-w-0 flex-1">
            <DialogTitle className="text-[16px] font-semibold leading-tight text-ab-ink">
              Schedule an AI agent
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-[12px] leading-tight text-ab-gray">
              Pick the days and channels. Your agent writes, tailors and posts.
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={scheduleDialogClosed}
            aria-label="Close"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto px-4 py-3.5 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11.5px] font-medium text-ab-gray">Agent</span>
              <SegmentedControl
                value={agent}
                onValueChange={scheduleAgentSelected}
                fill
                size="md"
                className="h-[38px]"
                options={[
                  {
                    value: "bizzy",
                    label: "Bizzy",
                    icon: <MascotAvatar mascot="bizzy" size={18} />,
                  },
                  {
                    value: "reel",
                    label: "Reel",
                    icon: <MascotAvatar mascot="reel" size={18} />,
                  },
                ]}
                aria-label="Choose AI agent"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11.5px] font-medium text-ab-gray">Project</span>
              <MarketingProjectSelect
                value={projectId}
                onSelect={scheduleProjectSelected}
                size="md"
                className="bg-ab-bg"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-ab-gray">
                Posting days · December
              </span>
              <span className="text-[11.5px] text-ab-gray">
                {daysCount} {daysCount === 1 ? "day" : "days"} selected
              </span>
            </div>

            <div className="rounded-[12px] border border-ab-line bg-ab-bg px-4 py-3">
              <div className="grid grid-cols-7 pb-1.5 text-center text-[11px] font-medium text-ab-gray">
                {WEEKDAY_LETTERS.map((letter, idx) => (
                  <span key={`${letter}-${idx}`}>{letter}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-1 text-center">
                {DECEMBER_2026_DAYS.map((cell) => {
                  const inMonth = cell.monthOffset === 0;
                  const isPast = inMonth && cell.day < 14;
                  const isToday = inMonth && cell.day === 14;
                  const isSelected = inMonth && selectedDays.includes(cell.day);
                  const selectable = inMonth && cell.day >= 14;

                  return (
                    <div
                      key={`${cell.monthOffset}-${cell.day}`}
                      className="flex h-[29px] items-center justify-center"
                    >
                      <button
                        type="button"
                        disabled={!selectable}
                        onClick={() => selectable && scheduleDayToggled(cell.day)}
                        aria-pressed={isSelected}
                        aria-label={`December ${cell.day}`}
                        className={cn(
                          "flex size-[28px] items-center justify-center rounded-full text-[12px] font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                          isSelected && "bg-white font-semibold text-[#111111]",
                          !isSelected && isToday && "border border-ab-border-strong text-ab-ink",
                          !isSelected &&
                            selectable &&
                            !isToday &&
                            "text-ab-ink hover:bg-ab-soft",
                          (!inMonth || isPast) && "cursor-default text-ab-gray/45",
                        )}
                      >
                        {cell.day}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              {CADENCE_OPTIONS.map((option) => {
                const active = option.value === cadence;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => scheduleCadenceSelected(option.value)}
                    className={cn(
                      "inline-flex h-[30px] items-center rounded-full border px-3.5 text-[12px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                      active
                        ? "border-ab-chip-selected bg-ab-soft text-ab-ink"
                        : "border-ab-line bg-ab-bg text-ab-muted hover:text-ab-ink",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11.5px] font-medium text-ab-gray">Post time</span>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={postTime === "ai_best"}
                onClick={() => schedulePostTimeSelected("ai_best")}
                className={cn(
                  "flex flex-col gap-0.5 rounded-[10px] border px-3.5 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                  postTime === "ai_best"
                    ? "border-ab-chip-selected bg-ab-soft"
                    : "border-ab-line bg-ab-bg hover:border-ab-border-strong",
                )}
              >
                <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ab-ink">
                  <Sparkles className="size-3.5 text-ab-muted" aria-hidden="true" />
                  <span>AI best time</span>
                </span>
                <span className="text-[11px] text-ab-gray">
                  {agentLabel} picks per channel
                </span>
              </button>

              <button
                type="button"
                aria-pressed={postTime === "fixed"}
                onClick={() => schedulePostTimeSelected("fixed")}
                className={cn(
                  "flex flex-col gap-0.5 rounded-[10px] border px-3.5 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                  postTime === "fixed"
                    ? "border-ab-chip-selected bg-ab-soft"
                    : "border-ab-line bg-ab-bg hover:border-ab-border-strong",
                )}
              >
                <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ab-ink">
                  <Clock className="size-3.5 text-ab-muted" aria-hidden="true" />
                  <span>Fixed time</span>
                </span>
                <span className="text-[11px] text-ab-gray">6:00 PM · New York</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11.5px] font-medium text-ab-gray">Channels</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {SCHEDULE_CHANNELS.map((channel) => {
                const selected = selectedChannels.includes(channel.id);
                return (
                  <button
                    key={channel.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => scheduleChannelToggled(channel.id)}
                    style={
                      selected
                        ? {
                            backgroundColor: channel.selectedBg,
                            borderColor: channel.selectedBorder,
                          }
                        : undefined
                    }
                    className={cn(
                      "inline-flex h-[30px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[11.5px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                      selected
                        ? "text-ab-ink"
                        : "border-ab-line bg-ab-bg text-ab-body hover:border-ab-border-strong hover:text-ab-ink",
                    )}
                  >
                    <BrandIcon brand={channel.id} size={13} title={channel.label} />
                    <span>{channel.label}</span>
                    {selected && (
                      <Check
                        className="size-3"
                        style={{ color: channel.checkColor }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-ab-line pt-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold leading-tight text-ab-ink">
                  Use ready ads from Video Studio
                </div>
                <div className="mt-0.5 text-[11px] leading-tight text-ab-gray">
                  {project.createdAdsCount} ads available for {project.shortName}
                </div>
              </div>
              <Switch
                checked={useReadyAds}
                onCheckedChange={() => scheduleOptionToggled("useReadyAds")}
                aria-label="Use ready ads from Video Studio"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold leading-tight text-ab-ink">
                  Let {agentLabel} write new posts
                </div>
                <div className="mt-0.5 text-[11px] leading-tight text-ab-gray">
                  Captions, hashtags and images per channel
                </div>
              </div>
              <Switch
                checked={writeNewPosts}
                onCheckedChange={() => scheduleOptionToggled("writeNewPosts")}
                aria-label={`Let ${agentLabel} write new posts`}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold leading-tight text-ab-ink">
                  Ask me before posting
                </div>
                <div className="mt-0.5 text-[11px] leading-tight text-ab-gray">
                  You approve each post the day before
                </div>
              </div>
              <Switch
                checked={askBeforePosting}
                onCheckedChange={() => scheduleOptionToggled("askBeforePosting")}
                aria-label="Ask me before posting"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ab-line bg-[#1e1e1e] px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold leading-tight text-ab-ink">
              {totalPosts} {totalPosts === 1 ? "post" : "posts"} · {dateRange}
            </div>
            <div className="mt-0.5 text-[11.5px] leading-tight text-ab-gray">
              {daysCount} {daysCount === 1 ? "day" : "days"} × {channelsCount}{" "}
              {channelsCount === 1 ? "channel" : "channels"}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              onClick={scheduleDialogClosed}
              className="h-[36px] px-4 text-[12.5px]"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                moduleToast(
                  "social",
                  `Scheduling ${agentLabel} (${totalPosts} posts) arrives with Module 10.`,
                )
              }
              className="h-[36px] px-4 text-[12.5px]"
            >
              <CalendarCheck className="size-3.5" aria-hidden="true" />
              <span>Schedule {agentLabel}</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
