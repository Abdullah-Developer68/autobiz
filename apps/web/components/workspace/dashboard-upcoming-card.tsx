// "Coming up this week" scheduled marketing items card (sample data, ui_dashboard.png).
"use client";

import Link from "next/link";
import { BrandIconRow } from "@/components/ui/brand-icons";
import { StatusPill } from "@/components/ui/status-pill";
import { DASHBOARD_SAMPLE } from "@/lib/sample/dashboard";
import { useActiveWorkspace } from "@/lib/use-active-workspace";

export function DashboardUpcomingCard() {
  const { workspace } = useActiveWorkspace();
  const calendarHref = workspace ? `/w/${workspace.slug}/marketing/calendar` : "#";

  return (
    <section
      aria-labelledby="coming-up-heading"
      className="flex w-full flex-col gap-[4px] rounded-[16px] border border-ab-line bg-ab-surface px-[16px] py-[14px]"
    >
      <div className="flex w-full items-center justify-between gap-[10px] pb-[6px]">
        <h2 id="coming-up-heading" className="text-[13px] font-semibold text-ab-ink">
          Coming up this week
        </h2>
        <Link
          href={calendarHref}
          className="text-[12px] font-medium text-ab-muted transition-colors hover:text-ab-ink"
        >
          Open calendar
        </Link>
      </div>

      <div className="flex w-full flex-col">
        {DASHBOARD_SAMPLE.upcoming.map((row, index) => (
          <div
            key={row.id}
            className={
              index === 0
                ? "flex w-full flex-wrap items-center gap-x-[12px] gap-y-1.5 py-[10px] sm:flex-nowrap"
                : "flex w-full flex-wrap items-center gap-x-[12px] gap-y-1.5 border-t border-ab-line py-[10px] sm:flex-nowrap"
            }
          >
            <span className="shrink-0 text-[12px] text-ab-muted sm:w-[150px]">{row.when}</span>
            <span className="min-w-0 flex-1 basis-full truncate text-[13px] font-medium text-ab-ink sm:basis-auto">
              {row.title}
            </span>
            <span className="hidden w-[120px] shrink-0 truncate text-[12px] text-ab-gray md:block">
              {row.project}
            </span>
            <span className="flex w-[52px] shrink-0 items-center">
              <BrandIconRow brands={row.brands} size={16} />
            </span>
            <StatusPill label={row.status} tone={row.tone} />
          </div>
        ))}
      </div>
    </section>
  );
}
