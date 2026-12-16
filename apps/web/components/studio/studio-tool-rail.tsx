// Left 72px vertical tool rail for Video Studio (Media, AI Clips, Record, Text, Music, Voice, Captions, Transitions, Templates).
"use client";

import {
  Blend,
  Captions,
  CircleDot,
  Image as ImageIcon,
  LayoutGrid,
  Mic,
  Music,
  Sparkles,
  Type,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useActiveRailTool, useStudioActions } from "@/stores/studio";
import type { StudioToolId } from "@/types/studio";

const TOOLS: ReadonlyArray<{ id: StudioToolId; label: string; Icon: LucideIcon }> = [
  { id: "media", label: "Media", Icon: ImageIcon },
  { id: "ai-clips", label: "AI Clips", Icon: Sparkles },
  { id: "record", label: "Record", Icon: CircleDot },
  { id: "text", label: "Text", Icon: Type },
  { id: "music", label: "Music", Icon: Music },
  { id: "voice", label: "Voice", Icon: Mic },
  { id: "captions", label: "Captions", Icon: Captions },
  { id: "transitions", label: "Transitions", Icon: Blend },
  { id: "templates", label: "Templates", Icon: LayoutGrid },
];

export function StudioToolRail() {
  const activeTool = useActiveRailTool();
  const { railToolSelected } = useStudioActions();

  return (
    <aside
      aria-label="Studio tools"
      className="hidden w-[58px] shrink-0 flex-col items-center gap-[5px] border-r border-ab-line bg-ab-bg py-3 md:flex 2xl:w-[68px]"
    >
      {TOOLS.map(({ id, label, Icon }) => {
        const selected = activeTool === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => railToolSelected(id)}
            className={cn(
              "flex w-[48px] flex-col items-center justify-center gap-1.5 rounded-[10px] py-[8px] text-[9.5px] leading-none transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60 2xl:w-[56px] 2xl:text-[10px]",
              selected
                ? "bg-ab-soft font-medium text-ab-ink"
                : "text-ab-muted hover:bg-ab-soft/60 hover:text-ab-ink",
            )}
          >
            <Icon className="size-[16px] stroke-[1.75]" aria-hidden="true" />
            <span>{label}</span>
          </button>
        );
      })}
    </aside>
  );
}
