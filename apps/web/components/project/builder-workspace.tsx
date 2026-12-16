// Project builder coordinator syncing projectId, threads, pending prompt, chat/preview split panes,
// blueprint auto-reveal for real projects, and the DeploySheet.
"use client";

import { useBlueprints, useProject, useThreads } from "@autobiz/api-client";
import { Globe, MessageSquare } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DeploySheet, PreviewPanel } from "@/components/builder";
import { ChatPanel } from "@/components/chat";
import { useIsSampleProject } from "@/lib/sample/builder";
import { closeActiveRunSubscription, useAgentRunner } from "@/lib/use-agent-runner";
import { cn } from "@/lib/utils";
import { useBlueprintActions, useLiveBlueprint } from "@/stores/blueprint";
import { useBuilderActions } from "@/stores/builder";
import {
  useActiveThreadId,
  useChatActions,
  usePendingInitialPrompt,
  useRunStatus,
} from "@/stores/chat";
import { useBuilderPanelMode, useLayoutActions } from "@/stores/layout";
import { useProjectActions } from "@/stores/project";

export function BuilderWorkspace({ projectId }: { projectId: string }) {
  const { projectEntered, projectLeft, newProjectDialogOpened } = useProjectActions();
  const {
    projectChatReset,
    threadSelected,
    newThreadStarted,
    composerInputChanged,
    initialPromptConsumed,
  } = useChatActions();
  const { blueprintProjectReset } = useBlueprintActions();
  const {
    builderReset,
    previewTabSelected,
    deviceSelected,
    sandboxStatesShown,
    deploySheetOpened,
  } = useBuilderActions();
  const { builderPanelModeChanged, projectVisited, previewPanelVisibilityChanged } =
    useLayoutActions();

  const searchParams = useSearchParams();
  const requestedThreadId = searchParams.get("thread");
  const requestedTab = searchParams.get("tab");
  const requestedPanel = searchParams.get("panel");
  const requestedDevice = searchParams.get("device");
  const requestedView = searchParams.get("view");
  const requestedDeploy = searchParams.get("deploy");
  const requestedSetup = searchParams.get("setup");
  const requestedNew = searchParams.get("new");
  const requestedDraft = searchParams.get("draft");
  const requestedShare = searchParams.get("share");

  const activeThreadId = useActiveThreadId();
  const pendingInitialPrompt = usePendingInitialPrompt();
  const runStatus = useRunStatus();
  const panelMode = useBuilderPanelMode();
  const liveBlueprint = useLiveBlueprint();
  const isSample = useIsSampleProject(projectId);

  const [mobilePane, setMobilePane] = useState<"chat" | "preview">("chat");

  const projectQuery = useProject(projectId);
  const threadsQuery = useThreads(projectId);
  const blueprintsQuery = useBlueprints(projectId);
  const { submitPrompt } = useAgentRunner();

  // Sync active project into stores and apply any initial deep-link query params.
  useEffect(() => {
    projectEntered(projectId);
    projectChatReset();
    blueprintProjectReset();
    builderReset();
    projectVisited(projectId);

    if (requestedPanel === "chat-only" || requestedNew === "1") {
      builderPanelModeChanged("chat-only");
    } else {
      builderPanelModeChanged("split");
    }

    if (requestedTab === "blueprint" || requestedTab === "code" || requestedTab === "preview") {
      previewTabSelected(requestedTab);
    } else if (!isSample) {
      previewTabSelected("blueprint");
    }

    if (requestedDevice === "mobile") {
      deviceSelected("mobile-portrait");
    }
    if (requestedView === "sandbox") {
      sandboxStatesShown();
    }
    if (requestedDeploy === "1") {
      deploySheetOpened();
    }
    if (requestedSetup === "1") {
      newProjectDialogOpened();
    }
    if (requestedNew === "1") {
      newThreadStarted();
    }
    if (requestedDraft) {
      composerInputChanged(requestedDraft);
    }

    return () => {
      closeActiveRunSubscription();
      projectLeft();
    };
  }, [
    projectId,
    isSample,
    requestedPanel,
    requestedTab,
    requestedDevice,
    requestedView,
    requestedDeploy,
    requestedSetup,
    requestedNew,
    requestedDraft,
    projectEntered,
    projectLeft,
    projectChatReset,
    blueprintProjectReset,
    builderReset,
    builderPanelModeChanged,
    previewTabSelected,
    deviceSelected,
    sandboxStatesShown,
    deploySheetOpened,
    newProjectDialogOpened,
    newThreadStarted,
    composerInputChanged,
    projectVisited,
  ]);

  // Open the requested thread, else the most recent one, when opening an existing project.
  useEffect(() => {
    if (requestedNew === "1") return;
    const threads = threadsQuery.data?.threads ?? [];
    const target = threads.find((t) => t.id === requestedThreadId) ?? threads[0];
    if (!activeThreadId && target && runStatus === "idle") {
      threadSelected(target.id);
    }
  }, [
    threadsQuery.data?.threads,
    requestedThreadId,
    requestedNew,
    activeThreadId,
    runStatus,
    threadSelected,
  ]);

  // Approved projects open on their live site rather than the blueprint
  const projectStatus = projectQuery.data?.project.status;
  useEffect(() => {
    if (projectStatus === "approved" && !requestedTab && !isSample) {
      previewTabSelected("preview");
    }
  }, [projectStatus, requestedTab, isSample, previewTabSelected]);

  // Trigger an optional first prompt queued from the New Project setup modal.
  useEffect(() => {
    if (pendingInitialPrompt && pendingInitialPrompt.projectId === projectId) {
      const prompt = pendingInitialPrompt.prompt;
      initialPromptConsumed();
      void submitPrompt(prompt);
    }
  }, [pendingInitialPrompt, projectId, initialPromptConsumed, submitPrompt]);

  // When a live blueprint arrives on a real project, ensure the split panel & Blueprint tab are shown.
  useEffect(() => {
    if (liveBlueprint && !isSample) {
      builderPanelModeChanged("split");
      previewTabSelected("blueprint");
    }
  }, [liveBlueprint, isSample, builderPanelModeChanged, previewTabSelected]);

  const hasBlueprint = Boolean(
    liveBlueprint ||
      projectQuery.data?.latestBlueprint ||
      (blueprintsQuery.data?.blueprints.length ?? 0) > 0,
  );
  // Real projects stay chat-focused until a blueprint exists unless the user explicitly opens split mode.
  const showRightPane = panelMode === "split" && (isSample || hasBlueprint || Boolean(requestedTab));

  // With the right pane open, compact rail "»" reopens the sidebar as an overlay instead of squeezing.
  useEffect(() => {
    previewPanelVisibilityChanged(showRightPane);
  }, [showRightPane, previewPanelVisibilityChanged]);

  useEffect(() => () => previewPanelVisibilityChanged(false), [previewPanelVisibilityChanged]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-ab-bg">
      {/* Compact mobile/tablet pane switcher below lg breakpoint */}
      {showRightPane && (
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
            onClick={() => setMobilePane("preview")}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium transition-colors",
              mobilePane === "preview" ? "bg-ab-raised text-ab-ink" : "text-ab-muted",
            )}
          >
            <Globe className="size-3.5" aria-hidden="true" />
            <span>Preview</span>
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div
          className={cn(
            "min-h-0",
            showRightPane
              ? mobilePane === "chat"
                ? "flex w-full lg:w-auto"
                : "hidden lg:flex"
              : "flex flex-1",
          )}
        >
          <ChatPanel layout={showRightPane ? "split" : "full"} />
        </div>

        {showRightPane && (
          <div
            className={cn(
              "min-h-0 min-w-0 flex-1",
              mobilePane === "preview" ? "flex" : "hidden lg:flex",
            )}
          >
            <PreviewPanel publishTooltipOpen={requestedShare === "1"} />
          </div>
        )}
      </div>

      <DeploySheet />
    </div>
  );
}
