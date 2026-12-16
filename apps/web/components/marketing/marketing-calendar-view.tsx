// Marketing Calendar screen (ui_calendar) with Schedule AI Agent dialog (ui_schedule).
"use client";

import { CalendarClock, CalendarPlus, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Breadcrumb, TopBar } from "@/components/layout";
import { MascotAvatar } from "@/components/ui/avatar";
import { BrandIcon, BrandIconRow } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import {
  AI_AGENT_SCHEDULES,
  CALENDAR_BIZZY_BATCHES,
  CALENDAR_BRAND_FILTERS,
  CALENDAR_POSTS,
  DECEMBER_2026_DAYS,
  HUB_PROJECT_FILTERS,
} from "@/lib/sample/marketing";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import {
  useAgentSchedulesEnabled,
  useCalendarBrandFilter,
  useCalendarMonthIndex,
  useCalendarProjectFilter,
  useCalendarSelectedDay,
  useCalendarView,
  useMarketingActions,
  useScheduleAgent,
  useScheduleDialogOpen,
  useScheduleSelectedDays,
} from "@/stores/marketing";
import type { CalendarPostItem, CalendarViewMode } from "@/types/marketing";
import { AutopilotPill, SocialAccountsPill, useMarketingBasePath } from "./marketing-shared";
import { OAuthConnectDialog } from "./oauth-connect-dialog";
import { ScheduleAgentDialog } from "./schedule-agent-dialog";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const VIEW_OPTIONS: ReadonlyArray<{ value: CalendarViewMode; label: string }> = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
  { value: "list", label: "List" },
];

// Build a Monday-first 35-cell grid for months navigated away from December 2026.
function buildMonthCells(monthOffsetFromDec2026: number) {
  if (monthOffsetFromDec2026 === 0) return DECEMBER_2026_DAYS;
  const date = new Date(2026, 11 + monthOffsetFromDec2026, 1);
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();
  const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  const cells: Array<{ day: number; monthOffset: -1 | 0 | 1; weekday: string }> = [];
  for (let i = 0; i < 35; i++) {
    const raw = i - firstDow + 1;
    if (raw <= 0) {
      cells.push({ day: daysInPrev + raw, monthOffset: -1, weekday: dayNames[i % 7]! });
    } else if (raw > daysInMonth) {
      cells.push({ day: raw - daysInMonth, monthOffset: 1, weekday: dayNames[i % 7]! });
    } else {
      cells.push({ day: raw, monthOffset: 0, weekday: dayNames[i % 7]! });
    }
  }
  return cells;
}

function getMonthHeading(monthIndex: number) {
  const d = new Date(2026, 11 + monthIndex, 1);
  return {
    full: `${MONTH_NAMES[d.getMonth()]!} ${d.getFullYear()}`,
    shortMonth: MONTH_NAMES[d.getMonth()]!.slice(0, 3),
  };
}

function useFilteredCalendarPosts(): ReadonlyArray<CalendarPostItem> {
  const monthIndex = useCalendarMonthIndex();
  const projectFilter = useCalendarProjectFilter();
  const brandFilter = useCalendarBrandFilter();

  if (monthIndex !== 0) return [];
  return CALENDAR_POSTS.filter((post) => {
    if (projectFilter !== "all" && post.projectKey !== projectFilter) return false;
    if (brandFilter && post.brand !== brandFilter) return false;
    return true;
  });
}

function CalendarMonthGrid() {
  const monthIndex = useCalendarMonthIndex();
  const selectedDay = useCalendarSelectedDay();
  const scheduleDialogOpen = useScheduleDialogOpen();
  const scheduleSelectedDays = useScheduleSelectedDays();
  const scheduleAgent = useScheduleAgent();
  const brandFilter = useCalendarBrandFilter();
  const { calendarDaySelected } = useMarketingActions();

  const posts = useFilteredCalendarPosts();
  const cells = buildMonthCells(monthIndex);
  const plannedLabel = `${scheduleAgent === "bizzy" ? "Bizzy" : "Reel"} · planned`;

  return (
    <div className="flex min-h-[460px] flex-1 flex-col overflow-x-auto rounded-[12px] border border-ab-line bg-ab-bg xl:min-h-0">
      <div className="flex min-h-0 min-w-[680px] flex-1 flex-col">
        <div className="grid h-[32px] shrink-0 grid-cols-7 border-b border-ab-line">
          {WEEKDAYS.map((day) => (
            <div key={day} className="flex items-center px-2.5 text-[11px] font-medium text-ab-gray">
              {day}
            </div>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 grid-rows-5 divide-y divide-ab-line">
        {[0, 1, 2, 3, 4].map((rowIndex) => (
          <div key={rowIndex} className="grid min-h-0 grid-cols-7 divide-x divide-ab-line">
            {cells.slice(rowIndex * 7, rowIndex * 7 + 7).map((cell) => {
              const inMonth = cell.monthOffset === 0;
              const isToday = monthIndex === 0 && inMonth && cell.day === 14;
              const isSelected = inMonth && cell.day === selectedDay;

              const dayPosts = inMonth ? posts.filter((p) => p.day === cell.day) : [];
              // On Dec 17, display the two 6p reels in the grid cell with "+2 more", matching ui_calendar.png
              const orderedCellPosts =
                dayPosts.length > 2
                  ? [
                      ...dayPosts.filter((p) => p.shortTime === "6p"),
                      ...dayPosts.filter((p) => p.shortTime !== "6p"),
                    ]
                  : dayPosts;
              const visiblePosts = orderedCellPosts.slice(0, 2);
              const overflowCount = Math.max(0, orderedCellPosts.length - 2);

              const bizzyBatch =
                monthIndex === 0 && inMonth && !brandFilter
                  ? CALENDAR_BIZZY_BATCHES.find((b) => b.day === cell.day)
                  : undefined;

              const showPlannedChip =
                monthIndex === 0 &&
                inMonth &&
                scheduleDialogOpen &&
                scheduleSelectedDays.includes(cell.day);

              return (
                <button
                  key={`${cell.monthOffset}-${cell.day}`}
                  type="button"
                  disabled={!inMonth}
                  onClick={() => inMonth && calendarDaySelected(cell.day)}
                  className={cn(
                    "flex min-h-0 flex-col gap-1.5 overflow-hidden px-1.5 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ab-blue/60",
                    isSelected ? "bg-ab-soft" : inMonth ? "bg-ab-bg hover:bg-ab-surface/40" : "bg-ab-bg",
                    !inMonth && "cursor-default",
                  )}
                >
                  <div className="flex items-center pl-0.5">
                    {isToday ? (
                      <span className="flex size-[24px] items-center justify-center rounded-full bg-white text-[11.5px] font-semibold text-[#111111]">
                        {cell.day}
                      </span>
                    ) : (
                      <span
                        className={cn(
                          "px-0.5 text-[11.5px] font-medium tabular-nums",
                          !inMonth
                            ? "text-ab-gray/50"
                            : isSelected
                              ? "font-semibold text-ab-ink"
                              : "text-ab-body",
                        )}
                      >
                        {cell.day}
                      </span>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-col gap-1">
                    {visiblePosts.map((post) => (
                      <div
                        key={post.id}
                        className="flex h-[24px] min-w-0 items-center gap-1 rounded-[6px] border border-ab-line bg-ab-surface px-1.5 text-[10px] tracking-[-0.01em]"
                      >
                        <BrandIcon brand={post.brand} size={11} />
                        <span className="shrink-0 font-semibold text-ab-ink">{post.shortTime}</span>
                        <span className="min-w-0 truncate text-ab-muted">{post.title}</span>
                      </div>
                    ))}

                    {bizzyBatch && (
                      <div className="flex h-[24px] min-w-0 items-center gap-1.5 rounded-[6px] border border-dashed border-ab-border-strong px-1.5 text-[10.5px]">
                        <MascotAvatar mascot="bizzy" size={14} />
                        <span className="min-w-0 truncate text-ab-body">
                          Bizzy · {bizzyBatch.postCount} posts
                        </span>
                      </div>
                    )}

                    {showPlannedChip && (
                      <div className="flex h-[24px] min-w-0 items-center gap-1.5 rounded-[6px] border border-dashed border-ab-border-strong px-1.5 text-[10.5px]">
                        <MascotAvatar mascot={scheduleAgent} size={14} />
                        <span className="min-w-0 truncate text-ab-body">{plannedLabel}</span>
                      </div>
                    )}

                    {overflowCount > 0 && (
                      <span className="pl-1 text-[10.5px] font-medium text-ab-gray">
                        +{overflowCount} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ))}
        </div>
      </div>
    </div>
  );
}

function CalendarWeekView() {
  const monthIndex = useCalendarMonthIndex();
  const selectedDay = useCalendarSelectedDay();
  const { calendarDaySelected } = useMarketingActions();
  const posts = useFilteredCalendarPosts();
  const cells = buildMonthCells(monthIndex);

  const selectedIndex = Math.max(
    0,
    cells.findIndex((c) => c.monthOffset === 0 && c.day === selectedDay),
  );
  const weekStart = Math.floor(selectedIndex / 7) * 7;
  const weekCells = cells.slice(weekStart, weekStart + 7);

  return (
    <div className="flex min-h-[420px] flex-1 flex-col overflow-x-auto rounded-[12px] border border-ab-line bg-ab-bg xl:min-h-0">
      <div className="flex min-h-0 min-w-[680px] flex-1 flex-col">
        <div className="grid grid-cols-7 divide-x divide-ab-line border-b border-ab-line">
        {weekCells.map((cell, idx) => {
          const isSelected = cell.monthOffset === 0 && cell.day === selectedDay;
          return (
            <button
              key={`${cell.monthOffset}-${cell.day}`}
              type="button"
              disabled={cell.monthOffset !== 0}
              onClick={() => cell.monthOffset === 0 && calendarDaySelected(cell.day)}
              className={cn(
                "flex items-center justify-between px-3 py-2.5 text-left transition-colors",
                isSelected ? "bg-ab-soft" : "hover:bg-ab-surface/40",
              )}
            >
              <span className="text-[11px] font-medium text-ab-gray">{WEEKDAYS[idx]}</span>
              <span
                className={cn(
                  "text-[13px] font-semibold tabular-nums",
                  cell.monthOffset !== 0 ? "text-ab-gray/50" : "text-ab-ink",
                )}
              >
                {cell.day}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-7 divide-x divide-ab-line overflow-y-auto">
        {weekCells.map((cell) => {
          const dayPosts =
            cell.monthOffset === 0 ? posts.filter((p) => p.day === cell.day) : [];
          const isSelected = cell.monthOffset === 0 && cell.day === selectedDay;
          return (
            <div
              key={`${cell.monthOffset}-${cell.day}`}
              className={cn("flex flex-col gap-2 p-2.5", isSelected && "bg-ab-soft/60")}
            >
              {dayPosts.length === 0 ? (
                <span className="text-[11px] text-ab-gray/60">No posts</span>
              ) : (
                dayPosts.map((post) => (
                  <div
                    key={post.id}
                    className="flex flex-col gap-1 rounded-[8px] border border-ab-line bg-ab-surface p-2"
                  >
                    <div className="flex items-center gap-1.5">
                      <BrandIcon brand={post.brand} size={13} />
                      <span className="text-[11px] font-semibold text-ab-ink">
                        {post.fullTime}
                      </span>
                    </div>
                    <div className="text-[12px] font-medium text-ab-ink">{post.title}</div>
                    <div className="text-[10.5px] text-ab-gray">{post.subtitle}</div>
                  </div>
                ))
              )}
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}

function CalendarListView() {
  const monthIndex = useCalendarMonthIndex();
  const selectedDay = useCalendarSelectedDay();
  const { calendarDaySelected } = useMarketingActions();
  const posts = useFilteredCalendarPosts();
  const { shortMonth } = getMonthHeading(monthIndex);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-[12px] border border-ab-line bg-ab-bg divide-y divide-ab-line">
      {posts.length === 0 ? (
        <div className="flex flex-1 items-center justify-center p-8 text-[13px] text-ab-muted">
          No scheduled posts for this month and filter.
        </div>
      ) : (
        posts.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => calendarDaySelected(post.day)}
            className={cn(
              "flex items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-ab-surface/50",
              post.day === selectedDay && "bg-ab-soft/60",
            )}
          >
            <span className="w-[72px] shrink-0 text-[12px] font-semibold text-ab-body tabular-nums">
              {shortMonth} {post.day}
            </span>
            <span className="w-[68px] shrink-0 text-[12px] text-ab-gray tabular-nums">
              {post.fullTime}
            </span>
            <BrandIcon brand={post.brand} size={16} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold text-ab-ink">{post.title}</div>
              <div className="truncate text-[11.5px] text-ab-gray">{post.subtitle}</div>
            </div>
            <span className="inline-flex h-[24px] items-center rounded-full border border-ab-line bg-ab-surface px-2.5 text-[11px] font-medium text-ab-muted">
              {post.status}
            </span>
          </button>
        ))
      )}
    </div>
  );
}

function CalendarRightPanel() {
  const monthIndex = useCalendarMonthIndex();
  const selectedDay = useCalendarSelectedDay();
  const schedulesEnabled = useAgentSchedulesEnabled();
  const { agentScheduleToggled, scheduleDialogOpened } = useMarketingActions();
  const moduleToast = useModuleToast();

  const posts = useFilteredCalendarPosts();
  const cells = buildMonthCells(monthIndex);
  const selectedCell = cells.find((c) => c.monthOffset === 0 && c.day === selectedDay);
  const { shortMonth } = getMonthHeading(monthIndex);

  const dayPosts = posts.filter((p) => p.day === selectedDay);
  const bizzyCount = dayPosts.filter((p) => p.writtenByBizzy).length;
  const heading = `${selectedCell?.weekday ?? "Thursday"}, ${shortMonth} ${selectedDay}`;

  return (
    <aside className="flex w-full shrink-0 flex-col border-t border-ab-line bg-ab-bg px-3.5 py-4 xl:w-[292px] xl:border-l xl:border-t-0 2xl:w-[332px]">
      <div className="px-0.5">
        <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-ab-ink">{heading}</h2>
        <p className="mt-0.5 text-[12px] text-ab-gray">
          {dayPosts.length} {dayPosts.length === 1 ? "post" : "posts"}
          {bizzyCount > 0 ? ` · ${bizzyCount} written by Bizzy` : ""}
        </p>
      </div>

      <div className="mt-3.5 flex flex-col gap-2 overflow-y-auto">
        {dayPosts.length === 0 ? (
          <div className="rounded-[12px] border border-ab-line bg-ab-surface/40 px-3.5 py-5 text-center text-[12px] text-ab-muted">
            No posts scheduled for {shortMonth} {selectedDay}.
          </div>
        ) : (
          dayPosts.map((post) => (
            <div
              key={post.id}
              className="flex items-center gap-2 rounded-[12px] border border-ab-line bg-ab-surface/60 px-2.5 py-2.5"
            >
              <span className="w-[52px] shrink-0 whitespace-nowrap text-[10.5px] font-semibold text-ab-body tabular-nums">
                {post.fullTime}
              </span>
              <span className="flex size-[26px] shrink-0 items-center justify-center rounded-[7px] border border-ab-line bg-ab-bg">
                <BrandIcon brand={post.brand} size={14} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-semibold leading-tight text-ab-ink">
                  {post.title}
                </div>
                <div className="mt-0.5 truncate text-[10.5px] leading-tight text-ab-gray">
                  {post.subtitle}
                </div>
              </div>
              {post.status === "Approve" ? (
                <button
                  type="button"
                  onClick={() =>
                    moduleToast("social", `Approving "${post.title}" arrives with Module 10.`)
                  }
                  className="inline-flex h-[24px] shrink-0 items-center gap-1 rounded-full border border-ab-border-strong bg-ab-soft px-2 text-[10.5px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
                >
                  <Sparkles className="size-2.5 text-ab-muted" aria-hidden="true" />
                  <span>Approve</span>
                </button>
              ) : post.status === "Bizzy draft" ? (
                <span className="inline-flex h-[24px] shrink-0 items-center gap-1 rounded-full border border-ab-line bg-ab-bg px-2 text-[10.5px] font-medium text-ab-muted">
                  <Sparkles className="size-2.5 text-ab-gray" aria-hidden="true" />
                  <span>Bizzy draft</span>
                </span>
              ) : (
                <span className="inline-flex h-[24px] shrink-0 items-center rounded-full border border-ab-line bg-ab-bg px-2 text-[10.5px] font-medium text-ab-muted">
                  Scheduled
                </span>
              )}
            </div>
          ))
        )}
      </div>

      <div className="mt-5 flex flex-col gap-2.5">
        <span className="text-[12px] font-medium text-ab-gray">AI agent schedule</span>
        {AI_AGENT_SCHEDULES.map((item) => {
          const enabled = schedulesEnabled[item.id] ?? item.defaultEnabled;
          return (
            <div
              key={item.id}
              className="flex flex-col gap-2.5 rounded-[12px] border border-ab-line bg-ab-surface/60 p-3"
            >
              <div className="flex items-center gap-2.5">
                <MascotAvatar mascot={item.mascot} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-semibold leading-tight text-ab-ink">
                    {item.title}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] leading-tight text-ab-gray">
                    {enabled ? item.cadence : item.pausedCadence}
                  </div>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={() => agentScheduleToggled(item.id)}
                  aria-label={`Toggle ${item.title}`}
                />
              </div>
              <div className="flex items-center gap-2">
                <BrandIconRow brands={item.brands} size={13} className="gap-1.5" />
                <span className="truncate text-[11px] text-ab-gray">
                  {enabled ? item.nextSummary : item.pausedSummary}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-auto pt-4">
        <button
          type="button"
          onClick={scheduleDialogOpened}
          className="inline-flex h-[38px] w-full items-center justify-center gap-2 rounded-full border border-ab-line bg-ab-surface text-[12.5px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
        >
          <CalendarClock className="size-4 text-ab-muted" aria-hidden="true" />
          <span>Schedule an AI agent</span>
        </button>
      </div>
    </aside>
  );
}

export function MarketingCalendarView() {
  const projectFilter = useCalendarProjectFilter();
  const monthIndex = useCalendarMonthIndex();
  const brandFilter = useCalendarBrandFilter();
  const view = useCalendarView();
  const {
    calendarProjectFiltered,
    calendarMonthStepped,
    calendarTodayReset,
    calendarBrandFilterToggled,
    calendarViewSelected,
  } = useMarketingActions();
  const basePath = useMarketingBasePath();

  const { full: monthHeading } = getMonthHeading(monthIndex);

  return (
    <div className="flex h-full min-h-0 flex-col bg-ab-stage text-ab-ink">
      <TopBar
        className="h-[54px] min-h-[54px] bg-ab-bg px-3 sm:px-4"
        left={
          <div className="flex min-w-0 items-center gap-2.5">
            <Breadcrumb
              items={[{ label: "Marketing Hub", href: basePath }, { label: "Calendar" }]}
            />
            <SegmentedControl
              value={projectFilter}
              onValueChange={calendarProjectFiltered}
              options={HUB_PROJECT_FILTERS}
              size="sm"
              className="hidden h-[30px] xl:inline-flex"
              itemClassName="px-2.5 text-[11px]"
              aria-label="Filter calendar by project"
            />
          </div>
        }
        right={
          <div className="flex items-center gap-1.5 sm:gap-2">
            <SocialAccountsPill className="hidden h-[32px] px-2.5 text-[11.5px] lg:inline-flex" />
            <AutopilotPill className="hidden h-[32px] px-2.5 text-[11.5px] xl:inline-flex" />
            <Button asChild variant="primary" className="h-[32px] px-3 text-[12px] sm:px-3.5">
              <Link href={`${basePath}/post`}>
                <CalendarPlus className="size-3.5" aria-hidden="true" />
                <span>Schedule post</span>
              </Link>
            </Button>
          </div>
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto xl:flex-row xl:overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col bg-ab-stage px-3.5 pb-4 pt-3.5 sm:px-4 xl:overflow-hidden">
          <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-ab-ink">
                {monthHeading}
              </h1>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => calendarMonthStepped(-1)}
                  className="inline-flex size-7 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-surface hover:text-ab-ink"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => calendarMonthStepped(1)}
                  className="inline-flex size-7 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-surface hover:text-ab-ink"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                onClick={calendarTodayReset}
                className="inline-flex h-[30px] items-center rounded-full border border-ab-line bg-ab-bg px-3.5 text-[12px] font-medium text-ab-ink transition-colors hover:bg-ab-surface"
              >
                Today
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <div
                className="flex h-[32px] items-center gap-1 rounded-full border border-ab-line bg-ab-bg px-2"
                role="group"
                aria-label="Filter by social platform"
              >
                {CALENDAR_BRAND_FILTERS.map((brand) => {
                  const active = brandFilter === brand;
                  const dimmed = brandFilter !== null && !active;
                  return (
                    <button
                      key={brand}
                      type="button"
                      aria-pressed={active}
                      aria-label={`Filter by ${brand}`}
                      onClick={() => calendarBrandFilterToggled(brand)}
                      className={cn(
                        "flex size-[24px] items-center justify-center rounded-full transition-all",
                        active && "bg-ab-soft ring-1 ring-ab-border-strong",
                        dimmed && "opacity-35 hover:opacity-75",
                      )}
                    >
                      <BrandIcon brand={brand} size={14} />
                    </button>
                  );
                })}
              </div>

              <SegmentedControl
                value={view}
                onValueChange={calendarViewSelected}
                options={VIEW_OPTIONS}
                size="sm"
                className="h-[32px]"
                itemClassName="px-3 text-[12px]"
                aria-label="Calendar view mode"
              />
            </div>
          </div>

          {view === "month" && <CalendarMonthGrid />}
          {view === "week" && <CalendarWeekView />}
          {view === "list" && <CalendarListView />}
        </div>

        <CalendarRightPanel />
      </div>

      <OAuthConnectDialog />
      <ScheduleAgentDialog />
    </div>
  );
}
