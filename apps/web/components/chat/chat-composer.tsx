// Chat composer (ui_newchat / ui_typing / ui_chatonly): auto-growing prompt, "+" attach (uploads at
// once, chips above the text), picked preview element chip, Build mode menu, mic and the round send
// button. The textarea keeps the "Message" label and the button the "Send" name used by the e2e tests.
"use client";

import { useUploadProjectFiles } from "@autobiz/api-client";
import { FILE_MAX_BYTES, FILES_PER_UPLOAD, PROMPT_MAX_LENGTH, UPLOAD_ACCEPT } from "@autobiz/schemas";
import { ArrowUp, ChevronDown, Loader2, Mic, Plus } from "lucide-react";
import {
  useLayoutEffect,
  useRef,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { AttachmentChip, ElementChip } from "@/components/ui/attachment-chip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import {
  useChatActions,
  useComposerAttachments,
  useComposerValue,
  usePickedElement,
} from "@/stores/chat";
import { useActiveProjectId, useProjectActions } from "@/stores/project";
import { useToastActions } from "@/stores/toast";

const SINGLE_LINE = 18;
const MULTI_LINE = 22;
const MAX_HEIGHT = 220;

export function ChatComposer({
  variant = "docked",
  placeholder,
}: {
  // "hero" = centered new-chat composer, "docked" = bottom of the transcript
  variant?: "hero" | "docked";
  placeholder?: string;
}) {
  const value = useComposerValue();
  const projectId = useActiveProjectId();
  const attachments = useComposerAttachments();
  const pickedElement = usePickedElement();
  const {
    composerInputChanged,
    attachmentsUploadStarted,
    attachmentUploaded,
    attachmentUploadFailed,
    attachmentRemoved,
    elementCleared,
  } = useChatActions();
  const uploadMutation = useUploadProjectFiles(projectId ?? "");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { newProjectDialogOpenedWithPrompt } = useProjectActions();
  const { toastPushed } = useToastActions();
  const { canEdit } = useActiveWorkspace();
  const { submitPrompt, isRunning } = useAgentRunner();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasText = value.trim().length > 0;
  const canSend = canEdit && !isRunning && hasText;

  // One line uses the 18px placeholder height, wrapped text uses 22px lines (design text styles)
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.lineHeight = `${MULTI_LINE}px`;
    el.style.height = "auto";
    const multi = el.scrollHeight > MULTI_LINE + 4;
    el.style.lineHeight = `${multi ? MULTI_LINE : SINGLE_LINE}px`;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const send = () => {
    if (!canSend) return;
    // A new chat without a project asks for the project details first, then runs this prompt
    if (!projectId) {
      newProjectDialogOpenedWithPrompt(value.trim());
      return;
    }
    void submitPrompt(value);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    send();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const notYet = (title: string) => toastPushed({ title, variant: "default" });

  // Files upload right away so their text is parsed before the prompt is sent
  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!projectId || picked.length === 0) return;

    const room = FILES_PER_UPLOAD - attachments.length;
    if (room <= 0) {
      toastPushed({ title: `Attach up to ${FILES_PER_UPLOAD} files per message`, variant: "error" });
      return;
    }
    const tooBig = picked.filter((file) => file.size > FILE_MAX_BYTES);
    if (tooBig.length > 0) {
      toastPushed({
        title: "File too large",
        description: `${tooBig.map((f) => f.name).join(", ")} is over 10 MB`,
        variant: "error",
      });
    }
    const files = picked.filter((file) => file.size <= FILE_MAX_BYTES).slice(0, room);
    if (files.length === 0) return;

    const items = files.map((file) => ({
      localId: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      kind: file.type.startsWith("image/") ? ("image" as const) : ("document" as const),
    }));
    attachmentsUploadStarted(items);

    try {
      const result = await uploadMutation.mutateAsync(files);
      items.forEach((item, index) => {
        const saved = result.files[index];
        if (saved) attachmentUploaded(item.localId, saved);
        else attachmentUploadFailed(item.localId);
      });
    } catch (err) {
      items.forEach((item) => attachmentUploadFailed(item.localId));
      toastPushed({
        title: "Upload failed",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  const hasExtras = attachments.length > 0 || Boolean(pickedElement);

  return (
    <form
      onSubmit={handleSubmit}
      onClick={() => textareaRef.current?.focus()}
      className={cn(
        "flex w-full cursor-text flex-col gap-3.5 rounded-[28px] border bg-ab-surface pb-3 pl-[18px] pr-4 pt-4 transition-colors",
        variant === "hero"
          ? hasText
            ? "border-[#474747]"
            : "border-ab-ring"
          : "border-ab-ring focus-within:border-[#474747]",
      )}
    >
      {hasExtras && (
        <div className="-mt-1 flex flex-wrap gap-1.5">
          {pickedElement && (
            <ElementChip tag={pickedElement.tag} text={pickedElement.text} onRemove={elementCleared} />
          )}
          {attachments.map((item) => (
            <AttachmentChip
              key={item.localId}
              name={item.name}
              kind={item.kind}
              uploading={item.status === "uploading"}
              onRemove={() => attachmentRemoved(item.localId)}
            />
          ))}
        </div>
      )}

      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => composerInputChanged(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={1}
        maxLength={PROMPT_MAX_LENGTH}
        disabled={!canEdit || isRunning}
        aria-label="Message"
        placeholder={
          !canEdit
            ? "Viewers can read threads and blueprints but cannot run Byte."
            : (placeholder ?? "Describe your business or the app you want...")
        }
        className="block w-full resize-none overflow-y-auto bg-transparent p-0 text-[15px] text-ab-ink outline-none placeholder:text-ab-gray disabled:cursor-not-allowed disabled:opacity-60"
        style={{ height: SINGLE_LINE, lineHeight: `${SINGLE_LINE}px` }}
      />

      <div className="flex w-full items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={UPLOAD_ACCEPT}
          onChange={(e) => void handleFiles(e)}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
        <button
          type="button"
          aria-label="Attach a file"
          disabled={!canEdit || isRunning}
          title={projectId ? "Attach PDF, DOCX, TXT, MD, CSV, JSON or images (10 MB)" : undefined}
          onClick={(e) => {
            e.stopPropagation();
            if (!projectId) {
              notYet("Create the project first, then attach files");
              return;
            }
            fileInputRef.current?.click();
          }}
          className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-full border border-ab-ring text-ab-ink transition-colors hover:bg-ab-soft disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
        <span className="flex-1" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Mode: Build"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-ab-ring px-3 text-[14px] font-medium text-ab-ink transition-colors hover:bg-ab-soft data-[state=open]:bg-ab-soft"
            >
              Build
              <ChevronDown className="size-3.5 text-ab-muted" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" side="top" className="w-[248px]">
            <DropdownMenuItem checked description="Plan the app, then build and edit the live site">
              Build
            </DropdownMenuItem>
            <DropdownMenuItem disabled description="Ask questions without changing anything">
              Chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <button
          type="button"
          aria-label="Voice input"
          onClick={(e) => {
            e.stopPropagation();
            notYet("Voice input is not available yet");
          }}
          className="inline-flex size-[34px] shrink-0 items-center justify-center rounded-full text-ab-ink transition-colors hover:bg-ab-soft"
        >
          <Mic className="size-4" aria-hidden="true" />
        </button>

        <button
          type="submit"
          aria-label="Send"
          disabled={!canSend}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "inline-flex size-[34px] shrink-0 items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
            canSend
              ? "border-transparent bg-ab-accent text-[#111111] hover:bg-ab-accent/90"
              : "cursor-not-allowed border-ab-border-strong bg-ab-disabled text-ab-disabled-icon",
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
