import { Check } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

type CheckboxProps = Omit<React.ComponentProps<"input">, "type">;

// Accessible native checkbox styled to match AutoBiz sage-accent checkboxes.
export function Checkbox({ className, ...props }: CheckboxProps) {
  return (
    <span className="relative inline-flex size-[18px] shrink-0 items-center justify-center">
      <input
        type="checkbox"
        className={cn(
          "peer size-[18px] cursor-pointer appearance-none rounded-[5px] border border-ab-border-strong bg-ab-surface transition-colors checked:border-ab-accent checked:bg-ab-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ab-accent/40 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
      <Check
        aria-hidden="true"
        className="pointer-events-none absolute size-3 stroke-[3] text-ab-on-ink opacity-0 transition-opacity peer-checked:opacity-100"
      />
    </span>
  );
}
