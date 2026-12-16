// Shared agent run controller coordinating POST /runs and live SSE subscription across builder panes.
// Blueprint runs fill the Blueprint tab; build/edit runs stream code and site status (SPEC 13).
"use client";

import { queryKeys, useStartAgentRun, type RunSubscription } from "@autobiz/api-client";
import type { AgentRunKind, MessageAttachment, PickedElement } from "@autobiz/types";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { subscribeToRun } from "@/lib/sse";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useBlueprintActions } from "@/stores/blueprint";
import { useBuilderActions } from "@/stores/builder";
import {
  useActiveThreadId,
  useChatActions,
  useComposerAttachments,
  usePickedElement,
  useRunStatus,
} from "@/stores/chat";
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

type FollowRunInput = {
  runId: string;
  threadId: string;
  prompt: string;
  kind: AgentRunKind;
  attachments?: MessageAttachment[];
  element?: PickedElement | null;
};

export function useAgentRunner() {
  const projectId = useActiveProjectId();
  const activeThreadId = useActiveThreadId();
  const runStatus = useRunStatus();
  const composerAttachments = useComposerAttachments();
  const pickedElement = usePickedElement();
  const { workspace, canEdit } = useActiveWorkspace();
  const queryClient = useQueryClient();

  const { runStarted, stepEventReceived, tokenEventReceived, runSucceeded, runFailed } =
    useChatActions();
  const { blueprintReceivedFromStream, liveBlueprintCleared } = useBlueprintActions();
  const { builderPanelModeChanged } = useLayoutActions();
  const {
    previewTabSelected,
    codeStreamed,
    siteEventReceived,
    liveRunCleared,
    siteFrameReloaded,
    elementSelectEnded,
  } = useBuilderActions();
  const { toastPushed } = useToastActions();

  const startRunMutation = useStartAgentRun(projectId ?? "");

  const workspaceId = workspace?.id;

  // Shows a started run in the chat and follows its SSE events until done or error
  const followRun = useCallback(
    (first: FollowRunInput) => {
      if (!projectId) return;
      // Follows one run; a blueprint run's done event may hand over to the auto build (SPEC 7.8)
      const follow = (input: FollowRunInput): void => {
        closeActiveRunSubscription();

        runStarted(input.runId, input.threadId, input.prompt, input.kind, {
          attachments: input.attachments ?? [],
          element: input.element ?? null,
        });

        const isSiteRun = input.kind !== "blueprint";
        if (isSiteRun) {
          liveRunCleared();
          elementSelectEnded();
          builderPanelModeChanged("split");
          // A first build shows its progress and code; an edit keeps the live preview in view
          previewTabSelected(input.kind === "build" ? "code" : "preview");
        }

        const refreshSite = () => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.site.detail(projectId) });
        };

        activeSubscription = subscribeToRun(input.runId, {
          onStep: (payload) => {
            stepEventReceived(payload);
          },
          onToken: (payload) => {
            tokenEventReceived(payload.token);
          },
          onBlueprint: (payload) => {
            blueprintReceivedFromStream(projectId, payload, input.prompt);
            // A new blueprint opens the Preview tab, where the build shows next
            builderPanelModeChanged("split");
            previewTabSelected("preview");
            void queryClient.invalidateQueries({ queryKey: queryKeys.blueprint.list(projectId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.project.detail(projectId) });
          },
          onCode: (payload) => {
            codeStreamed(payload);
          },
          onSite: (payload) => {
            siteEventReceived(payload.status, payload.message);
            if (payload.status === "ready") {
              refreshSite();
              siteFrameReloaded();
              previewTabSelected("preview");
            }
          },
          onError: (payload) => {
            closeActiveRunSubscription();
            runFailed(payload.code, payload.message);
            refreshSite();
            toastPushed({
              title: isSiteRun ? "Byte could not update the site" : "Byte run failed",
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
              queryKey: queryKeys.chat.messages(input.threadId),
            });
            void queryClient.invalidateQueries({ queryKey: queryKeys.chat.threads(projectId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.blueprint.list(projectId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.project.detail(projectId) });
            if (isSiteRun) refreshSite();
            if (workspaceId) {
              void queryClient.invalidateQueries({
                queryKey: queryKeys.project.list(workspaceId),
              });
            }
            // Allow server cache to replace optimistic liveBlueprint once fetched.
            setTimeout(() => liveBlueprintCleared(), 800);
            if (payload.nextRun) {
              follow({ ...payload.nextRun, prompt: "" });
            }
          },
          onConnectionError: () => {
            // subscribeToRun handles reconnects with Last-Event-ID automatically.
          },
        });
      };
      follow(first);
    },
    [
      projectId,
      workspaceId,
      queryClient,
      runStarted,
      stepEventReceived,
      tokenEventReceived,
      blueprintReceivedFromStream,
      builderPanelModeChanged,
      previewTabSelected,
      codeStreamed,
      siteEventReceived,
      liveRunCleared,
      siteFrameReloaded,
      elementSelectEnded,
      runFailed,
      runSucceeded,
      liveBlueprintCleared,
      toastPushed,
    ],
  );

  const submitPrompt = useCallback(
    async (rawPrompt: string, options: { target?: "blueprint" } = {}) => {
      const prompt = rawPrompt.trim();
      if (!projectId || !prompt || !canEdit || runStatus === "running") {
        return;
      }
      if (composerAttachments.some((item) => item.status === "uploading")) {
        toastPushed({ title: "Files are still uploading", variant: "default" });
        return;
      }

      // Composer extras ride along with chat prompts, not with blueprint-tab requests
      const fromComposer = options.target !== "blueprint";
      const attached = fromComposer
        ? composerAttachments.flatMap((item) => (item.file ? [item.file] : []))
        : [];
      const element = fromComposer ? pickedElement : null;

      closeActiveRunSubscription();

      try {
        const response = await startRunMutation.mutateAsync({
          threadId: activeThreadId ?? undefined,
          prompt,
          target: options.target,
          attachmentIds: attached.length > 0 ? attached.map((file) => file.id) : undefined,
          element: element ?? undefined,
        });

        followRun({
          runId: response.runId,
          threadId: response.threadId,
          prompt,
          kind: response.kind,
          attachments: attached.map((file) => ({
            fileId: file.id,
            name: file.name,
            kind: file.kind,
          })),
          element,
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
      composerAttachments,
      pickedElement,
      startRunMutation,
      followRun,
      runFailed,
      toastPushed,
    ],
  );

  return {
    submitPrompt,
    followRun,
    isRunning: runStatus === "running" || startRunMutation.isPending,
  };
}
