// Right 340px Reel AI video director panel: messages, result cards, quick-action chips, insert menu and composer.
"use client";

import {
  ArrowLeftRight,
  ArrowRightToLine,
  ArrowUp,
  AudioLines,
  BetweenVerticalStart,
  Captions,
  ChevronDown,
  Clapperboard,
  Crosshair,
  History,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Replace,
  Undo2,
  X,
} from "lucide-react";
import Image from "next/image";
import { MascotAvatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useModuleToast } from "@/lib/sample/modules";
import {
  CLIP_DURATION_OPTIONS,
  EDITOR_POST_INSERT_MESSAGES,
  EDITOR_PRE_INSERT_MESSAGES,
  EDITOR_QUICK_CHIPS,
  INSERT_PLACEMENT_OPTIONS,
  SAMPLE_CLIP_PROMPT,
  STORYBOARD_MESSAGES,
  STORYBOARD_QUICK_CHIPS,
} from "@/lib/sample/studio";
import { cn } from "@/lib/utils";
import {
  useClipInserted,
  useDurationOption,
  useInsertMenuOpen,
  useInsertPlacement,
  useReelPanelOpen,
  useStudioActions,
  useStudioPromptDraft,
  useStudioViewMode,
} from "@/stores/studio";
import type { InsertPlacementId, ReelQuickChip } from "@/types/studio";

function QuickChipIcon({ icon }: { icon: ReelQuickChip["icon"] }) {
  switch (icon) {
    case "extend":
    case "shorter":
      return <ArrowLeftRight className="size-3.5 text-ab-muted" aria-hidden="true" />;
    case "beat":
    case "playful":
      return <AudioLines className="size-3.5 text-ab-muted" aria-hidden="true" />;
    case "broll":
    case "voiceover":
      return <Clapperboard className="size-3.5 text-ab-muted" aria-hidden="true" />;
    case "captions":
      return <Captions className="size-3.5 text-ab-muted" aria-hidden="true" />;
    case "photos":
      return <ImageIcon className="size-3.5 text-ab-muted" aria-hidden="true" />;
  }
}

function PlacementIcon({ id }: { id: InsertPlacementId }) {
  switch (id) {
    case "playhead":
      return <Crosshair className="size-4" aria-hidden="true" />;
    case "between-2-3":
      return <BetweenVerticalStart className="size-4" aria-hidden="true" />;
    case "replace":
      return <Replace className="size-4" aria-hidden="true" />;
    case "append":
      return <ArrowRightToLine className="size-4" aria-hidden="true" />;
  }
}

export function ReelChatPanel() {
  const open = useReelPanelOpen();
  const viewMode = useStudioViewMode();
  const clipInserted = useClipInserted();
  const insertPlacement = useInsertPlacement();
  const insertMenuOpen = useInsertMenuOpen();
  const durationOption = useDurationOption();
  const promptDraft = useStudioPromptDraft();
  const {
    reelPanelClosed,
    insertPlacementSelected,
    insertMenuOpenChanged,
    durationOptionSelected,
    promptChanged,
    sampleClipInserted,
    sampleClipUndone,
    viewModeChanged,
  } = useStudioActions();
  const moduleToast = useModuleToast();

  if (!open) return null;

  const messages =
    viewMode === "storyboard"
      ? STORYBOARD_MESSAGES
      : clipInserted
        ? EDITOR_POST_INSERT_MESSAGES
        : EDITOR_PRE_INSERT_MESSAGES;

  const quickChips = viewMode === "storyboard" ? STORYBOARD_QUICK_CHIPS : EDITOR_QUICK_CHIPS;
  const activePlacementLabel =
    INSERT_PLACEMENT_OPTIONS.find((item) => item.id === insertPlacement)?.label ?? "At playhead";
  const hasDraft = promptDraft.trim().length > 0;

  const handleSubmit = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (viewMode === "editor" && !clipInserted) {
      sampleClipInserted();
      return;
    }
    if (!hasDraft) return;
    promptChanged("");
    moduleToast("video", "Live Reel AI video generation arrives with Module 9.");
  };

  return (
    <>
      <div
        aria-hidden="true"
        onClick={reelPanelClosed}
        className="fixed inset-0 z-30 bg-ab-scrim xl:hidden"
      />
      <aside
        aria-label="Reel AI video director"
        className="fixed inset-y-0 right-0 z-40 flex w-[min(320px,100vw)] shrink-0 flex-col border-l border-ab-line bg-ab-bg shadow-[-12px_0_40px_#00000099] xl:static xl:z-auto xl:w-[306px] xl:shadow-none 2xl:w-[336px]"
      >
      <header className="flex h-[56px] shrink-0 items-center justify-between border-b border-ab-line px-4">
        <div className="flex items-center gap-2.5">
          <MascotAvatar mascot="reel" size={28} className="bg-white/95 object-cover" />
          <div className="flex flex-col">
            <span className="text-[13px] font-semibold leading-tight text-ab-ink">Reel</span>
            <span className="text-[11px] leading-tight text-ab-gray">AI video director</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <IconButton
            label="Session history"
            tone="plain"
            size="xs"
            onClick={() =>
              moduleToast("video", "Saved Reel prompt history arrives with Module 9.")
            }
          >
            <History className="size-4" aria-hidden="true" />
          </IconButton>
          <IconButton label="Close Reel panel" tone="plain" size="xs" onClick={reelPanelClosed}>
            <X className="size-4" aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4">
        {messages.map((message) => (
          <div key={message.id} className="flex flex-col gap-3">
            {message.role === "user" ? (
              <div className="ml-auto max-w-[252px] rounded-[16px] border border-ab-line bg-ab-soft px-3.5 py-2.5 text-[13px] leading-[1.45] text-ab-ink">
                {message.content}
              </div>
            ) : (
              <p className="text-[13px] leading-[1.5] text-ab-body">{message.content}</p>
            )}

            {message.resultCard && (
              <div className="rounded-[14px] border border-ab-line bg-ab-surface p-3">
                <div className="flex items-center gap-3">
                  <div className="relative size-[44px] shrink-0 overflow-hidden rounded-[8px] bg-ab-soft">
                    <Image
                      src={message.resultCard.thumbnail}
                      alt={message.resultCard.title}
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold leading-tight text-ab-ink">
                      {message.resultCard.title}
                    </p>
                    <p className="mt-1 truncate text-[11px] text-ab-gray tabular-nums">
                      {message.resultCard.meta}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (message.resultCard?.primaryAction === "undo") {
                        sampleClipUndone();
                      } else {
                        viewModeChanged("editor");
                      }
                    }}
                    className="inline-flex h-[26px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-ab-line bg-ab-soft px-2 text-[10.5px] font-medium text-ab-body transition-colors hover:border-ab-border-strong hover:text-ab-ink"
                  >
                    <Undo2 className="size-3 shrink-0 text-ab-muted" aria-hidden="true" />
                    <span>{message.resultCard.primaryAction === "undo" ? "Undo" : "Edit"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      moduleToast("video", "AI clip regeneration arrives with Module 9.")
                    }
                    className="inline-flex h-[26px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-ab-line bg-ab-soft px-2 text-[10.5px] font-medium text-ab-body transition-colors hover:border-ab-border-strong hover:text-ab-ink"
                  >
                    <RefreshCw className="size-3 shrink-0 text-ab-muted" aria-hidden="true" />
                    <span>Regenerate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      moduleToast("video", "Multi-take AI variations arrive with Module 9.")
                    }
                    className="inline-flex h-[26px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-ab-line bg-ab-soft px-2 text-[10.5px] font-medium text-ab-body transition-colors hover:border-ab-border-strong hover:text-ab-ink"
                  >
                    <Layers className="size-3 shrink-0 text-ab-muted" aria-hidden="true" />
                    <span>More takes</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex shrink-0 flex-col gap-2.5 px-3.5 pb-3.5 pt-2">
        <div className="flex flex-wrap gap-1.5">
          {quickChips.map((chip) => (
            <Chip
              key={chip.id}
              size="sm"
              icon={<QuickChipIcon icon={chip.icon} />}
              onClick={() => promptChanged(chip.prompt)}
              className="h-[28px] border-ab-line bg-ab-surface px-2.5 text-[11.5px] text-ab-body hover:text-ab-ink"
            >
              {chip.label}
            </Chip>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-2.5 rounded-[16px] border border-ab-line bg-ab-surface px-3 pb-2.5 pt-3 focus-within:border-ab-border-strong"
        >
          <textarea
            rows={2}
            value={promptDraft}
            onChange={(e) => promptChanged(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Ask Reel to edit or generate..."
            aria-label="Ask Reel to edit or generate"
            className="min-h-[38px] w-full resize-none bg-transparent text-[13px] leading-[1.4] text-ab-ink placeholder:text-ab-gray outline-none"
          />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Use sample clip prompt"
              onClick={() => promptChanged(SAMPLE_CLIP_PROMPT)}
              className="inline-flex size-[28px] shrink-0 items-center justify-center rounded-full border border-ab-line bg-ab-soft text-ab-muted transition-colors hover:border-ab-border-strong hover:text-ab-ink"
            >
              <Plus className="size-3.5" aria-hidden="true" />
            </button>

            <DropdownMenu
              open={insertMenuOpen}
              onOpenChange={insertMenuOpenChanged}
              modal={false}
            >
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-[28px] items-center gap-1 rounded-full border border-ab-line bg-ab-soft px-2.5 text-[12px] text-ab-body transition-colors outline-none hover:border-ab-border-strong hover:text-ab-ink focus-visible:ring-2 focus-visible:ring-ab-blue/60"
                >
                  <span>{activePlacementLabel}</span>
                  <ChevronDown className="size-3 text-ab-gray" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="end"
                alignOffset={-144}
                sideOffset={10}
                className="w-[248px]"
              >
                <DropdownMenuLabel>Insert generated clip</DropdownMenuLabel>
                {INSERT_PLACEMENT_OPTIONS.map((option) => (
                  <DropdownMenuItem
                    key={option.id}
                    icon={<PlacementIcon id={option.id} />}
                    description={option.description}
                    checked={insertPlacement === option.id}
                    onSelect={() => insertPlacementSelected(option.id)}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-[28px] items-center gap-1 rounded-full border border-ab-line bg-ab-soft px-2.5 text-[12px] text-ab-body transition-colors outline-none hover:border-ab-border-strong hover:text-ab-ink focus-visible:ring-2 focus-visible:ring-ab-blue/60"
                >
                  <span>{durationOption}</span>
                  <ChevronDown className="size-3 text-ab-gray" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="end" sideOffset={10} className="min-w-[120px]">
                <DropdownMenuLabel>Clip length</DropdownMenuLabel>
                {CLIP_DURATION_OPTIONS.map((option) => (
                  <DropdownMenuItem
                    key={option}
                    checked={durationOption === option}
                    onSelect={() => durationOptionSelected(option)}
                  >
                    {option}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="submit"
              aria-label="Send prompt to Reel"
              className={cn(
                "ml-auto inline-flex size-[28px] shrink-0 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                hasDraft
                  ? "bg-ab-accent text-[#111111] hover:bg-ab-accent/90"
                  : "bg-ab-raised text-ab-disabled-icon hover:text-ab-muted",
              )}
            >
              <ArrowUp className="size-4 stroke-[2.2]" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </aside>
    </>
  );
}
