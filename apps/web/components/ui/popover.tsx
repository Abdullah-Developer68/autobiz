// Floating panel (ui_picker): #1E1E1E fill, #3E3E3E ring, radius 16, deep shadow.
"use client";

import { Popover as RadixPopover } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

export const Popover = RadixPopover.Root;
export const PopoverTrigger = RadixPopover.Trigger;
export const PopoverAnchor = RadixPopover.Anchor;
export const PopoverClose = RadixPopover.Close;

export function PopoverContent({
  className,
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof RadixPopover.Content>) {
  return (
    <RadixPopover.Portal>
      <RadixPopover.Content
        sideOffset={sideOffset}
        className={cn(
          "z-50 overflow-hidden rounded-[16px] border border-ab-popover-line bg-ab-popover text-ab-ink shadow-[0_16px_42px_#00000099] outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
          className,
        )}
        {...props}
      />
    </RadixPopover.Portal>
  );
}
