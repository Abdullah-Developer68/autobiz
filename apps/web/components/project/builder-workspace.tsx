// Project builder coordinator syncing projectId, threads, pending prompt, chat/preview split panes,
// desktop pane resizing, and the DeploySheet.
"use client";

import { useProject, useThreads } from "@autobiz/api-client";
import { Globe, MessageSquare } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DeploySheet, PreviewPanel } from "@/components/builder";
import { ChatPanel } from "@/components/chat";
import { ResizeHandle } from "@/components/ui/resize-handle";
import { CHAT_WIDTH, maxChatPaneWidth, useViewportWidth } from "@/lib/pane-size";
import { useIsSampleProject } from "@/lib/sample/builder";
import { closeActiveRunSubscription, useAgentRunner } from "@/lib/use-agent-runner";
import { cn } from "@/lib/utils";
import { useBuilderActions } from "@/stores/builder";
import {
  useActiveThreadId,
  useChatActions,
  usePendingInitialPrompt,
  useRunStatus,
} from "@/stores/chat";
import {
  useBuilderPanelMode,
  useChatWidth,
  useLayoutActions,
  useSidebarOpen,
  useSidebarWidth,
} from "@/stores/layout";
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
  const {
    builderReset,
    previewTabSelected,
    deviceSelected,
    sandboxStatesShown,
    deploySheetOpened,
  } = useBuilderActions();
  const { builderPanelModeChanged, projectVisited, previewPanelVisibilityChanged, chatPaneResized } =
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
  const isSample = useIsSampleProject(projectId);
  const chatWidth = useChatWidth();
  const sidebarOpen = useSidebarOpen();
  const sidebarWidth = useSidebarWidth();
  const viewportWidth = useViewportWidth();
  const maxChatWidth = maxChatPaneWidth(viewportWidth, sidebarOpen ? sidebarWidth : 0);
  const effectiveChatWidth = Math.min(chatWidth, maxChatWidth);

  const [mobilePane, setMobilePane] = useState<"chat" | "preview">("chat");

  const projectQuery = useProject(projectId);
  const threadsQuery = useThreads(projectId);
  const { submitPrompt } = useAgentRunner();

  // Sync active project into stores and apply any initial deep-link query params.
  useEffect(() => {
    projectEntered(projectId);
    projectChatReset();
    builderReset();
    projectVisited(projectId);

    if (requestedPanel === "chat-only" || requestedNew === "1") {
      builderPanelModeChanged("chat-only");
    } else {
      builderPanelModeChanged("split");
    }

    // An old ?tab=blueprint deep link now opens Preview
    if (requestedTab === "code" || requestedTab === "preview" || requestedTab === "blueprint") {
      previewTabSelected(requestedTab === "code" ? "code" : "preview");
    } else if (!isSample) {
      previewTabSelected("preview");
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

  // Approved projects open on their live site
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

  const showRightPane = panelMode === "split";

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
          <ResizeHandle
            value={effectiveChatWidth}
            min={CHAT_WIDTH.min}
            max={maxChatWidth}
            defaultValue={CHAT_WIDTH.defaultValue}
            onChange={chatPaneResized}
            label="Resize chat and preview panes"
          />
        )}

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
