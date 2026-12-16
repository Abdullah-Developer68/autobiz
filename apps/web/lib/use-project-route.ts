// Marks the project in the URL as the active project while a project route is mounted.
"use client";

import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useLayoutActions } from "@/stores/layout";
import { useProjectActions } from "@/stores/project";

export function useProjectRoute(): string | null {
  const params = useParams<{ projectId?: string }>();
  const projectId = params.projectId ?? null;
  const { projectEntered, projectLeft } = useProjectActions();
  const { projectVisited } = useLayoutActions();

  useEffect(() => {
    if (!projectId) return;
    projectEntered(projectId);
    projectVisited(projectId);
    return () => projectLeft();
  }, [projectId, projectEntered, projectLeft, projectVisited]);

  return projectId;
}
