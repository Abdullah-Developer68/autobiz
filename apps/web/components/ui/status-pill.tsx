import * as React from "react";
import { cn } from "@/lib/utils";

type StatusTone = "success" | "info" | "warning" | "muted" | "danger";

const TONE_CLASSES: Record<StatusTone, { pill: string; dot: string }> = {
  success: {
    pill: "border-ab-accent-border bg-ab-accent-soft text-ab-accent",
    dot: "bg-ab-accent",
  },
  info: {
    pill: "border-ab-info/30 bg-ab-info-soft text-ab-info",
    dot: "bg-ab-info",
  },
  warning: {
    pill: "border-ab-warning/30 bg-ab-warning-soft text-ab-warning",
    dot: "bg-ab-warning",
  },
  muted: {
    pill: "border-ab-line bg-ab-soft text-ab-muted",
    dot: "bg-ab-gray",
  },
  danger: {
    pill: "border-destructive/30 bg-destructive/15 text-destructive",
    dot: "bg-destructive",
  },
};

type StatusPillProps = {
  label: string;
  tone?: StatusTone;
  className?: string;
};

export function StatusPill({ label, tone = "muted", className }: StatusPillProps) {
  const styles = TONE_CLASSES[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        styles.pill,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", styles.dot)} aria-hidden="true" />
      {label}
    </span>
  );
}
