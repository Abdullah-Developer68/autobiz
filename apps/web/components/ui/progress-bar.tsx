// Thin progress bar: green (builds), blue (running), orange (self-healing), white (funnels).
import * as React from "react";
import { cn } from "@/lib/utils";

type ProgressTone = "green" | "blue" | "orange" | "white" | "pink";

const FILL: Record<ProgressTone, string> = {
  green: "bg-ab-accent",
  blue: "bg-ab-status-blue",
  orange: "bg-ab-status-orange",
  white: "bg-white",
  pink: "bg-ab-status-pink",
};

type ProgressBarProps = {
  // 0-100
  value: number;
  tone?: ProgressTone;
  // "soft" = #262626 track, "accent" = #1E2D22 track (build card), "none" = no track
  track?: "soft" | "accent" | "none";
  height?: number;
  className?: string;
  "aria-label"?: string;
};

const TRACK = { soft: "bg-ab-soft", accent: "bg-ab-accent-soft", none: "bg-transparent" };

export function ProgressBar({
  value,
  tone = "green",
  track = "soft",
  height = 6,
  className,
  ...props
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={props["aria-label"]}
      className={cn("relative w-full overflow-hidden rounded-full", TRACK[track], className)}
      style={{ height }}
    >
      <div
        className={cn(
          "absolute inset-y-0 left-0 rounded-full transition-[width] duration-300",
          FILL[tone],
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
