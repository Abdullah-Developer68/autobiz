// Numbered stepper with connecting lines (ui_setup, ui_recovery, ui_storyboard).
import { Check } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

type StepperProps = {
  steps: ReadonlyArray<string>;
  // Index of the current step (0-based); earlier steps render as done
  current: number;
  size?: "sm" | "md";
  className?: string;
  // Stretch lines to fill the row (dialogs) or keep fixed 40px lines (storyboard header)
  fill?: boolean;
};

export function Stepper({ steps, current, size = "sm", className, fill = true }: StepperProps) {
  const dot = size === "sm" ? "size-[22px] text-[11px]" : "size-[26px] text-[12px]";
  return (
    <ol className={cn("flex w-full items-center gap-2", !fill && "w-auto", className)}>
      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <React.Fragment key={label}>
            {index > 0 && (
              <li
                aria-hidden="true"
                className={cn(
                  "h-px",
                  fill ? "min-w-6 flex-1" : "w-10",
                  index <= current ? "bg-ab-accent" : "bg-ab-line",
                )}
              />
            )}
            <li
              aria-current={active ? "step" : undefined}
              className="flex shrink-0 items-center gap-2"
            >
              <span
                className={cn(
                  "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
                  dot,
                  done && "bg-ab-accent text-[#111111]",
                  active && "bg-white text-[#111111]",
                  !done && !active && "border border-ab-ring bg-ab-surface text-ab-muted",
                )}
              >
                {done ? <Check className="size-3 stroke-[3]" aria-hidden="true" /> : index + 1}
              </span>
              <span
                className={cn(
                  "whitespace-nowrap text-[12px] font-medium",
                  done || active ? "text-ab-ink" : "text-ab-gray",
                )}
              >
                {label}
              </span>
            </li>
          </React.Fragment>
        );
      })}
    </ol>
  );
}
