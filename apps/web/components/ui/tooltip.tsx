// Tooltip (ui_share "Publish", ui_navtop): #2C2C2C card, #3E3E3E ring, bold title + muted description.
"use client";

import { Tooltip as RadixTooltip } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

export const TooltipProvider = RadixTooltip.Provider;

type TooltipProps = {
  content: React.ReactNode;
  description?: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  className?: string;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
};

export function Tooltip({
  content,
  description,
  side = "bottom",
  align = "center",
  sideOffset = 8,
  className,
  children,
  open,
  onOpenChange,
  delayDuration = 250,
}: TooltipProps) {
  return (
    <RadixTooltip.Root open={open} onOpenChange={onOpenChange} delayDuration={delayDuration}>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          side={side}
          align={align}
          sideOffset={sideOffset}
          className={cn(
            "z-[60] max-w-[280px] rounded-[10px] border border-ab-popover-line bg-ab-raised px-2.5 py-2 text-ab-ink shadow-[0_12px_32px_#00000080] data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0",
            className,
          )}
        >
          <p className="text-[12px] font-semibold leading-4">{content}</p>
          {description && (
            <p className="mt-0.5 text-[11px] leading-4 text-ab-muted">{description}</p>
          )}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
