// Right side panel (ui_deploy): floats 12px from the edges, #1C1C1C fill, radius 20, dimmed page behind.
"use client";

import { X } from "lucide-react";
import { Dialog as RadixDialog } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

export const Sheet = RadixDialog.Root;
export const SheetTrigger = RadixDialog.Trigger;
export const SheetClose = RadixDialog.Close;
export const SheetTitle = RadixDialog.Title;
export const SheetDescription = RadixDialog.Description;

export function SheetContent({
  className,
  children,
  showClose = true,
  ...props
}: React.ComponentProps<typeof RadixDialog.Content> & { showClose?: boolean }) {
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-50 bg-ab-scrim data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
      <RadixDialog.Content
        className={cn(
          "fixed bottom-3 right-3 top-3 z-50 flex w-[calc(100vw-1.5rem)] max-w-[500px] flex-col overflow-hidden rounded-[20px] border border-ab-ring bg-ab-bg text-ab-ink shadow-[0_24px_60px_#00000099] outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-right-8 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right-8",
          className,
        )}
        {...props}
      >
        {children}
        {showClose && (
          <RadixDialog.Close
            aria-label="Close"
            className="absolute right-4 top-4 inline-flex size-9 items-center justify-center rounded-full border border-ab-line text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60"
          >
            <X className="size-4" aria-hidden="true" />
          </RadixDialog.Close>
        )}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
