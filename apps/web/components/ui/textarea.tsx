// Multi-line field matching the 42px inputs (same fill, ring and radius).
import * as React from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "flex min-h-[84px] w-full resize-none rounded-[12px] border border-ab-input-line bg-ab-surface px-3.5 py-2.5 text-[14px] leading-[22px] text-ab-ink placeholder:text-ab-gray transition-colors outline-none focus-visible:border-ab-chip-selected disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
