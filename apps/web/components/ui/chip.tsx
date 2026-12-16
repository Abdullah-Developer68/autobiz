// Chips: suggestion chips (icon + label), selectable chips (check when selected) and tag chips.
import { Check } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

type ChipProps = React.ComponentProps<"button"> & {
  icon?: React.ReactNode;
  // Selectable chips show a raised fill, stronger ring and an optional check
  selected?: boolean;
  showCheck?: boolean;
  size?: "sm" | "md";
};

const SIZES = {
  // 26px: suggestion chips under a reply ("Add pickup times")
  sm: "h-[26px] px-2.5 text-[12px] gap-1.5 [&_svg]:size-[13px]",
  // 28px: setup dialog chips ("Web app", "Online store")
  md: "h-7 px-2.5 text-[12px] gap-1.5 font-medium [&_svg]:size-[13px]",
};

export function Chip({
  icon,
  selected,
  showCheck = false,
  size = "sm",
  className,
  children,
  type,
  ...props
}: ChipProps) {
  return (
    <button
      type={type ?? "button"}
      aria-pressed={selected}
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
        SIZES[size],
        selected
          ? "border-ab-chip-selected bg-ab-soft text-ab-ink"
          : "border-ab-line bg-ab-surface text-ab-ink hover:bg-ab-raised",
        className,
      )}
      {...props}
    >
      {icon}
      {children}
      {selected && showCheck && <Check className="text-ab-accent" aria-hidden="true" />}
    </button>
  );
}

// Non-interactive tag chip (attachment chip "menu-prices.csv", hashtag chips, "Pulled from your app" chips)
export function TagChip({
  icon,
  className,
  children,
  ...props
}: React.ComponentProps<"span"> & { icon?: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ab-line bg-ab-surface px-2 py-1 text-[12px] font-medium text-ab-muted [&_svg]:size-[13px] [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </span>
  );
}
