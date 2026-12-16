// Project analytics screen (ui_analytics, ui_presentation) driven by typed sample telemetry.
"use client";

import { useProject } from "@autobiz/api-client";
import { Download, Lock, Maximize2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Breadcrumb, TopBar } from "@/components/layout";
import { Button, IconButton } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { ANALYTICS_RANGES, ANALYTICS_TELEMETRY_DOMAIN } from "@/lib/sample/analytics";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useProjectRoute } from "@/lib/use-project-route";
import {
  useAnalyticsActions,
  useAnalyticsRange,
} from "@/stores/analytics";
import { useToastActions } from "@/stores/toast";
import { AnalyticsDashboardGrid } from "./analytics-dashboard-grid";
import { PresentationOverlay } from "./presentation-overlay";

export function AnalyticsView() {
  const projectId = useProjectRoute();
  const projectQuery = useProject(projectId);
  const { workspace } = useActiveWorkspace();
  const searchParams = useSearchParams();

  const range = useAnalyticsRange();
  const { rangeSelected, presentationEntered, presentationExited } = useAnalyticsActions();
  const { toastPushed } = useToastActions();

  const projectName = projectQuery.data?.project.name ?? "Crumb & Co.";

  // Sync ?present=1 on route entry so deep links and screenshots can open presentation mode directly.
  useEffect(() => {
    if (searchParams.get("present") === "1") {
      presentationEntered();
    } else {
      presentationExited();
    }
  }, [searchParams, presentationEntered, presentationExited]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-ab-bg">
      <TopBar
        className="px-3 sm:px-6"
        left={
          <Breadcrumb
            items={[
              {
                label: projectName,
                href: workspace && projectId ? `/w/${workspace.slug}/p/${projectId}` : undefined,
              },
              { label: "Analytics" },
            ]}
          />
        }
        center={
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-ab-status-green">
            <span
              className="size-[6px] shrink-0 rounded-full bg-ab-status-green"
              aria-hidden="true"
            />
            <span>Live</span>
          </div>
        }
        right={
          <>
            <SegmentedControl
              aria-label="Date range"
              size="sm"
              value={range}
              onValueChange={rangeSelected}
              options={ANALYTICS_RANGES}
              itemClassName="px-2 sm:px-3 text-[12px]"
            />
            <Button
              variant="outline"
              size="sm"
              className="h-[34px] border-ab-ring bg-ab-surface px-2.5 text-[12px] font-medium hover:bg-ab-raised sm:px-3.5"
              onClick={() =>
                toastPushed({
                  title: "Arrives with Module 8 (Analytics export)",
                  description: "CSV and report exports connect to live PostHog telemetry.",
                })
              }
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <IconButton
              label="Enter presentation mode"
              size="sm"
              tone="ring"
              className="size-[34px]"
              onClick={presentationEntered}
            >
              <Maximize2 className="size-3.5 text-ab-muted" aria-hidden="true" />
            </IconButton>
          </>
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8 pt-[18px] sm:px-6">
        <p className="mb-[14px] flex items-center gap-2 text-[12px] text-ab-gray">
          <Lock className="size-3.5 shrink-0 text-ab-gray" aria-hidden="true" />
          <span>
            Private telemetry for {ANALYTICS_TELEMETRY_DOMAIN} only. Personal data is removed before
            events are stored.
          </span>
        </p>

        <AnalyticsDashboardGrid />
      </div>

      <PresentationOverlay projectName={projectName} />
    </div>
  );
}
