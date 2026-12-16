// "Fixing a build error · Attempt 1 / 3" card (ui_sandbox). Clicking it shows the sandbox states.
"use client";

import { CircleCheck, Loader, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBuilderActions } from "@/stores/builder";
import { useLayoutActions } from "@/stores/layout";
import type { SampleMessageExtras } from "@/types/chat";

export function FixCard({ fix }: { fix: NonNullable<SampleMessageExtras["fix"]> }) {
  const { sandboxStatesShown } = useBuilderActions();
  const { builderPanelModeChanged } = useLayoutActions();
  const pct = (fix.attempt / fix.maxAttempts) * 100;

  return (
    <button
      type="button"
      title="Show the sandbox states in the preview"
      onClick={() => {
        builderPanelModeChanged("split");
        sandboxStatesShown();
      }}
      className="flex w-full flex-col gap-3 rounded-[18px] border border-ab-line bg-ab-surface px-3.5 pb-3.5 pt-3 text-left transition-colors hover:border-ab-border-strong"
    >
      <span className="flex w-full items-center gap-2.5">
        <Wrench className="size-3.5 shrink-0 text-ab-warning" aria-hidden="true" />
        <span className="flex-1 text-[13px] font-semibold text-ab-ink">{fix.title}</span>
        <span className="text-[12px] font-medium text-ab-warning">
          Attempt {fix.attempt} / {fix.maxAttempts}
        </span>
      </span>
      <span className="relative h-1.5 w-full overflow-hidden rounded-[3px] bg-ab-warning-soft">
        <span
          className="absolute inset-y-0 left-0 rounded-[3px] bg-ab-warning"
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className="flex flex-col gap-2.5">
        {fix.lines.map((line) => (
          <span key={line.label} className="flex items-center gap-2.5">
            {line.state === "done" ? (
              <CircleCheck className="size-[13px] shrink-0 text-ab-gray" aria-hidden="true" />
            ) : (
              <Loader
                className="size-[13px] shrink-0 animate-spin text-ab-warning [animation-duration:2s]"
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                "text-[13px]",
                line.state === "done" ? "text-ab-gray" : "text-ab-ink",
              )}
            >
              {line.label}
            </span>
          </span>
        ))}
      </span>
    </button>
  );
}
