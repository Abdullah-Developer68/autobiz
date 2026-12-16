// Left/full chat panel supporting empty mascot state, thread history, and streaming Byte runs.
"use client";

import { useBlueprints, useProject, useThreadMessages, useThreads } from "@autobiz/api-client";
import {
  AlertCircle,
  CalendarDays,
  ChevronsUpDown,
  History,
  MessagesSquare,
  PanelRight,
  PanelRightClose,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  SquarePen,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TopBar } from "@/components/layout";
import { Button, IconButton } from "@/components/ui/button";
import { ByteMascot } from "@/components/ui/byte-mascot";
import { Skeleton } from "@/components/ui/skeleton";
import { formatShortTimestamp } from "@/lib/format";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useLiveBlueprint } from "@/stores/blueprint";
import {
  useActiveThreadId,
  useChatActions,
  useOptimisticUserMessage,
  useRunError,
  useRunStatus,
  useStreamingReply,
} from "@/stores/chat";
import { useBuilderPanelMode, useLayoutActions, useSidebarOpen } from "@/stores/layout";
import { useActiveProjectId } from "@/stores/project";
import { ChatComposer } from "./chat-composer";
import { StepTimeline } from "./step-timeline";

const STARTER_PROMPTS = [
  {
    label: "Online store for my bakery",
    prompt:
      "Build an online bakery store with daily bake inventory, morning pickup slots, and a kitchen order dashboard.",
    Icon: ShoppingBag,
  },
  {
    label: "Booking site for my salon",
    prompt:
      "Create a salon appointment booking portal with stylist calendars, service pricing, and SMS reminders.",
    Icon: CalendarDays,
  },
  {
    label: "SaaS CRM for freelancers",
    prompt:
      "Design a lightweight CRM for independent consultants with client pipelines, invoices, and proposal approvals.",
    Icon: Users,
  },
] as const;

const FOLLOW_UP_CHIPS = [
  "Add gift cards & store credit",
  "Add an admin revenue analytics page",
  "Add customer reviews with moderation",
];

export function ChatPanel() {
  const projectId = useActiveProjectId();
  const activeThreadId = useActiveThreadId();
  const runStatus = useRunStatus();
  const streamingReply = useStreamingReply();
  const optimisticUserMessage = useOptimisticUserMessage();
  const runError = useRunError();
  const panelMode = useBuilderPanelMode();
  const sidebarOpen = useSidebarOpen();
  const liveBlueprint = useLiveBlueprint();

  const { threadSelected, newThreadStarted, promptSuggestionPicked, runErrorDismissed } =
    useChatActions();
  const { builderPanelModeChanged } = useLayoutActions();
  const { canEdit } = useActiveWorkspace();
  const { submitPrompt, isRunning } = useAgentRunner();

  const [threadMenuOpen, setThreadMenuOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const projectQuery = useProject(projectId);
  const threadsQuery = useThreads(projectId);
  const messagesQuery = useThreadMessages(activeThreadId);
  const blueprintsQuery = useBlueprints(projectId);

  const threads = threadsQuery.data?.threads ?? [];
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;
  const messages = messagesQuery.data?.messages ?? [];
  const hasBlueprint = Boolean(
    liveBlueprint ||
    projectQuery.data?.latestBlueprint ||
    (blueprintsQuery.data?.blueprints.length ?? 0) > 0,
  );

  const isEmptyState =
    messages.length === 0 && !optimisticUserMessage && runStatus === "idle" && !streamingReply;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, streamingReply, runStatus, optimisticUserMessage]);

  const showFullCenteredEmpty = isEmptyState && !hasBlueprint;
  const isSplitWithBlueprint = panelMode === "split" && hasBlueprint;

  return (
    <section
      aria-label="Chat with Byte"
      className={cn(
        "flex h-full flex-col bg-ab-bg",
        isSplitWithBlueprint
          ? "w-full border-r border-ab-line lg:w-[388px] xl:w-[408px] shrink-0"
          : "w-full flex-1",
      )}
    >
      {/* Chat header: TopBar carries the compact rail (inline pill in chat-only, floating button in split) */}
      <TopBar
        rail={panelMode === "chat-only" || !hasBlueprint ? "inline" : "floating"}
        className={cn(
          "gap-2 px-3.5",
          !sidebarOpen && (panelMode === "chat-only" || !hasBlueprint ? "pl-3" : "pl-14"),
        )}
        left={
          <div className="relative min-w-0">
            <button
              type="button"
              onClick={() => setThreadMenuOpen((v) => !v)}
              aria-label="Switch chat thread"
              className="flex h-9 max-w-[280px] items-center gap-2 rounded-[10px] px-2.5 text-sm font-medium text-ab-ink transition-colors hover:bg-ab-soft"
            >
              <MessagesSquare className="size-4 shrink-0 text-ab-muted" aria-hidden="true" />
              <span className="truncate">
                {activeThread?.title ?? projectQuery.data?.project.name ?? "New chat"}
              </span>
              <ChevronsUpDown className="size-3.5 shrink-0 text-ab-gray" aria-hidden="true" />
            </button>

            {threadMenuOpen && (
              <div className="absolute left-0 top-11 z-40 w-[260px] rounded-[14px] border border-ab-line bg-ab-surface p-1.5 shadow-2xl">
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ab-gray">
                  Threads ({threads.length})
                </p>
                <div className="max-h-[220px] space-y-0.5 overflow-y-auto">
                  {threads.map((thread) => (
                    <button
                      key={thread.id}
                      type="button"
                      onClick={() => {
                        threadSelected(thread.id);
                        setThreadMenuOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-[9px] px-2.5 py-2 text-left text-xs transition-colors",
                        thread.id === activeThreadId
                          ? "bg-ab-soft font-medium text-ab-ink"
                          : "text-ab-body hover:bg-ab-soft/60",
                      )}
                    >
                      <span className="truncate">{thread.title}</span>
                    </button>
                  ))}
                  {threads.length === 0 && (
                    <p className="px-2.5 py-2 text-xs text-ab-muted">No threads yet.</p>
                  )}
                </div>
                {canEdit && (
                  <div className="mt-1 border-t border-ab-line pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        newThreadStarted();
                        setThreadMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-[9px] px-2.5 py-2 text-xs font-medium text-ab-accent hover:bg-ab-soft"
                    >
                      <SquarePen className="size-3.5" aria-hidden="true" />
                      <span>Start new thread</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        }
        right={
          <>
            <IconButton
              label="Thread history"
              tone="plain"
              onClick={() => setThreadMenuOpen((v) => !v)}
            >
              <History aria-hidden="true" />
            </IconButton>
            {canEdit && (
              <IconButton
                label="New chat thread"
                title="New chat thread"
                onClick={newThreadStarted}
              >
                <SquarePen aria-hidden="true" />
              </IconButton>
            )}
            {hasBlueprint && (
              <IconButton
                label={panelMode === "split" ? "Expand chat only" : "Show blueprint panel"}
                title={panelMode === "split" ? "Chat only" : "Show blueprint"}
                size={panelMode === "split" ? "sm" : "md"}
                tone={panelMode === "split" ? "ring" : "raised"}
                className="hidden lg:inline-flex"
                onClick={() =>
                  builderPanelModeChanged(panelMode === "split" ? "chat-only" : "split")
                }
              >
                {panelMode === "split" ? (
                  <PanelRightClose aria-hidden="true" />
                ) : (
                  <PanelRight aria-hidden="true" />
                )}
              </IconButton>
            )}
          </>
        }
      />

      {/* Empty mascot hero matching builder-new-chat-empty.png & builder-new-chat-typing.png */}
      {showFullCenteredEmpty ? (
        <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-10">
          <div className="flex w-full max-w-[680px] flex-col items-center gap-6">
            <div className="rounded-[18px] border border-ab-line bg-ab-surface px-5 py-2.5 text-lg font-semibold tracking-tight text-ab-ink shadow-md">
              Let&apos;s build your app!
            </div>

            <ByteMascot size="lg" />

            <p className="max-w-md text-center text-sm leading-relaxed text-ab-muted">
              Tell Byte what you sell and who it&apos;s for. We&apos;ll design a structured Next.js,
              Convex, and Clerk blueprint ready for your review.
            </p>

            <ChatComposer />

            <div className="flex flex-wrap items-center justify-center gap-2">
              {STARTER_PROMPTS.map(({ label, prompt, Icon }) => (
                <button
                  key={label}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => promptSuggestionPicked(prompt)}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-ab-line bg-ab-surface px-3.5 text-xs text-ab-body transition-colors hover:border-ab-border-strong hover:bg-ab-raised hover:text-ab-ink disabled:opacity-50"
                >
                  <Icon className="size-3.5 text-ab-muted" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Scrollable message transcript */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-5">
            <div
              className={cn(
                "mx-auto flex flex-col gap-5",
                !isSplitWithBlueprint ? "max-w-[740px]" : "max-w-full",
              )}
            >
              {messagesQuery.isLoading && activeThreadId ? (
                <div className="space-y-4">
                  <Skeleton className="ml-auto h-16 w-3/4 rounded-[18px]" />
                  <Skeleton className="h-24 w-4/5 rounded-[18px]" />
                </div>
              ) : (
                <>
                  {messages.map((message) => {
                    if (message.role === "user") {
                      return (
                        <div key={message.id} className="flex flex-col items-end gap-1">
                          <span className="text-[11px] text-ab-gray">
                            {formatShortTimestamp(message.createdAt)}
                          </span>
                          <div className="max-w-[88%] rounded-[18px] border border-ab-line bg-ab-soft px-4 py-3 text-sm leading-relaxed text-ab-ink">
                            {message.content}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={message.id} className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <ByteMascot size="sm" />
                          <span className="text-xs font-medium text-ab-muted">Byte</span>
                          <span className="text-[11px] text-ab-gray">
                            {formatShortTimestamp(message.createdAt)}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ab-body">
                          {message.content}
                        </p>
                      </div>
                    );
                  })}

                  {/* Optimistic user message while run is in progress */}
                  {optimisticUserMessage &&
                    !messages.some((m) => m.content === optimisticUserMessage.content) && (
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-[11px] text-ab-gray">Just now</span>
                        <div className="max-w-[88%] rounded-[18px] border border-ab-line bg-ab-soft px-4 py-3 text-sm leading-relaxed text-ab-ink">
                          {optimisticUserMessage.content}
                        </div>
                      </div>
                    )}

                  {/* Active or just-completed run step timeline + streamed reply */}
                  {(runStatus === "running" || streamingReply) && (
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-2">
                        <ByteMascot size="sm" />
                        <span className="text-xs font-medium text-ab-muted">
                          {runStatus === "running" ? "Byte is working..." : "Byte"}
                        </span>
                      </div>

                      <StepTimeline />

                      {streamingReply && (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ab-body">
                          {streamingReply}
                          {runStatus === "running" && (
                            <span
                              aria-hidden="true"
                              className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-ab-accent align-middle"
                            />
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Run failure banner with Retry button */}
                  {runError && (
                    <div
                      role="alert"
                      className="flex flex-col gap-3 rounded-[16px] border border-destructive/40 bg-destructive/10 p-4 text-xs"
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
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => void submitPrompt(runError.prompt)}
                          >
                            <RotateCcw className="size-3.5" aria-hidden="true" />
                            <span>Retry</span>
                          </Button>
                        )}
                        <Button type="button" size="sm" variant="ghost" onClick={runErrorDismissed}>
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Empty state inside split view when user clicks New Thread on an existing project */}
                  {isEmptyState && hasBlueprint && (
                    <div className="flex flex-col items-center gap-3 py-10 text-center">
                      <ByteMascot size="md" />
                      <p className="text-sm font-medium text-ab-ink">New conversation with Byte</p>
                      <p className="max-w-xs text-xs text-ab-muted">
                        Ask Byte to revise pages, add tables, or tighten roles to produce a new
                        blueprint version.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Docked bottom composer + quick suggestions */}
          <div className="shrink-0 border-t border-ab-line bg-ab-bg px-4 pb-4 pt-3">
            <div
              className={cn(
                "mx-auto space-y-2.5",
                !isSplitWithBlueprint ? "max-w-[740px]" : "max-w-full",
              )}
            >
              {canEdit && !isRunning && (
                <div className="flex flex-wrap gap-1.5">
                  {FOLLOW_UP_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => promptSuggestionPicked(chip)}
                      className="inline-flex h-7 items-center gap-1.5 rounded-full border border-ab-line bg-ab-surface px-2.5 text-[11px] text-ab-muted transition-colors hover:border-ab-border-strong hover:text-ab-ink"
                    >
                      <Sparkles className="size-3 text-ab-accent" aria-hidden="true" />
                      <span>{chip}</span>
                    </button>
                  ))}
                </div>
              )}

              <ChatComposer />
            </div>
          </div>
        </>
      )}
    </section>
  );
}
