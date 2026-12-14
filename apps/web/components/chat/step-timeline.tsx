// Live 6-step SSE progress timeline matching builder-chat-only.png.
"use client";

import { Check, CircleDashed, Hammer, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRunStatus, useRunSteps } from "@/stores/chat";

export function StepTimeline() {
  const steps = useRunSteps();
  const runStatus = useRunStatus();

  if (steps.length === 0) return null;

  const completedCount = steps.filter((s) => s.status === "completed").length;
  const pct = Math.round((completedCount / steps.length) * 100);

  return (
    <div
      aria-label="Agent progress"
      className="rounded-[18px] border border-ab-line bg-ab-surface p-4"
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-medium text-ab-ink">
          <Hammer className="size-3.5 text-ab-accent" aria-hidden="true" />
          <span>
            {runStatus === "running" ? "Building your blueprint" : "Blueprint generation complete"}
          </span>
        </div>
        <span className="font-mono text-ab-muted">
          {completedCount} / {steps.length}
        </span>
      </div>

      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-ab-soft">
        <div
          className="h-full rounded-full bg-ab-accent transition-all duration-300"
          style={{ width: `${Math.max(pct, runStatus === "running" ? 8 : pct)}%` }}
        />
      </div>

      <ul className="mt-3 space-y-1">
        {steps.map((step) => {
          const isStarted = step.status === "started";
          const isRetrying = step.status === "retrying";
          const isCompleted = step.status === "completed";

          return (
            <li
              key={step.step}
              className={cn(
                "flex items-center justify-between gap-3 rounded-[10px] px-2.5 py-2 text-xs transition-colors",
                isStarted && "bg-ab-accent-soft text-ab-ink",
                isRetrying && "bg-ab-warning-soft text-ab-ink",
                !isStarted && !isRetrying && "text-ab-muted",
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {isCompleted ? (
                  <Check className="size-3.5 shrink-0 text-ab-accent" aria-hidden="true" />
                ) : isStarted ? (
                  <Loader2
                    className="size-3.5 shrink-0 animate-spin text-ab-accent"
                    aria-hidden="true"
                  />
                ) : isRetrying ? (
                  <RefreshCw
                    className="size-3.5 shrink-0 animate-spin text-ab-warning"
                    aria-hidden="true"
                  />
                ) : (
                  <CircleDashed className="size-3.5 shrink-0 text-ab-gray" aria-hidden="true" />
                )}
                <span className={cn("truncate", (isStarted || isCompleted) && "text-ab-body")}>
                  {step.label}
                </span>
              </div>

              <span className="shrink-0 font-mono text-[11px]">
                {isCompleted ? (
                  <span className="text-ab-accent">
                    {step.durationMs ? `${(step.durationMs / 1000).toFixed(1)}s` : "Done"}
                  </span>
                ) : isStarted ? (
                  <span className="text-ab-accent">Running</span>
                ) : isRetrying ? (
                  <span className="text-ab-warning">Repairing</span>
                ) : (
                  <span className="text-ab-gray">Queued</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
