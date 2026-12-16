// Shared analytics grid (KPIs, Visitors per day, Holiday Box funnel, Top pages, Runtime errors).
"use client";

import { Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatusPill } from "@/components/ui/status-pill";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import {
  useAnalyticsActions,
  useAnalyticsDataset,
  useIgnoredErrorIds,
} from "@/stores/analytics";
import { VisitorsChartCard } from "./visitors-chart-card";

type AnalyticsDashboardGridProps = {
  // Presentation mode uses slightly taller KPI cards as in ui_presentation.
  presentation?: boolean;
};

export function AnalyticsDashboardGrid({ presentation = false }: AnalyticsDashboardGridProps) {
  const dataset = useAnalyticsDataset();
  const ignoredIds = useIgnoredErrorIds();
  const { errorIgnored, errorRestored } = useAnalyticsActions();
  const moduleToast = useModuleToast();

  const runtimeError = dataset.runtimeError;
  const isErrorIgnored = ignoredIds.includes(runtimeError.id);

  return (
    <div className="flex flex-col gap-[14px]">
      <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {dataset.kpis.map((kpi) => (
          <div
            key={kpi.id}
            className={cn(
              "flex flex-col justify-between rounded-[14px] border border-ab-line bg-ab-surface px-4 sm:px-[18px]",
              presentation ? "h-[106px] py-[18px]" : "h-[96px] py-[15px]",
            )}
          >
            <p className="text-[12px] leading-none text-ab-muted">{kpi.label}</p>
            <p className="text-[26px] font-bold leading-none tracking-[-0.025em] text-ab-ink tabular-nums sm:text-[30px]">
              {kpi.value}
            </p>
            <p
              className={cn(
                "text-[11px] font-medium leading-none",
                kpi.tone === "orange" ? "text-ab-status-orange" : "text-ab-status-green",
              )}
            >
              {kpi.delta}
            </p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_330px] 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <VisitorsChartCard />

        <section
          aria-label={dataset.funnelTitle}
          className="rounded-[14px] border border-ab-line bg-ab-surface px-[18px] pb-[18px] pt-[16px]"
        >
          <h2 className="text-[13px] font-semibold text-ab-ink">{dataset.funnelTitle}</h2>
          <div className="mt-4 flex flex-col gap-[14px]">
            {dataset.funnel.map((step) => (
              <div key={step.id} className="flex flex-col gap-[7px]">
                <div className="flex items-baseline justify-between gap-2 text-[12px]">
                  <span className="truncate text-ab-body">{step.label}</span>
                  <span className="shrink-0 text-ab-muted tabular-nums">
                    {step.count} · {step.percentLabel}
                  </span>
                </div>
                <ProgressBar
                  value={step.percent}
                  tone="white"
                  track="soft"
                  height={6}
                  aria-label={`${step.label}: ${step.percentLabel}`}
                />
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_330px] 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <section
          aria-label="Top pages"
          className="overflow-x-auto rounded-[14px] border border-ab-line bg-ab-surface px-[18px] pb-1 pt-[14px]"
        >
          <table className="w-full min-w-[360px] border-collapse text-left">
            <thead>
              <tr className="text-[11px] font-medium text-ab-gray">
                <th className="pb-2.5 font-medium">Top pages</th>
                <th className="w-[100px] pb-2.5 font-medium">Views</th>
                <th className="w-[100px] pb-2.5 font-medium">Avg. time</th>
                <th className="w-[68px] pb-2.5 font-medium">Bounce</th>
              </tr>
            </thead>
            <tbody>
              {dataset.topPages.map((row) => (
                <tr key={row.path} className="border-t border-ab-line/65 text-[12px]">
                  <td className="py-[10.5px] font-mono text-ab-ink">{row.path}</td>
                  <td className="py-[10.5px] text-ab-body tabular-nums">{row.views}</td>
                  <td className="py-[10.5px] text-ab-body tabular-nums">{row.avgTime}</td>
                  <td className="py-[10.5px] text-ab-body tabular-nums">{row.bounce}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section
          aria-label="Runtime errors"
          className="rounded-[14px] border border-ab-line bg-ab-surface px-[18px] pb-[16px] pt-[15px]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-ab-ink">Runtime errors</h2>
            {isErrorIgnored ? (
              <StatusPill tone="green" label="All clear" />
            ) : (
              <StatusPill tone="pink" label="Needs attention" />
            )}
          </div>

          {isErrorIgnored ? (
            <div className="mt-3.5 flex items-center justify-between rounded-[10px] bg-ab-soft px-3 py-3.5 text-[12px] text-ab-muted">
              <span>Error ignored for this session.</span>
              <button
                type="button"
                onClick={() => errorRestored(runtimeError.id)}
                className="font-medium text-ab-ink underline-offset-4 hover:underline"
              >
                Undo
              </button>
            </div>
          ) : (
            <div className="mt-3.5 rounded-[10px] bg-ab-soft p-3">
              <p className="font-mono text-[12px] font-medium text-ab-ink">
                {runtimeError.message}
              </p>
              <p className="mt-1 text-[11px] text-ab-gray">{runtimeError.meta}</p>
              <div className="mt-3 flex items-center gap-2">
                <Button
                  variant="white"
                  size="sm"
                  className="h-[30px] px-3.5 text-[12px]"
                  onClick={() =>
                    moduleToast(
                      "healing",
                      "Byte will inspect this runtime stack trace and open a fix automatically.",
                    )
                  }
                >
                  <Wrench className="size-3.5" aria-hidden="true" />
                  Fix with Byte
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-[30px] px-3.5 text-[12px]"
                  onClick={() => errorIgnored(runtimeError.id)}
                >
                  Ignore
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
