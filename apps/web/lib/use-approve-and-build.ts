// Approves a draft blueprint and follows the build run, so every surface that offers
// "Approve and build" behaves the same (Blueprint tab, Preview empty state, chat card).
"use client";

import { useApproveBlueprint } from "@autobiz/api-client";
import { useCallback } from "react";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useActiveThreadId } from "@/stores/chat";
import { useToastActions } from "@/stores/toast";

type ApprovableBlueprint = { id: string; version: number };

export function useApproveAndBuild(projectId: string | null | undefined) {
  const approveMutation = useApproveBlueprint(projectId ?? "");
  const { mutateAsync } = approveMutation;
  const activeThreadId = useActiveThreadId();
  const { canEdit } = useActiveWorkspace();
  const { followRun } = useAgentRunner();
  const { toastPushed } = useToastActions();

  const approveAndBuild = useCallback(
    async (blueprint: ApprovableBlueprint) => {
      if (!projectId || !canEdit) return;
      try {
        const result = await mutateAsync({
          blueprintId: blueprint.id,
          threadId: activeThreadId ?? undefined,
        });
        const { provisioning } = result;
        toastPushed({
          title: `Blueprint v${result.blueprint.version} approved`,
          description: provisioning.message,
          variant: provisioning.status === "failed" ? "error" : "success",
        });
        // The website build streams into the chat and the Code / Preview tabs
        if (provisioning.runId && provisioning.threadId) {
          followRun({
            runId: provisioning.runId,
            threadId: provisioning.threadId,
            prompt: `Build the website from blueprint v${result.blueprint.version}`,
            kind: "build",
          });
        }
      } catch (err) {
        toastPushed({
          title: "Could not approve blueprint",
          description: err instanceof Error ? err.message : undefined,
          variant: "error",
        });
      }
    },
    [projectId, canEdit, activeThreadId, mutateAsync, followRun, toastPushed],
  );

  return { approveAndBuild, isPending: approveMutation.isPending };
}
