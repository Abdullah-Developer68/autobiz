// Shared marketing top-bar controls and workspace path helper.
"use client";

import { ChevronDown, Sparkles } from "lucide-react";
import { getProjectTileStyle } from "@/components/project/project-tile";
import { BrandIcon } from "@/components/ui/brand-icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MARKETING_PROJECTS } from "@/lib/sample/marketing";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useAutopilotOn, useMarketingActions } from "@/stores/marketing";

export function useMarketingBasePath() {
  const { workspace } = useActiveWorkspace();
  const slug = workspace?.slug ?? "crumb-co";
  return `/w/${slug}/marketing`;
}

// "5 Social Accounts" pill button shown in the Hub and Calendar top bars.
export function SocialAccountsPill({ className }: { className?: string }) {
  const { oauthDialogOpened } = useMarketingActions();

  return (
    <button
      type="button"
      onClick={() => oauthDialogOpened("youtube")}
      className={cn(
        "inline-flex h-[34px] shrink-0 items-center gap-2 rounded-full border border-ab-line bg-ab-surface px-3 text-[12px] font-medium text-ab-ink transition-colors hover:bg-ab-raised outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1" aria-hidden="true">
        <BrandIcon brand="youtube" size={14} />
        <BrandIcon brand="instagram" size={14} />
        <BrandIcon brand="tiktok" size={14} />
      </span>
      <span>5 Social Accounts</span>
    </button>
  );
}

// "AI Autopilot: On / Off" toggle pill in the Hub and Calendar top bars.
export function AutopilotPill({ className }: { className?: string }) {
  const autopilotOn = useAutopilotOn();
  const { autopilotToggled } = useMarketingActions();

  return (
    <button
      type="button"
      onClick={autopilotToggled}
      aria-pressed={autopilotOn}
      className={cn(
        "inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full border border-ab-line bg-ab-surface px-3.5 text-[12px] font-medium transition-colors hover:bg-ab-raised outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
        autopilotOn ? "text-ab-ink" : "text-ab-muted",
        className,
      )}
    >
      <Sparkles className="size-3.5 text-ab-muted" aria-hidden="true" />
      <span>AI Autopilot: {autopilotOn ? "On" : "Off"}</span>
    </button>
  );
}

// Compact project dropdown selector used in Post top bar and Schedule dialog.
export function MarketingProjectSelect({
  value,
  onSelect,
  className,
  size = "sm",
}: {
  value: string;
  onSelect: (projectId: string) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  const current = MARKETING_PROJECTS.find((p) => p.id === value) ?? MARKETING_PROJECTS[0]!;
  const tile = getProjectTileStyle(current.name, current.tileIndex);
  const Icon = tile.Icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex shrink-0 items-center gap-2 rounded-full border border-ab-line bg-ab-surface text-left font-medium text-ab-ink transition-colors hover:border-ab-border-strong outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
            size === "sm" ? "h-[32px] px-3 text-[12.5px]" : "h-[38px] w-full px-3.5 text-[13px]",
            className,
          )}
        >
          <Icon className="size-3.5 shrink-0" style={{ color: tile.fg }} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">{current.shortName}</span>
          <ChevronDown className="size-3.5 shrink-0 text-ab-gray" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-[220px]">
        {MARKETING_PROJECTS.map((project) => {
          const itemTile = getProjectTileStyle(project.name, project.tileIndex);
          const ItemIcon = itemTile.Icon;
          return (
            <DropdownMenuItem
              key={project.id}
              checked={project.id === current.id}
              description={project.category}
              icon={<ItemIcon className="size-4" style={{ color: itemTile.fg }} />}
              onSelect={() => onSelect(project.id)}
            >
              {project.shortName}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
