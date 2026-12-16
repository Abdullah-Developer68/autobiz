// Shared agent run controller coordinating POST /runs and live SSE subscription across builder panes.
"use client";

import { queryKeys, useStartAgentRun, type RunSubscription } from "@autobiz/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { subscribeToRun } from "@/lib/sse";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useBlueprintActions } from "@/stores/blueprint";
import { useBuilderActions } from "@/stores/builder";
import { useActiveThreadId, useChatActions, useRunStatus } from "@/stores/chat";
import { useLayoutActions } from "@/stores/layout";
import { useActiveProjectId } from "@/stores/project";
import { useToastActions } from "@/stores/toast";

// Module-level active SSE handle so any builder control can cancel/replace cleanly.
let activeSubscription: RunSubscription | null = null;

export function closeActiveRunSubscription(): void {
  if (activeSubscription) {
    activeSubscription.close();
    activeSubscription = null;
  }
}

export function useAgentRunner() {
  const projectId = useActiveProjectId();
  const activeThreadId = useActiveThreadId();
  const runStatus = useRunStatus();
  const { workspace, canEdit } = useActiveWorkspace();
  const queryClient = useQueryClient();

  const { runStarted, stepEventReceived, tokenEventReceived, runSucceeded, runFailed } =
    useChatActions();
  const { blueprintReceivedFromStream, liveBlueprintCleared } = useBlueprintActions();
  const { builderPanelModeChanged } = useLayoutActions();
  const { previewTabSelected } = useBuilderActions();
  const { toastPushed } = useToastActions();

  const startRunMutation = useStartAgentRun(projectId ?? "");

  const workspaceId = workspace?.id;

  const submitPrompt = useCallback(
    async (rawPrompt: string) => {
      const prompt = rawPrompt.trim();
      if (!projectId || !prompt || !canEdit || runStatus === "running") {
        return;
      }

      closeActiveRunSubscription();

      try {
        const response = await startRunMutation.mutateAsync({
          threadId: activeThreadId ?? undefined,
          prompt,
        });

        runStarted(response.runId, response.threadId, prompt);

        activeSubscription = subscribeToRun(response.runId, {
          onStep: (payload) => {
            stepEventReceived(payload);
          },
          onToken: (payload) => {
            tokenEventReceived(payload.token);
          },
          onBlueprint: (payload) => {
            blueprintReceivedFromStream(projectId, payload, prompt);
            // A new blueprint version opens the preview panel on the Blueprint tab for review
            builderPanelModeChanged("split");
            previewTabSelected("blueprint");
            void queryClient.invalidateQueries({ queryKey: queryKeys.blueprint.list(projectId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.project.detail(projectId) });
          },
          onError: (payload) => {
            closeActiveRunSubscription();
            runFailed(payload.code, payload.message);
            toastPushed({
              title: "Byte run failed",
              description: payload.message,
              variant: "error",
            });
          },
          onDone: (payload) => {
            closeActiveRunSubscription();
            if (payload.status === "failed") {
              runFailed("RUN_FAILED", "Byte could not finish this run.");
              return;
            }
            runSucceeded();
            void queryClient.invalidateQueries({
              queryKey: queryKeys.chat.messages(response.threadId),
            });
            void queryClient.invalidateQueries({ queryKey: queryKeys.chat.threads(projectId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.blueprint.list(projectId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.project.detail(projectId) });
            if (workspaceId) {
              void queryClient.invalidateQueries({
                queryKey: queryKeys.project.list(workspaceId),
              });
            }
            // Allow server cache to replace optimistic liveBlueprint once fetched.
            setTimeout(() => liveBlueprintCleared(), 800);
          },
          onConnectionError: () => {
            // subscribeToRun handles reconnects with Last-Event-ID automatically.
          },
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not start agent run.";
        runFailed("START_FAILED", message);
        toastPushed({
          title: "Could not send message",
          description: message,
          variant: "error",
        });
      }
    },
    [
      projectId,
      activeThreadId,
      canEdit,
      runStatus,
      workspaceId,
      startRunMutation,
      runStarted,
      stepEventReceived,
      tokenEventReceived,
      blueprintReceivedFromStream,
      builderPanelModeChanged,
      previewTabSelected,
      queryClient,
      runFailed,
      runSucceeded,
      liveBlueprintCleared,
      toastPushed,
    ],
  );

  return {
    submitPrompt,
    isRunning: runStatus === "running" || startRunMutation.isPending,
  };
}
