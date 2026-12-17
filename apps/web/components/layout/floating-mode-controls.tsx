// Collapsed-sidebar floating mode controls: horizontal pill on full-width top bars
// (ui_navtop, ui_video, ui_mkthub) and compact single-icon pill that expands vertically on
// hover/focus in the split Builder header (ui_builder -> ui_fchover).
"use client";

import { ChevronsRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import { useAppMode } from "@/lib/use-app-mode";
import { cn } from "@/lib/utils";
import { useLayoutActions } from "@/stores/layout";
import { MODE_META, MODE_ORDER } from "./mode-icons";

type FloatingModeControlsProps = {
  variant?: "horizontal" | "compact";
  className?: string;
};

export function FloatingModeControls({
  variant = "horizontal",
  className,
}: FloatingModeControlsProps) {
  const { mode, hrefs } = useAppMode();
  const { sidebarExpanded } = useLayoutActions();
  const [expanded, setExpanded] = useState(false);

  if (variant === "compact") {
    const activeMeta = MODE_META[mode];
    const ActiveIcon = activeMeta.Icon;

    return (
      <div
        className={cn("relative hidden size-[36px] shrink-0 lg:block", className)}
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        onFocus={() => setExpanded(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(false);
        }}
      >
        <div
          className={cn(
            "absolute left-0 top-0 z-30 flex flex-col items-center gap-[2px] rounded-full border border-ab-ring bg-ab-surface p-[2px] [filter:drop-shadow(0_4px_7px_#00000066)]",
          )}
        >
          {!expanded ? (
            <button
              type="button"
              aria-label={`${activeMeta.label} mode — open navigation controls`}
              aria-expanded={false}
              onClick={() => setExpanded(true)}
              className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-ab-border-strong bg-ab-soft text-ab-ink transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60"
            >
              <ActiveIcon className="size-4" aria-hidden="true" />
            </button>
          ) : (
            <>
              <nav aria-label="Modes" className="flex flex-col items-center gap-[2px]">
                {MODE_ORDER.map((m) => {
                  const { label, Icon } = MODE_META[m];
                  const selected = m === mode;
                  return (
                    <Tooltip key={m} content={label} side="right" sideOffset={10}>
                      <Link
                        href={hrefs[m]}
                        onClick={() => setExpanded(false)}
                        aria-label={label}
                        aria-current={selected ? "page" : undefined}
                        className={cn(
                          "flex size-[30px] shrink-0 items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                          selected
                            ? "border-ab-border-strong bg-ab-soft text-ab-ink"
                            : "border-transparent text-ab-gray hover:bg-ab-soft/60 hover:text-ab-ink",
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </Link>
                    </Tooltip>
                  );
                })}
              </nav>
              <span aria-hidden="true" className="my-0.5 h-px w-4 shrink-0 bg-ab-line" />
              <Tooltip content="Open sidebar" side="right" sideOffset={10}>
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(false);
                    sidebarExpanded();
                  }}
                  aria-label="Open sidebar"
                  className="flex size-[30px] shrink-0 items-center justify-center rounded-full text-ab-gray transition-colors outline-none hover:bg-ab-soft/60 hover:text-ab-ink focus-visible:ring-2 focus-visible:ring-ab-blue/60"
                >
                  <ChevronsRight className="size-4" aria-hidden="true" />
                </button>
              </Tooltip>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "hidden shrink-0 items-center gap-[2px] rounded-full border border-ab-ring bg-ab-surface p-[2px] [filter:drop-shadow(0_4px_7px_#00000066)] lg:inline-flex",
        className,
      )}
    >
      <nav aria-label="Modes" className="flex items-center gap-[2px]">
        {MODE_ORDER.map((m) => {
          const { label, Icon } = MODE_META[m];
          const selected = m === mode;
          return (
            <Tooltip key={m} content={label} side="bottom">
              <Link
                href={hrefs[m]}
                aria-label={label}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "flex size-[30px] shrink-0 items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                  selected
                    ? "border-ab-border-strong bg-ab-soft text-ab-ink"
                    : "border-transparent text-ab-gray hover:bg-ab-soft/60 hover:text-ab-ink",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </Link>
            </Tooltip>
          );
        })}
      </nav>
      <span aria-hidden="true" className="h-4 w-px shrink-0 bg-ab-line" />
      <Tooltip content="Open sidebar" side="bottom">
        <button
          type="button"
          onClick={sidebarExpanded}
          aria-label="Open sidebar"
          className="flex size-[30px] shrink-0 items-center justify-center rounded-full text-ab-gray transition-colors outline-none hover:bg-ab-soft/60 hover:text-ab-ink focus-visible:ring-2 focus-visible:ring-ab-blue/60"
        >
          <ChevronsRight className="size-4" aria-hidden="true" />
        </button>
      </Tooltip>
    </div>
  );
}
