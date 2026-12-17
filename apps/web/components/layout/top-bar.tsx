// Page top bar: 60px + 1px bottom border with left / center / right slots, mobile menu trigger
// below lg, and collapsed-sidebar floating mode controls on desktop when the sidebar is closed.
"use client";

import { Menu } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useLayoutActions, useSidebarOpen } from "@/stores/layout";
import { FloatingModeControls } from "./floating-mode-controls";

type TopBarProps = {
  left?: ReactNode;
  center?: ReactNode;
  right?: ReactNode;
  hideMenuButton?: boolean;
  hideCollapsedControls?: boolean;
  collapsedControlsVariant?: "horizontal" | "compact";
  className?: string;
};

export function TopBar({
  left,
  center,
  right,
  hideMenuButton = false,
  hideCollapsedControls = false,
  collapsedControlsVariant = "horizontal",
  className,
}: TopBarProps) {
  const sidebarOpen = useSidebarOpen();
  const { sidebarOverlayOpened } = useLayoutActions();

  return (
    <header
      className={cn(
        "relative flex min-h-[61px] w-full shrink-0 items-center gap-2 border-b border-ab-line px-3 sm:gap-2.5 sm:px-5",
        className,
      )}
    >
      {!hideMenuButton && (
        <button
          type="button"
          onClick={sidebarOverlayOpened}
          aria-label="Open navigation"
          className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ab-line text-ab-muted transition-colors outline-none hover:bg-ab-soft hover:text-ab-ink focus-visible:ring-2 focus-visible:ring-ab-blue/60 lg:hidden"
        >
          <Menu className="size-4" aria-hidden="true" />
        </button>
      )}
      {!sidebarOpen && !hideCollapsedControls && (
        <FloatingModeControls variant={collapsedControlsVariant} />
      )}
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">{left}</div>
      {center && (
        <div className="pointer-events-none hidden md:flex md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 [&>*]:pointer-events-auto">
          {center}
        </div>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5">{right}</div>
    </header>
  );
}
