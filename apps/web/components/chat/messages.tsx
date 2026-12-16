// Transcript rows: the user bubble (right, with attachment chips) and the assistant block
// (avatar header, tool lines, reply text, progress / fix cards, follow-up chips).
"use client";

import { FileSpreadsheet } from "lucide-react";
import { Chip, TagChip } from "@/components/ui/chip";
import { MascotAvatar } from "@/components/ui/avatar";
import { useSampleMessageExtras } from "@/lib/sample/builder";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import {
  useChatActions,
  useLastRunId,
  useRunStatus,
  useStreamingReply,
} from "@/stores/chat";
import type { SuggestionChip } from "@/types/chat";
import { CHAT_ICONS } from "./chat-icons";
import { FixCard } from "./fix-card";
import { ProgressCard } from "./progress-card";
import { RunProgressCard, RunTimer, RunToolLines } from "./run-progress";
import { ToolStepLines } from "./tool-step-lines";
import { useChatMessage } from "./use-chat-message";

// Follow-ups under the last reply of a real thread
const DEFAULT_FOLLOW_UPS: ReadonlyArray<SuggestionChip> = [
  { label: "Add customer accounts", icon: "sparkles", prompt: "Add customer accounts with order history" },
  { label: "Send order alerts", icon: "bell", prompt: "Send customers an SMS when their order is ready" },
];

function UserBubble({ content, attachments }: { content: string; attachments?: ReadonlyArray<string> }) {
  return (
    <div className="flex w-full flex-col items-end gap-1.5">
      <div className="max-w-[300px] whitespace-pre-wrap break-words rounded-[20px] border border-ab-line bg-ab-soft px-4 py-3 text-[14px] leading-[21px] text-ab-ink">
        {content}
      </div>
      {attachments?.map((name) => (
        <TagChip
          key={name}
          icon={<FileSpreadsheet className="text-ab-success" aria-hidden="true" />}
          className="px-2 py-1"
        >
          {name}
        </TagChip>
      ))}
    </div>
  );
}

export function UserMessage({ messageId }: { messageId: string }) {
  const message = useChatMessage(messageId);
  const extras = useSampleMessageExtras(messageId);
  if (!message) return null;
  return <UserBubble content={message.content} attachments={extras?.attachments} />;
}

// Optimistic bubble while the run request is in flight
export function PendingUserMessage({ content }: { content: string }) {
  return <UserBubble content={content} />;
}

function FollowUpChips({ chips }: { chips: ReadonlyArray<SuggestionChip> }) {
  const { promptSuggestionPicked } = useChatActions();
  const { canEdit } = useActiveWorkspace();
  if (!canEdit) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((chip) => {
        const Icon = CHAT_ICONS[chip.icon];
        return (
          <Chip
            key={chip.label}
            icon={<Icon className="text-ab-muted" aria-hidden="true" />}
            onClick={() => promptSuggestionPicked(chip.prompt)}
            className="h-[27px]"
          >
            {chip.label}
          </Chip>
        );
      })}
    </div>
  );
}

function AssistantHeader({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <MascotAvatar mascot="bizzy" size={20} />
      {children}
    </div>
  );
}

function ReplyText({ text, streaming }: { text: string; streaming?: boolean }) {
  return (
    <p className="whitespace-pre-wrap text-[14px] leading-[22px] text-ab-body">
      {text}
      {streaming && (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-ab-accent align-middle"
        />
      )}
    </p>
  );
}

export function AssistantMessage({ messageId, isLast }: { messageId: string; isLast: boolean }) {
  const message = useChatMessage(messageId);
  const extras = useSampleMessageExtras(messageId);
  const lastRunId = useLastRunId();
  const runStatus = useRunStatus();
  if (!message) return null;

  // The reply of the run that just streamed keeps its progress card
  const isLastRun = Boolean(lastRunId && message.runId === lastRunId);
  const chips = extras?.suggestions ?? (isLastRun || isLast ? DEFAULT_FOLLOW_UPS : undefined);

  return (
    <div className="flex w-full flex-col gap-2.5">
      <AssistantHeader>
        {extras?.workingSeconds !== undefined && (
          <span className="text-[13px] font-medium text-ab-gray">
            Working for {extras.workingSeconds}s
          </span>
        )}
        {isLastRun && <RunTimer />}
      </AssistantHeader>
      {extras?.toolSteps && <ToolStepLines lines={extras.toolSteps} />}
      {isLastRun && <RunToolLines />}
      <ReplyText text={message.content} />
      {extras?.progress && (
        <ProgressCard
          kind={extras.progress.kind}
          title={extras.progress.title}
          rows={extras.progress.rows}
        />
      )}
      {extras?.fix && <FixCard fix={extras.fix} />}
      {isLastRun && <RunProgressCard />}
      {isLast && runStatus !== "running" && chips && <FollowUpChips chips={chips} />}
    </div>
  );
}

// Reply of the running agent before it is saved: timer, tool lines, streamed tokens, progress card
export function LiveAssistantMessage() {
  const streamingReply = useStreamingReply();
  const runStatus = useRunStatus();
  return (
    <div className="flex w-full flex-col gap-2.5">
      <AssistantHeader>
        <RunTimer />
      </AssistantHeader>
      <RunToolLines />
      {streamingReply && <ReplyText text={streamingReply} streaming={runStatus === "running"} />}
      <RunProgressCard />
    </div>
  );
}
