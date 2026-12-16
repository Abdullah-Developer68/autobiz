// New chat hero (ui_newchat / ui_typing): "Let's make some money!" speech bubble over the round Bizzy
// mascot, subtitle, the big composer and three starter chips that fill the composer.
"use client";

import { CalendarCheck, Megaphone, Store } from "lucide-react";
import { MascotAvatar } from "@/components/ui/avatar";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useChatActions } from "@/stores/chat";
import { ChatComposer } from "./chat-composer";

const STARTERS = [
  {
    label: "Online store for my bakery",
    Icon: Store,
    prompt:
      "Build an online bakery store for Crumb & Co. with daily bake inventory, morning pickup slots, and local delivery checkout.",
  },
  {
    label: "Booking site for my salon",
    Icon: CalendarCheck,
    prompt:
      "Build a booking site for my hair salon with stylist calendars, service prices and SMS reminders.",
  },
  {
    label: "Launch ads for a new product",
    Icon: Megaphone,
    prompt:
      "Launch my new product: a landing page, a short promo video and ads for Instagram and TikTok.",
  },
] as const;

export function ChatEmptyState({ layout }: { layout: "full" | "split" }) {
  const { promptSuggestionPicked } = useChatActions();
  const { canEdit } = useActiveWorkspace();

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-6 pb-[60px] pt-6">
      <div className="flex w-full flex-col items-center gap-5">
        <div className="flex flex-col items-center gap-2.5">
          <div className="flex flex-col items-center">
            <div
              className={cn(
                "rounded-[18px] border border-ab-ring bg-ab-soft font-bold text-ab-ink",
                layout === "full" ? "px-[22px] py-3.5 text-[24px]" : "px-4 py-2.5 text-[18px]",
              )}
            >
              Let&apos;s make some money!
            </div>
            {/* Bubble tail pointing at the mascot */}
            <svg width="20" height="10" viewBox="0 0 20 10" className="-mt-px" aria-hidden="true">
              <path d="M0 0 L10 10 L20 0 Z" fill="var(--ab-soft)" />
              <path d="M0 0.5 L10 10 L20 0.5" fill="none" stroke="var(--ab-ring)" strokeWidth="1" />
            </svg>
          </div>
          <MascotAvatar mascot="bizzy" size={layout === "full" ? 168 : 120} priority />
        </div>

        <p className="w-full max-w-[420px] text-center text-[14px] leading-[21px] text-ab-gray">
          Tell Bizzy what you sell and who it&apos;s for. We&apos;ll build the app, the video and the
          ads.
        </p>

        <div className="flex w-full max-w-[720px] flex-col gap-3 pt-2">
          <ChatComposer variant="hero" />
          <div className="flex flex-wrap justify-center gap-2">
            {STARTERS.map(({ label, Icon, prompt }) => (
              <button
                key={label}
                type="button"
                disabled={!canEdit}
                onClick={() => promptSuggestionPicked(prompt)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-ab-line px-3 text-[13px] text-ab-muted transition-colors hover:border-ab-border-strong hover:text-ab-ink disabled:opacity-50"
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
