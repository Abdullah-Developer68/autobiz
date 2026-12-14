import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-[11px] border border-ab-line bg-ab-surface px-3.5 py-2 text-sm text-ab-ink placeholder:text-ab-gray transition-colors focus-visible:outline-none focus-visible:border-ab-accent focus-visible:ring-2 focus-visible:ring-ab-accent/25 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
