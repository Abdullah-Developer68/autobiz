// Chat header: thread title opening the project picker, thread history, new chat, and the
// floating "open preview" pill when the chat fills the screen.
"use client";

import { useProject, useThreads } from "@autobiz/api-client";
import { ChevronsUpDown, History, MessagesSquare, PanelRightOpen, SquarePen } from "lucide-react";
import { useState } from "react";
import { TopBar } from "@/components/layout";
import { ProjectPickerList } from "@/components/project/project-picker";
import { IconButton } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip } from "@/components/ui/tooltip";
import { formatShortTimestamp } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useNewThread } from "@/lib/use-new-thread";
import { cn } from "@/lib/utils";
import { useActiveThreadId, useChatActions, useRunStatus } from "@/stores/chat";
import { useLayoutActions } from "@/stores/layout";
import { useActiveProjectId } from "@/stores/project";

export function ChatHeader({ layout }: { layout: "full" | "split" }) {
  const projectId = useActiveProjectId();
  const activeThreadId = useActiveThreadId();
  const runStatus = useRunStatus();
  const { threadSelected } = useChatActions();
  const { startNewThread, disabled: newThreadDisabled } = useNewThread(projectId);
  const { canEdit } = useActiveWorkspace();
  const [pickerOpen, setPickerOpen] = useState(false);

  const projectQuery = useProject(projectId ?? undefined);
  const threadsQuery = useThreads(projectId ?? undefined);
  const threads = threadsQuery.data?.threads ?? [];
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;
  const title = activeThread?.title ?? (activeThreadId ? projectQuery.data?.project.name : null);
  const isRunning = runStatus === "running";

  return (
    <TopBar
      collapsedControlsVariant={layout === "split" ? "compact" : "horizontal"}
      className={cn("gap-2", layout === "split" ? "px-3.5 sm:px-3.5" : "pr-[62px] sm:pr-[62px]")}
      left={
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Switch project"
              className="flex h-9 min-w-0 items-center gap-2 rounded-[10px] px-2.5 transition-colors hover:bg-ab-soft data-[state=open]:bg-ab-soft"
            >
              <MessagesSquare className="size-4 shrink-0 text-ab-muted" aria-hidden="true" />
              <span className="truncate text-[14px] font-medium text-ab-ink">
                {title ?? "New chat"}
              </span>
              <ChevronsUpDown className="size-3.5 shrink-0 text-ab-gray" aria-hidden="true" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" sideOffset={4} className="w-[316px]">
            <ProjectPickerList onDone={() => setPickerOpen(false)} />
          </PopoverContent>
        </Popover>
      }
      right={
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <Tooltip content="Chat history">
              <DropdownMenuTrigger asChild>
                <IconButton label="Chat history" tone="plain" disabled={!projectId}>
                  <History aria-hidden="true" />
                </IconButton>
              </DropdownMenuTrigger>
            </Tooltip>
            <DropdownMenuContent align="end" className="w-[280px]">
              <DropdownMenuLabel>Chats in this project</DropdownMenuLabel>
              {threads.length === 0 && (
                <p className="px-2.5 py-2 text-[12px] text-ab-muted">No chats yet.</p>
              )}
              <div className="max-h-[300px] overflow-y-auto">
                {threads.map((thread) => (
                  <DropdownMenuItem
                    key={thread.id}
                    checked={thread.id === activeThreadId}
                    disabled={isRunning}
                    description={formatShortTimestamp(thread.createdAt)}
                    onSelect={() => threadSelected(thread.id)}
                  >
                    {thread.title}
                  </DropdownMenuItem>
                ))}
              </div>
              {canEdit && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    icon={<SquarePen aria-hidden="true" />}
                    disabled={newThreadDisabled}
                    onSelect={() => void startNewThread()}
                  >
                    New chat
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip content="New chat">
            <IconButton
              label="New chat"
              disabled={newThreadDisabled}
              onClick={() => void startNewThread()}
            >
              <SquarePen aria-hidden="true" />
            </IconButton>
          </Tooltip>
        </div>
      }
    />
  );
}

// Floating pill at the top-right of a full-width chat that brings the preview panel back
export function PreviewExpandPill() {
  const { builderPanelModeChanged } = useLayoutActions();
  return (
    <div className="absolute right-3 top-[13px] z-[2] flex rounded-full border border-ab-ring bg-ab-surface p-[2px] [filter:drop-shadow(0_4px_7px_#00000066)]">
      <Tooltip content="Open preview" side="left">
        <button
          type="button"
          aria-label="Open preview"
          onClick={() => builderPanelModeChanged("split")}
          className="flex size-[30px] items-center justify-center rounded-full text-ab-ink transition-colors hover:bg-ab-soft"
        >
          <PanelRightOpen className="size-4" aria-hidden="true" />
        </button>
      </Tooltip>
    </div>
  );
}
