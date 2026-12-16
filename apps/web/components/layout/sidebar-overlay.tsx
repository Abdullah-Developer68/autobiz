// Sidebar sliding over the page with a dimmed backdrop (ui_sidebar). Click outside or Esc closes it.
"use client";

import { useEffect } from "react";
import { useLayoutActions, useSidebarOverlayOpen } from "@/stores/layout";
import { AppSidebar } from "./app-sidebar";

export function SidebarOverlay() {
  const open = useSidebarOverlayOpen();
  const { sidebarOverlayClosed } = useLayoutActions();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") sidebarOverlayClosed();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, sidebarOverlayClosed]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40">
      <div
        aria-hidden="true"
        onClick={sidebarOverlayClosed}
        className="absolute inset-0 bg-ab-scrim animate-in fade-in-0"
      />
      <div className="absolute inset-y-0 left-0 animate-in slide-in-from-left-6 duration-200">
        <AppSidebar variant="overlay" />
      </div>
    </div>
  );
}
