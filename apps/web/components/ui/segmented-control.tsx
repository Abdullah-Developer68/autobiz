// Pill segmented control: dark track (#141414) with a raised, ringed selected segment.
"use client";

import { ToggleGroup } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

export type SegmentOption<T extends string> = {
  value: T;
  label?: React.ReactNode;
  icon?: React.ReactNode;
  ariaLabel?: string;
};

type SegmentedControlProps<T extends string> = {
  value: T;
  onValueChange: (value: T) => void;
  options: ReadonlyArray<SegmentOption<T>>;
  size?: "sm" | "md";
  // Stretch segments to fill the width (sidebar mode switcher)
  fill?: boolean;
  className?: string;
  itemClassName?: string;
  "aria-label"?: string;
};

const TRACK = { sm: "h-[34px] p-[3px]", md: "h-[38px] p-[3px]" };
const ITEM = { sm: "px-3 text-[12px]", md: "px-3.5 text-[13px]" };

export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  size = "sm",
  fill = false,
  className,
  itemClassName,
  ...props
}: SegmentedControlProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(next) => {
        if (next) onValueChange(next as T);
      }}
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-full border border-ab-line bg-ab-stage",
        TRACK[size],
        fill && "flex w-full",
        className,
      )}
      aria-label={props["aria-label"]}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          aria-label={option.ariaLabel}
          className={cn(
            "inline-flex h-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-transparent font-medium text-ab-muted transition-colors outline-none hover:text-ab-ink focus-visible:ring-2 focus-visible:ring-ab-blue/60 data-[state=on]:border-ab-border-strong data-[state=on]:bg-ab-soft data-[state=on]:text-ab-ink [&_svg]:size-[15px] [&_svg]:shrink-0",
            ITEM[size],
            fill && "flex-1",
            itemClassName,
          )}
        >
          {option.icon}
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
