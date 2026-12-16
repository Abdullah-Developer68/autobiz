// Card under the last Byte reply: a draft blueprint exists but the site is not built yet.
"use client";

import { useBlueprints } from "@autobiz/api-client";
import { FileText, Loader2, Wrench } from "lucide-react";
import { useMemo } from "react";
import { Chip } from "@/components/ui/chip";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useApproveAndBuild } from "@/lib/use-approve-and-build";
import { useLiveBlueprint } from "@/stores/blueprint";
import { useBuilderActions } from "@/stores/builder";
import { useActiveProjectId } from "@/stores/project";

export function ApproveBuildCard() {
  const projectId = useActiveProjectId();
  const liveBlueprint = useLiveBlueprint();
  const blueprintsQuery = useBlueprints(projectId);
  const { canEdit } = useActiveWorkspace();
  const { isRunning } = useAgentRunner();
  const { previewTabSelected } = useBuilderActions();
  const { approveAndBuild, isPending } = useApproveAndBuild(projectId);

  // Newest draft (persisted or streamed)
  const draftBlueprint = useMemo(() => {
    const list = [...(blueprintsQuery.data?.blueprints ?? [])];
    if (liveBlueprint && !list.some((b) => b.id === liveBlueprint.id)) {
      list.push(liveBlueprint);
    }
    return (
      list.filter((b) => b.status === "draft").sort((a, b) => b.version - a.version)[0] ?? null
    );
  }, [blueprintsQuery.data?.blueprints, liveBlueprint]);

  const hasApprovedBlueprint = Boolean(
    liveBlueprint?.status === "approved" ||
      blueprintsQuery.data?.blueprints.some((b) => b.status === "approved"),
  );

  if (!draftBlueprint || hasApprovedBlueprint || isRunning) return null;

  return (
    <div className="flex w-full flex-col gap-2.5 rounded-[18px] border border-ab-line bg-ab-surface px-3.5 py-3">
      <p className="text-[13px] leading-[19px] text-ab-ink">
        Blueprint v{draftBlueprint.version} is ready. Nothing is built until you approve it.
      </p>
      <div className="flex flex-wrap gap-1.5">
        <Chip
          icon={
            isPending ? (
              <Loader2 className="animate-spin text-ab-muted" aria-hidden="true" />
            ) : (
              <Wrench className="text-ab-muted" aria-hidden="true" />
            )
          }
          disabled={!canEdit || isPending}
          onClick={() => void approveAndBuild(draftBlueprint)}
          className="h-[27px]"
        >
          Approve and build
        </Chip>
        <Chip
          icon={<FileText className="text-ab-muted" aria-hidden="true" />}
          onClick={() => previewTabSelected("blueprint")}
          className="h-[27px]"
        >
          Review blueprint
        </Chip>
      </div>
    </div>
  );
}
