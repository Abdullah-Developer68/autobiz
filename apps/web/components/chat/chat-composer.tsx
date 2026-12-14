// Chat prompt composer with exact "Send" accessible name and keyboard submit support.
"use client";

import { PROMPT_MAX_LENGTH } from "@autobiz/schemas";
import { ArrowUp, Loader2, Sparkles } from "lucide-react";
import type { FormEvent, KeyboardEvent } from "react";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useChatActions, useComposerValue } from "@/stores/chat";

export function ChatComposer() {
  const value = useComposerValue();
  const { composerInputChanged } = useChatActions();
  const { canEdit } = useActiveWorkspace();
  const { submitPrompt, isRunning } = useAgentRunner();

  const canSend = canEdit && !isRunning && value.trim().length > 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    void submitPrompt(value);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        void submitPrompt(value);
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-[24px] border border-ab-line bg-ab-surface p-3.5 transition-colors focus-within:border-ab-border-strong"
    >
      <textarea
        value={value}
        onChange={(e) => composerInputChanged(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={2}
        maxLength={PROMPT_MAX_LENGTH}
        disabled={!canEdit || isRunning}
        aria-label="Message"
        placeholder={
          !canEdit
            ? "Viewers can inspect threads and blueprints but cannot run Byte."
            : "Describe your business or ask Byte to refine your blueprint..."
        }
        className="w-full resize-none bg-transparent text-sm leading-relaxed text-ab-ink placeholder:text-ab-gray focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      />

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ab-line bg-ab-soft px-2.5 py-1 text-xs font-medium text-ab-body">
          <Sparkles className="size-3 text-ab-accent" aria-hidden="true" />
          <span>Blueprint</span>
        </span>

        <button
          type="submit"
          aria-label="Send"
          disabled={!canSend}
          className={cn(
            "inline-flex size-9 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ab-blue",
            canSend
              ? "bg-ab-accent text-ab-on-ink hover:bg-ab-accent/90 cursor-pointer"
              : "bg-ab-disabled text-ab-disabled-icon cursor-not-allowed",
          )}
        >
          {isRunning ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowUp className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </form>
  );
}
