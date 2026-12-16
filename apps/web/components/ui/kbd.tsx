// Keyboard hint: outlined 6px-radius box with 11px label ("Esc", "Tab", "⌘K").
import * as React from "react";
import { cn } from "@/lib/utils";

export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "inline-flex h-[19px] shrink-0 items-center rounded-[6px] border border-ab-line px-1.5 font-sans text-[11px] font-medium text-ab-gray",
        className,
      )}
      {...props}
    />
  );
}
