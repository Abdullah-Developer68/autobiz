// Authenticated application shell combining sidebar, global dialogs, and page outlet.
"use client";

import type { ReactNode } from "react";
import { NewProjectDialog } from "@/components/project/new-project-dialog";
import { AppSidebar } from "./app-sidebar";
import { NewWorkspaceDialog } from "./new-workspace-dialog";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-ab-bg text-ab-ink">
      <AppSidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
      <NewProjectDialog />
      <NewWorkspaceDialog />
    </div>
  );
}
