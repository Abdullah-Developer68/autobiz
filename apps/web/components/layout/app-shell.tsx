// Authenticated app shell: docked sidebar (expanded) or nothing (compact, pages show the mode rail
// in their TopBar), the overlay sidebar, and global dialogs.
"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { NewProjectDialog } from "@/components/project/new-project-dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { rehydrateLayoutStore, useSidebarOpen } from "@/stores/layout";
import { AppSidebar } from "./app-sidebar";
import { NewWorkspaceDialog } from "./new-workspace-dialog";
import { SidebarOverlay } from "./sidebar-overlay";

export function AppShell({ children }: { children: ReactNode }) {
  const sidebarOpen = useSidebarOpen();

  // Restore the persisted sidebar preference after hydration, before child effects and paint
  useLayoutEffect(() => {
    void rehydrateLayoutStore();
  }, []);

  return (
    <TooltipProvider delayDuration={250}>
      <div className="flex h-screen w-full overflow-hidden bg-ab-bg text-ab-ink">
        {sidebarOpen && <AppSidebar />}
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
        <SidebarOverlay />
        <NewProjectDialog />
        <NewWorkspaceDialog />
      </div>
    </TooltipProvider>
  );
}
