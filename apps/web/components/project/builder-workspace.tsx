// Project builder coordinator syncing projectId, threads, pending prompt, and responsive split panes.
"use client";

import { useBlueprints, useProject, useThreads } from "@autobiz/api-client";
import { Layers, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { BlueprintPanel } from "@/components/blueprint";
import { ChatPanel } from "@/components/chat";
import { closeActiveRunSubscription, useAgentRunner } from "@/lib/use-agent-runner";
import { cn } from "@/lib/utils";
import { useBlueprintActions, useLiveBlueprint } from "@/stores/blueprint";
import {
  useActiveThreadId,
  useChatActions,
  usePendingInitialPrompt,
  useRunStatus,
} from "@/stores/chat";
import { useBuilderPanelMode, useLayoutActions } from "@/stores/layout";
import { useProjectActions } from "@/stores/project";

export function BuilderWorkspace({ projectId }: { projectId: string }) {
  const { projectEntered, projectLeft } = useProjectActions();
  const { projectChatReset, threadSelected, initialPromptConsumed } = useChatActions();
  const { blueprintProjectReset } = useBlueprintActions();
  const { builderPanelModeChanged } = useLayoutActions();

  const activeThreadId = useActiveThreadId();
  const pendingInitialPrompt = usePendingInitialPrompt();
  const runStatus = useRunStatus();
  const panelMode = useBuilderPanelMode();
  const liveBlueprint = useLiveBlueprint();

  const [mobilePane, setMobilePane] = useState<"chat" | "blueprint">("chat");

  const projectQuery = useProject(projectId);
  const threadsQuery = useThreads(projectId);
  const blueprintsQuery = useBlueprints(projectId);
  const { submitPrompt } = useAgentRunner();

  // Sync active project into stores and reset transient state when switching projects.
  useEffect(() => {
    projectEntered(projectId);
    projectChatReset();
    blueprintProjectReset();
    builderPanelModeChanged("split");

    return () => {
      closeActiveRunSubscription();
      projectLeft();
    };
  }, [projectId, projectEntered, projectLeft, projectChatReset, blueprintProjectReset, builderPanelModeChanged]);

  // Select the most recent thread when opening an existing project.
  useEffect(() => {
    const firstThread = threadsQuery.data?.threads[0];
    if (!activeThreadId && firstThread && runStatus === "idle") {
      threadSelected(firstThread.id);
    }
  }, [threadsQuery.data?.threads, activeThreadId, runStatus, threadSelected]);

  // Trigger an optional first prompt queued from the New Project setup modal.
  useEffect(() => {
    if (pendingInitialPrompt && pendingInitialPrompt.projectId === projectId) {
      const prompt = pendingInitialPrompt.prompt;
      initialPromptConsumed();
      void submitPrompt(prompt);
    }
  }, [pendingInitialPrompt, projectId, initialPromptConsumed, submitPrompt]);

  const hasBlueprint = Boolean(
    liveBlueprint ||
      projectQuery.data?.latestBlueprint ||
      (blueprintsQuery.data?.blueprints.length ?? 0) > 0,
  );
  const showBlueprintPane = panelMode === "split" && hasBlueprint;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-ab-bg">
      {/* Compact mobile/tablet pane switcher below lg breakpoint */}
      {showBlueprintPane && (
        <div className="flex h-11 shrink-0 items-center gap-1 border-b border-ab-line bg-ab-surface px-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePane("chat")}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors",
              mobilePane === "chat" ? "bg-ab-raised text-ab-ink" : "text-ab-muted",
            )}
          >
            <MessageSquare className="size-3.5" aria-hidden="true" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setMobilePane("blueprint")}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors",
              mobilePane === "blueprint" ? "bg-ab-raised text-ab-ink" : "text-ab-muted",
            )}
          >
            <Layers className="size-3.5" aria-hidden="true" />
            <span>Blueprint</span>
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div
          className={cn(
            "min-h-0",
            showBlueprintPane
              ? mobilePane === "chat"
                ? "flex w-full lg:w-auto"
                : "hidden lg:flex"
              : "flex flex-1",
          )}
        >
          <ChatPanel />
        </div>

        {showBlueprintPane && (
          <div
            className={cn(
              "min-h-0 min-w-0 flex-1",
              mobilePane === "blueprint" ? "flex" : "hidden lg:flex",
            )}
          >
            <BlueprintPanel />
          </div>
        )}
      </div>
    </div>
  );
}
