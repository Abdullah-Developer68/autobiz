// Collapsible activity lines under the assistant header: chevron, icon, label and a mono detail.
"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { ToolStepLine } from "@/types/chat";
import { CHAT_ICONS } from "./chat-icons";

function ToolStepRow({ line }: { line: ToolStepLine }) {
  const [open, setOpen] = useState(false);
  const Icon = CHAT_ICONS[line.icon];
  const expandable = Boolean(line.more?.length);
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        aria-expanded={expandable ? open : undefined}
        disabled={!expandable}
        onClick={() => setOpen((v) => !v)}
        className="group flex w-fit max-w-full items-center gap-2 text-left disabled:cursor-default"
      >
        <ChevronRight
          className={cn(
            "size-[13px] shrink-0 text-ab-gray transition-transform",
            open && "rotate-90",
          )}
          aria-hidden="true"
        />
        <Icon className="size-[13px] shrink-0 text-ab-muted" aria-hidden="true" />
        <span className="truncate text-[12px] text-ab-muted group-enabled:group-hover:text-ab-ink">
          {line.label}
        </span>
        {line.detail && (
          <span className="shrink-0 font-mono text-[12px] text-ab-gray">{line.detail}</span>
        )}
      </button>
      {open &&
        line.more?.map((text) => (
          <p key={text} className="pl-[42px] text-[12px] leading-[18px] text-ab-gray">
            {text}
          </p>
        ))}
    </div>
  );
}

export function ToolStepLines({ lines }: { lines: ReadonlyArray<ToolStepLine> }) {
  if (lines.length === 0) return null;
  return (
    <div className="flex flex-col gap-2.5">
      {lines.map((line) => (
        <ToolStepRow key={line.id} line={line} />
      ))}
    </div>
  );
}
