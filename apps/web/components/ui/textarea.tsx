import * as React from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "flex min-h-[84px] w-full rounded-[14px] border border-ab-line bg-ab-surface px-3.5 py-2.5 text-sm text-ab-ink placeholder:text-ab-gray transition-colors focus-visible:outline-none focus-visible:border-ab-accent focus-visible:ring-2 focus-visible:ring-ab-accent/25 disabled:cursor-not-allowed disabled:opacity-50 resize-none",
        className,
      )}
      {...props}
    />
  );
}
