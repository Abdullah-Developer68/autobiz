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
                ? "flex w-full items-center gap-[12px] py-[10px]"
                : "flex w-full items-center gap-[12px] border-t border-ab-line py-[10px]"
            }
          >
            <span className="w-[150px] shrink-0 text-[12px] text-ab-muted">{row.when}</span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ab-ink">
              {row.title}
            </span>
            <span className="hidden w-[130px] shrink-0 truncate text-[12px] text-ab-gray sm:block">
              {row.project}
            </span>
            <span className="flex w-[56px] shrink-0 items-center">
              <BrandIconRow brands={row.brands} size={16} />
            </span>
            <StatusPill label={row.status} tone={row.tone} />
          </div>
        ))}
      </div>
    </section>
  );
}
