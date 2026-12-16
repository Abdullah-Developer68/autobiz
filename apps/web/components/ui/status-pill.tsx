// Status pill: dot + label in one of five tones (fill tone/10, outline tone/33, tone text).
import * as React from "react";
import { cn } from "@/lib/utils";

// green: Live / Connected / Passed, blue: Building / Scheduled / Running,
// orange: Self-healing / Pending / Ready for review, pink: Needs attention, gray: Suspended / Waiting.
// The older names (success, info, warning, danger, muted) stay as aliases.
export type StatusTone =
  | "green"
  | "blue"
  | "orange"
  | "pink"
  | "gray"
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "muted";

const TONES = {
  green: {
    pill: "bg-ab-status-green/10 border-ab-status-green/33 text-ab-status-green",
    dot: "bg-ab-status-green",
  },
  blue: {
    pill: "bg-ab-status-blue/10 border-ab-status-blue/33 text-ab-status-blue",
    dot: "bg-ab-status-blue",
  },
  orange: {
    pill: "bg-ab-status-orange/10 border-ab-status-orange/33 text-ab-status-orange",
    dot: "bg-ab-status-orange",
  },
  pink: {
    pill: "bg-ab-status-pink/10 border-ab-status-pink/33 text-ab-status-pink",
    dot: "bg-ab-status-pink",
  },
  gray: {
    pill: "bg-white/6 border-ab-status-gray/33 text-ab-status-gray",
    dot: "bg-ab-status-gray",
  },
} as const;

const ALIASES: Record<StatusTone, keyof typeof TONES> = {
  green: "green",
  blue: "blue",
  orange: "orange",
  pink: "pink",
  gray: "gray",
  success: "green",
  info: "blue",
  warning: "orange",
  danger: "pink",
  muted: "gray",
};

type StatusPillProps = {
  label: React.ReactNode;
  tone?: StatusTone;
  dot?: boolean;
  icon?: React.ReactNode;
  className?: string;
} & Omit<React.ComponentProps<"span">, "children">;

export function StatusPill({
  label,
  tone = "gray",
  dot = true,
  icon,
  className,
  ...props
}: StatusPillProps) {
  const styles = TONES[ALIASES[tone]];
  return (
    <span
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-[11px] font-medium [&_svg]:size-3",
        styles.pill,
        className,
      )}
      {...props}
    >
      {icon ??
        (dot && (
          <span className={cn("size-1.5 shrink-0 rounded-full", styles.dot)} aria-hidden="true" />
        ))}
      {label}
    </span>
  );
}
