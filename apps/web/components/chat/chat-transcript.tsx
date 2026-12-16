// Scrolling transcript grouped into exchanges (one user prompt + replies). The newest exchange opens at
// the top of the view with room below, as in ui_chatonly. The thread outline ticks on the left edge
// (ui_navtop) show one tick per exchange, a tooltip with the prompt and reply, and scroll on click.
"use client";

import { useThreadMessages } from "@autobiz/api-client";
import type { ChatMessage } from "@autobiz/types";
import { AlertCircle, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import {
  useActiveThreadId,
  useChatActions,
  useLastRunId,
  useOptimisticUserMessage,
  useRunError,
  useRunStatus,
  useStreamingReply,
} from "@/stores/chat";
import { AssistantMessage, LiveAssistantMessage, PendingUserMessage, UserMessage } from "./messages";

type Exchange = {
  key: string;
  userId: string | null;
  assistantIds: string[];
  createdAt: string;
  prompt: string;
  reply: string;
};

const PAD_Y = 18;

function groupExchanges(messages: ReadonlyArray<ChatMessage>): Exchange[] {
  const out: Exchange[] = [];
  for (const m of messages) {
    if (m.role === "system") continue;
    const last = out[out.length - 1];
    if (m.role === "user" || !last) {
      out.push({
        key: m.id,
        userId: m.role === "user" ? m.id : null,
        assistantIds: m.role === "assistant" ? [m.id] : [],
        createdAt: m.createdAt,
        prompt: m.role === "user" ? m.content : "",
        reply: m.role === "assistant" ? m.content : "",
      });
    } else {
      last.assistantIds.push(m.id);
      if (!last.reply) last.reply = m.content;
    }
  }
  return out;
}

// "Today, 9:12 AM", "Yesterday, 4:05 PM", "Dec 13, 4:05 PM"
function formatDividerLabel(iso: string): string {
  const date = new Date(iso);
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86_400_000);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (sameDay(date, today)) return `Today, ${time}`;
  if (sameDay(date, yesterday)) return `Yesterday, ${time}`;
  return `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${time}`;
}

function needsDivider(prev: Exchange | undefined, next: Exchange): boolean {
  if (!prev) return true;
  const a = new Date(prev.createdAt);
  const b = new Date(next.createdAt);
  return a.toDateString() !== b.toDateString() || b.getTime() - a.getTime() > 3 * 3_600_000;
}

function DateDivider({ iso }: { iso: string }) {
  return (
    <div className="flex w-full items-center gap-2.5" role="separator">
      <span className="h-px flex-1 bg-ab-line" />
      <span className="text-[11px] font-medium text-ab-gray">{formatDividerLabel(iso)}</span>
      <span className="h-px flex-1 bg-ab-line" />
    </div>
  );
}

function ThreadOutline({
  exchanges,
  activeIndex,
  onJump,
  layout,
}: {
  exchanges: ReadonlyArray<Exchange>;
  activeIndex: number;
  onJump: (index: number) => void;
  layout: "full" | "split";
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  if (exchanges.length < 2) return null;
  const tip = hovered !== null ? exchanges[hovered] : null;

  return (
    <nav
      aria-label="Thread outline"
      onMouseLeave={() => setHovered(null)}
      className={cn(
        "absolute top-1/2 z-10 hidden w-6 -translate-y-1/2 flex-col gap-1.5 py-1 sm:flex",
        layout === "full" ? "left-4" : "left-2.5",
      )}
    >
      {exchanges.map((ex, i) => (
        <button
          key={ex.key}
          type="button"
          aria-label={`Jump to: ${ex.prompt || "reply"}`}
          aria-current={i === activeIndex ? "true" : undefined}
          onMouseEnter={() => setHovered(i)}
          onFocus={() => setHovered(i)}
          onBlur={() => setHovered(null)}
          onClick={() => onJump(i)}
          className="group relative flex h-2 items-center outline-none"
        >
          <span
            className={cn(
              "h-0.5 rounded-[1px] transition-all duration-150",
              hovered === i
                ? "w-6 bg-[#DEDEDE]"
                : i === activeIndex
                  ? "w-2 bg-[#F7F7F7E6]"
                  : "w-2 bg-[#8E8E8E59] group-focus-visible:bg-ab-muted",
            )}
          />
          {tip && hovered === i && (
            <span
              role="tooltip"
              className="pointer-events-none absolute left-8 top-1/2 z-20 flex w-[320px] -translate-y-1/2 flex-col gap-1 rounded-[12px] border border-ab-popover-line bg-[#2E2E2E] px-3 py-3 text-left shadow-[0_12px_32px_#00000080]"
            >
              <span className="truncate text-[14px] font-medium text-ab-ink">
                {tip.prompt || "Reply"}
              </span>
              {tip.reply && (
                <span className="line-clamp-3 text-[14px] leading-5 text-ab-gray">{tip.reply}</span>
              )}
            </span>
          )}
        </button>
      ))}
    </nav>
  );
}

export function ChatTranscript({ layout }: { layout: "full" | "split" }) {
  const threadId = useActiveThreadId();
  const runStatus = useRunStatus();
  const lastRunId = useLastRunId();
  const streamingReply = useStreamingReply();
  const optimistic = useOptimisticUserMessage();
  const runError = useRunError();
  const { runErrorDismissed } = useChatActions();
  const { canEdit } = useActiveWorkspace();
  const { submitPrompt } = useAgentRunner();
  const messagesQuery = useThreadMessages(threadId);

  const scrollRef = useRef<HTMLDivElement>(null);
  const exchangeRefs = useRef<Array<HTMLElement | null>>([]);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const messages = useMemo(() => messagesQuery.data?.messages ?? [], [messagesQuery.data]);

  const exchanges = useMemo(() => {
    const list = groupExchanges(messages);
    // The prompt of a run that is not saved yet shows as a new exchange
    const saved = messages.some(
      (m) =>
        m.role === "user" &&
        ((lastRunId && m.runId === lastRunId) || m.content === optimistic?.content),
    );
    if (optimistic && !saved) {
      list.push({
        key: optimistic.id,
        userId: null,
        assistantIds: [],
        createdAt: optimistic.createdAt,
        prompt: optimistic.content,
        reply: streamingReply,
      });
    }
    return list;
  }, [messages, optimistic, lastRunId, streamingReply]);

  const replySaved = messages.some(
    (m) =>
      m.role === "assistant" &&
      ((lastRunId && m.runId === lastRunId) || (streamingReply && m.content === streamingReply)),
  );
  const showLive = Boolean(lastRunId) && !replySaved && (runStatus === "running" || !!streamingReply);

  // Track the scroll viewport so the newest exchange can fill it
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setViewportHeight(el.clientHeight));
    observer.observe(el);
    setViewportHeight(el.clientHeight);
    return () => observer.disconnect();
  }, []);

  const scrollToExchange = useCallback((index: number, smooth: boolean) => {
    const el = scrollRef.current;
    const target = exchangeRefs.current[index];
    if (!el || !target) return;
    el.scrollTo({ top: Math.max(0, target.offsetTop - PAD_Y), behavior: smooth ? "smooth" : "auto" });
    setActiveIndex(index);
  }, []);

  // Open each thread (and each new prompt) with the newest exchange at the top
  const lastKey = exchanges[exchanges.length - 1]?.key;
  const openedRef = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!lastKey || !viewportHeight) return;
    const marker = `${threadId}:${lastKey}`;
    if (openedRef.current === marker) return;
    const first = !openedRef.current?.startsWith(`${threadId}:`);
    openedRef.current = marker;
    scrollToExchange(exchanges.length - 1, !first);
  }, [threadId, lastKey, viewportHeight, exchanges.length, scrollToExchange]);

  // Scroll spy: the exchange nearest the top of the view is the highlighted tick
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const top = el.scrollTop + PAD_Y + 40;
      let index = 0;
      exchangeRefs.current.forEach((node, i) => {
        if (node && node.offsetTop <= top) index = i;
      });
      setActiveIndex(index);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const isLoading = messagesQuery.isLoading && Boolean(threadId);

  return (
    <div className="relative min-h-0 flex-1">
      <div ref={scrollRef} className="h-full overflow-y-auto">
        <div
          className={cn(
            "flex w-full flex-col gap-4 py-[18px]",
            layout === "full" ? "mx-auto max-w-[808px] px-4" : "px-4 sm:pl-9 sm:pr-[18px]",
          )}
        >
          {isLoading ? (
            <div className="flex flex-col gap-4">
              <Skeleton className="ml-auto h-24 w-[300px] rounded-[20px]" />
              <Skeleton className="h-28 w-full rounded-[18px]" />
            </div>
          ) : (
            exchanges.map((ex, i) => {
              const isLast = i === exchanges.length - 1;
              return (
                <section
                  key={ex.key}
                  ref={(node) => {
                    exchangeRefs.current[i] = node;
                  }}
                  aria-label={`Exchange ${i + 1}`}
                  className="flex flex-col gap-4"
                  style={
                    isLast && viewportHeight
                      ? { minHeight: Math.max(0, viewportHeight - PAD_Y * 2) }
                      : undefined
                  }
                >
                  {needsDivider(exchanges[i - 1], ex) && <DateDivider iso={ex.createdAt} />}
                  {ex.userId ? (
                    <UserMessage messageId={ex.userId} />
                  ) : (
                    ex.prompt && <PendingUserMessage content={ex.prompt} />
                  )}
                  {ex.assistantIds.map((id, j) => (
                    <AssistantMessage
                      key={id}
                      messageId={id}
                      isLast={isLast && j === ex.assistantIds.length - 1 && !showLive}
                    />
                  ))}
                  {isLast && showLive && <LiveAssistantMessage />}
                  {isLast && runError && (
                    <div
                      role="alert"
                      className="flex flex-col gap-3 rounded-[16px] border border-destructive/40 bg-destructive/10 p-4 text-[12px]"
                    >
                      <div className="flex items-start gap-2.5 text-destructive">
                        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <div className="space-y-0.5">
                          <p className="font-semibold">Byte hit an error ({runError.code})</p>
                          <p className="text-ab-body">{runError.message}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {runError.prompt && canEdit && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void submitPrompt(runError.prompt)}
                          >
                            <RotateCcw aria-hidden="true" />
                            Retry
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={runErrorDismissed}>
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      </div>
      <ThreadOutline
        exchanges={exchanges}
        activeIndex={activeIndex}
        onJump={(i) => scrollToExchange(i, true)}
        layout={layout}
      />
    </div>
  );
}
