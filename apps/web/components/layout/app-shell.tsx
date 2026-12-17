// Authenticated app shell: docked expanded sidebar on desktop (lg+), slide-over drawer on smaller
// viewports, and global dialogs.
"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { NewProjectDialog } from "@/components/project/new-project-dialog";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SIDEBAR_WIDTH } from "@/lib/pane-size";
import {
  rehydrateLayoutStore,
  useLayoutActions,
  useSidebarOpen,
  useSidebarWidth,
} from "@/stores/layout";
import { AppSidebar } from "./app-sidebar";
import { NewWorkspaceDialog } from "./new-workspace-dialog";
import { SidebarOverlay } from "./sidebar-overlay";

export function AppShell({ children }: { children: ReactNode }) {
  const sidebarOpen = useSidebarOpen();
  const sidebarWidth = useSidebarWidth();
  const { sidebarResized } = useLayoutActions();

  // Restore persisted layout preferences after hydration, before child effects and paint
  useLayoutEffect(() => {
    void rehydrateLayoutStore();
  }, []);

  return (
    <TooltipProvider delayDuration={250}>
      <div className="flex h-dvh w-full overflow-hidden bg-ab-bg text-ab-ink">
        {sidebarOpen && (
          <>
            <AppSidebar className="hidden lg:flex" />
            <ResizeHandle
              value={sidebarWidth}
              min={SIDEBAR_WIDTH.min}
              max={SIDEBAR_WIDTH.max}
              defaultValue={SIDEBAR_WIDTH.defaultValue}
              onChange={sidebarResized}
              label="Resize sidebar"
            />
          </>
        )}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
        <SidebarOverlay />
        <NewProjectDialog />
        <NewWorkspaceDialog />
      </div>
    </TooltipProvider>
  );
}
