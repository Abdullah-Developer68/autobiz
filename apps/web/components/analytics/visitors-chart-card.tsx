// Paired bar chart card ("Visitors per day") built with plain flex bars to match ui_analytics.
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useAnalyticsDataset } from "@/stores/analytics";

export function VisitorsChartCard() {
  const dataset = useAnalyticsDataset();
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const points = dataset.visitorsPerDay;
  const maxVal = dataset.chartMax;
  const hoveredPoint = hoveredId ? points.find((p) => p.id === hoveredId) ?? null : null;

  return (
    <section
      aria-label="Visitors per day"
      className="flex h-[286px] flex-col rounded-[14px] border border-ab-line bg-ab-surface px-[18px] pb-[15px] pt-[16px]"
    >
      <div className="grid grid-cols-3 items-center">
        <h2 className="text-[13px] font-semibold text-ab-ink">Visitors per day</h2>
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-ab-muted">
          <span className="size-[8px] rounded-[2px] bg-white" aria-hidden="true" />
          <span>Visitors</span>
        </div>
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-ab-muted">
          <span className="size-[8px] rounded-[2px] bg-ab-chip-selected" aria-hidden="true" />
          <span>Sign-ups</span>
        </div>
      </div>

      <div className="relative mt-[18px] flex min-h-0 flex-1 flex-col">
        {hoveredPoint && (
          <div className="pointer-events-none absolute right-0 top-0 z-10 flex items-center gap-2.5 rounded-full border border-ab-line bg-ab-popover px-2.5 py-1 text-[11px] text-ab-ink shadow-md">
            <span className="font-medium">{hoveredPoint.dateLabel}</span>
            <span className="text-ab-muted">{hoveredPoint.visitors} visitors</span>
            <span className="text-ab-gray">{hoveredPoint.signups} sign-ups</span>
          </div>
        )}

        <div className="flex flex-1 items-end gap-1.5 pt-2 sm:gap-[11px]">
          {points.map((point) => {
            const visitorPct = Math.max(4, (point.visitors / maxVal) * 100);
            const signupPct = Math.max(3, (point.signups / maxVal) * 100);
            const dimmed = hoveredId !== null && hoveredId !== point.id;

            return (
              <div
                key={point.id}
                onMouseEnter={() => setHoveredId(point.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={cn(
                  "flex h-full min-w-0 flex-1 items-end gap-[3px] transition-opacity",
                  dimmed && "opacity-55",
                )}
              >
                <div
                  className="min-w-0 flex-1 rounded-t-[4px] bg-white transition-[height] duration-300"
                  style={{ height: `${visitorPct}%` }}
                  aria-label={`${point.dateLabel}: ${point.visitors} visitors`}
                />
                <div
                  className="min-w-0 flex-1 rounded-t-[4px] bg-ab-chip-selected transition-[height] duration-300"
                  style={{ height: `${signupPct}%` }}
                  aria-label={`${point.dateLabel}: ${point.signups} sign-ups`}
                />
              </div>
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-ab-gray sm:gap-[11px]">
          {points.map((point, index) => {
            const isFirst = index === 0;
            const isLast = index === points.length - 1;
            return (
              <div
                key={point.id}
                className={cn(
                  "min-w-0 flex-1 whitespace-nowrap tabular-nums",
                  isFirst && "text-left",
                  isLast && "text-right",
                  !isFirst && !isLast && "text-center",
                )}
              >
                {point.axisLabel ?? ""}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
