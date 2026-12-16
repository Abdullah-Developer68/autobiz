// Project analytics placeholder (ui_analytics, ui_presentation); keeps the project context active.
"use client";

import { useProject } from "@autobiz/api-client";
import { PlaceholderPage } from "@/components/layout";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useProjectRoute } from "@/lib/use-project-route";

export function AnalyticsView() {
  const projectId = useProjectRoute();
  const projectQuery = useProject(projectId);
  const { workspace } = useActiveWorkspace();
  const name = projectQuery.data?.project.name ?? "Project";

  return (
    <PlaceholderPage
      crumbs={[
        {
          label: name,
          href: workspace && projectId ? `/w/${workspace.slug}/p/${projectId}` : undefined,
        },
        { label: "Analytics" },
      ]}
      designs={["ui_analytics", "ui_presentation"]}
      mascot="byte"
    />
  );
}
