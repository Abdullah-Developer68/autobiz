// Workspace route layout syncing workspaceSlug into the route store.
import type { ReactNode } from "react";
import { WorkspaceRouteSync } from "@/components/layout";

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;

  return (
    <>
      <WorkspaceRouteSync slug={workspaceSlug} />
      {children}
    </>
  );
}
