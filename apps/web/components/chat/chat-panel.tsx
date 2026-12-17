// Chat panel: header, then either the mascot empty state or the transcript with a docked composer.
// Full layout fills the screen (776px column); split layout is the 400px column next to the preview.
"use client";

import { useThreadMessages } from "@autobiz/api-client";
import type { CSSProperties } from "react";
import { maxChatPaneWidth, useViewportWidth } from "@/lib/pane-size";
import { cn } from "@/lib/utils";
import { useActiveThreadId, useOptimisticUserMessage, useRunError, useRunStatus } from "@/stores/chat";
import { useChatWidth, useSidebarOpen, useSidebarWidth } from "@/stores/layout";
import { ChatComposer } from "./chat-composer";
import { ChatEmptyState } from "./chat-empty-state";
import { ChatHeader, PreviewExpandPill } from "./chat-header";
import { ChatTranscript } from "./chat-transcript";

export function ChatPanel({ layout }: { layout: "full" | "split" }) {
  const threadId = useActiveThreadId();
  const runStatus = useRunStatus();
  const optimistic = useOptimisticUserMessage();
  const runError = useRunError();
  const messagesQuery = useThreadMessages(threadId);
  const chatWidth = useChatWidth();
  const sidebarOpen = useSidebarOpen();
  const sidebarWidth = useSidebarWidth();
  const viewportWidth = useViewportWidth();
  const splitChatWidth = Math.min(
    chatWidth,
    maxChatPaneWidth(viewportWidth, sidebarOpen ? sidebarWidth : 0),
  );

  const messageCount = messagesQuery.data?.messages.length ?? 0;
  const isEmpty =
    messageCount === 0 &&
    !messagesQuery.isLoading &&
    !optimistic &&
    runStatus === "idle" &&
    !runError;

  return (
    <section
      aria-label="Chat with Byte"
      style={
        layout === "split"
          ? ({ "--chat-w": `${splitChatWidth}px` } as CSSProperties)
          : undefined
      }
      className={cn(
        "relative flex h-full min-w-0 flex-col bg-ab-bg",
        layout === "split"
          ? "w-full shrink-0 border-ab-line lg:w-[var(--chat-w)] lg:border-r"
          : "w-full flex-1",
      )}
    >
      <ChatHeader layout={layout} />
      {layout === "full" && <PreviewExpandPill />}

      {isEmpty ? (
        <ChatEmptyState layout={layout} />
      ) : (
        <>
          <ChatTranscript layout={layout} />
          <div
            className={cn(
              "w-full shrink-0 pb-[14px]",
              layout === "full" ? "mx-auto max-w-[808px] px-4" : "px-[14px]",
            )}
          >
            <ChatComposer variant="docked" />
          </div>
        </>
      )}
    </section>
  );
}
