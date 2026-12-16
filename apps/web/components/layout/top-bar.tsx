// Page top bar: 60px + 1px bottom border with left / center / right slots.
// When the sidebar is compact it also carries the mode rail (inline pill or floating button).
"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useSidebarOpen } from "@/stores/layout";
import { ModeRail } from "./mode-rail";

type TopBarProps = {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  // Which compact rail to show when the sidebar is collapsed ("none" for headers that never carry it)
  rail?: "inline" | "floating" | "none";
  className?: string;
};

export function TopBar({ left, center, right, rail = "inline", className }: TopBarProps) {
  const sidebarOpen = useSidebarOpen();
  const showRail = !sidebarOpen && rail !== "none";

  return (
    <header
      className={cn(
        "relative flex h-[61px] w-full shrink-0 items-center gap-2.5 border-b border-ab-line px-5",
        showRail && rail === "inline" && "pl-3",
        showRail && rail === "floating" && "pl-16",
        className,
      )}
    >
      {showRail && rail === "inline" && <ModeRail variant="inline" className="mr-0.5" />}
      {showRail && rail === "floating" && <ModeRail variant="floating" />}
      <div className="flex min-w-0 items-center gap-2.5">{left}</div>
      {center && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 [&>*]:pointer-events-auto">
          {center}
        </div>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-2.5">{right}</div>
    </header>
  );
}
