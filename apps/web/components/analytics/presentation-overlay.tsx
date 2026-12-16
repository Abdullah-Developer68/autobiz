// Full-screen presentation mode matching ui_presentation.png; Escape exits.
"use client";

import { Minimize2 } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import {
  useAnalyticsActions,
  useAnalyticsDataset,
  usePresentationMode,
} from "@/stores/analytics";
import { AnalyticsDashboardGrid } from "./analytics-dashboard-grid";

type PresentationOverlayProps = {
  projectName: string;
};

export function PresentationOverlay({ projectName }: PresentationOverlayProps) {
  const presentationMode = usePresentationMode();
  const dataset = useAnalyticsDataset();
  const { presentationExited } = useAnalyticsActions();

  useEffect(() => {
    if (!presentationMode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        presentationExited();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [presentationMode, presentationExited]);

  if (!presentationMode) return null;

  const headline = dataset.reportHeadline.replace("Crumb & Co.", projectName);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Analytics presentation mode"
      className="fixed inset-0 z-50 overflow-y-auto bg-ab-stage px-4 py-5 sm:px-6 sm:py-[28px]"
    >
      <div className="mx-auto flex w-full flex-col gap-[22px]">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-ab-gray">
              {dataset.reportEyebrow}
            </p>
            <h1 className="mt-1.5 text-[20px] font-bold leading-[1.15] tracking-[-0.025em] text-ab-ink sm:truncate sm:text-[28px]">
              {headline}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={presentationExited}
              className="h-[34px] border-ab-ring bg-ab-surface px-3.5 text-[12px] font-medium hover:bg-ab-raised"
            >
              <Minimize2 className="size-3.5 text-ab-muted" aria-hidden="true" />
              Exit presentation
            </Button>
            <Kbd>Esc</Kbd>
          </div>
        </header>

        <AnalyticsDashboardGrid presentation />
      </div>
    </div>
  );
}
