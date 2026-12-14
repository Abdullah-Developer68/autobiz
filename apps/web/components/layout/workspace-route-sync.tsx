// Client bridge storing the URL workspaceSlug into the workspace route store.
"use client";

import { useEffect } from "react";
import { useWorkspaceRouteActions } from "@/stores/workspace-route";

export function WorkspaceRouteSync({ slug }: { slug: string }) {
  const { workspaceRouteEntered, workspaceRouteLeft } = useWorkspaceRouteActions();

  useEffect(() => {
    workspaceRouteEntered(slug);
    return () => workspaceRouteLeft();
  }, [slug, workspaceRouteEntered, workspaceRouteLeft]);

  return null;
}
