// Compact sidebar: the mode rail shown when the sidebar is collapsed.
// "inline" = horizontal pill inside full-width top bars (ui_chatonly, ui_newchat, ui_storyboard, ui_mkthub).
// "floating" = single round current-mode button that grows into a vertical pill on hover (ui_builder, ui_fchover).
"use client";

import { ChevronsRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAppMode } from "@/lib/use-app-mode";
import { cn } from "@/lib/utils";
import { useLayoutActions } from "@/stores/layout";
import type { AppMode } from "@/types/layout";
import { MODE_META, MODE_ORDER } from "./mode-icons";

const PILL =
  "flex rounded-full border border-ab-ring bg-ab-surface p-[3px] drop-shadow-[0_4px_7px_#00000066]";

function ModeButton({ mode, selected, href }: { mode: AppMode; selected: boolean; href: string }) {
  const { label, Icon } = MODE_META[mode];
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "flex size-[30px] shrink-0 items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
        selected
          ? "border-ab-border-strong bg-ab-soft text-ab-ink"
          : "border-transparent text-ab-gray hover:text-ab-ink",
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
    </Link>
  );
}

function OpenSidebarButton() {
  const { sidebarRequested } = useLayoutActions();
  return (
    <button
      type="button"
      onClick={sidebarRequested}
      aria-label="Open sidebar"
      className="flex size-[30px] shrink-0 items-center justify-center rounded-full text-ab-gray transition-colors outline-none hover:text-ab-ink focus-visible:ring-2 focus-visible:ring-ab-blue/60"
    >
      <ChevronsRight className="size-4" aria-hidden="true" />
    </button>
  );
}

export function ModeRail({
  variant = "inline",
  className,
}: {
  variant?: "inline" | "floating";
  className?: string;
}) {
  const { mode, hrefs } = useAppMode();
  const [expanded, setExpanded] = useState(false);

  if (variant === "inline") {
    return (
      <nav
        aria-label="Modes"
        className={cn(PILL, "shrink-0 flex-row items-center gap-0.5", className)}
      >
        {MODE_ORDER.map((m) => (
          <ModeButton key={m} mode={m} selected={m === mode} href={hrefs[m]} />
        ))}
        <span className="h-4 w-px bg-ab-line" aria-hidden="true" />
        <OpenSidebarButton />
      </nav>
    );
  }

  // Current mode first, then the others in their usual order
  const others = MODE_ORDER.filter((m) => m !== mode);

  return (
    <nav
      aria-label="Modes"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setExpanded(false);
      }}
      className={cn(PILL, "absolute left-3 top-3 z-30 flex-col items-center", className)}
    >
      <ModeButton mode={mode} selected href={hrefs[mode]} />
      <div
        className={cn(
          "flex flex-col items-center gap-0.5 overflow-hidden transition-[max-height,opacity] duration-150",
          expanded ? "max-h-[120px] pt-0.5 opacity-100" : "pointer-events-none max-h-0 opacity-0",
        )}
      >
        {others.map((m) => (
          <ModeButton key={m} mode={m} selected={false} href={hrefs[m]} />
        ))}
        <span className="h-px w-4 bg-ab-line" aria-hidden="true" />
        <OpenSidebarButton />
      </div>
    </nav>
  );
}
