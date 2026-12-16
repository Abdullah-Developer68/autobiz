// Native checkbox styled as the green 18px AutoBiz checkbox (login "Keep me signed in", target accounts).
import { Check } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

type CheckboxProps = Omit<React.ComponentProps<"input">, "type"> & {
  // Optional brand colour for the checked fill (e.g. YouTube red in the post screen)
  color?: string;
};

export function Checkbox({ className, color, style, ...props }: CheckboxProps) {
  return (
    <span className="relative inline-flex size-[18px] shrink-0 items-center justify-center">
      <input
        type="checkbox"
        style={color ? ({ "--cb": color, ...style } as React.CSSProperties) : style}
        className={cn(
          "peer size-[18px] cursor-pointer appearance-none rounded-[5px] border border-ab-border-strong bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ab-accent/40 disabled:cursor-not-allowed disabled:opacity-50",
          color
            ? "checked:border-[var(--cb)] checked:bg-[var(--cb)]"
            : "checked:border-ab-accent checked:bg-ab-accent",
          className,
        )}
        {...props}
      />
      <Check
        aria-hidden="true"
        className="pointer-events-none absolute size-3 stroke-[3] text-[#111111] opacity-0 transition-opacity peer-checked:opacity-100"
      />
    </span>
  );
}
