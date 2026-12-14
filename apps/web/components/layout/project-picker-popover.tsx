// Project picker popover matching project-picker.png with live search and create CTA.
"use client";

import { useProjects } from "@autobiz/api-client";
import {
  Check,
  Coffee,
  Flower2,
  FolderKanban,
  PawPrint,
  Plus,
  Search,
  Sparkles,
  Stethoscope,
  Store,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useLayoutActions, useProjectPickerOpen } from "@/stores/layout";
import { useActiveProjectId, useProjectActions } from "@/stores/project";

const ICON_PALETTE = [
  { Icon: Store, bg: "bg-[#2C241B]", fg: "text-[#E6A962]" },
  { Icon: Flower2, bg: "bg-[#1B2B23]", fg: "text-[#89C491]" },
  { Icon: Sparkles, bg: "bg-[#29261D]", fg: "text-[#D9A441]" },
  { Icon: Coffee, bg: "bg-[#2A221E]", fg: "text-[#C9967A]" },
  { Icon: Stethoscope, bg: "bg-[#1B282B]", fg: "text-[#5CBDED]" },
  { Icon: PawPrint, bg: "bg-[#2C2025]", fg: "text-[#F0699A]" },
];

export function getProjectTileStyle(index: number) {
  return ICON_PALETTE[index % ICON_PALETTE.length]!;
}

export function ProjectPickerPopover() {
  const open = useProjectPickerOpen();
  const { projectPickerClosed } = useLayoutActions();
  const { newProjectDialogOpened } = useProjectActions();
  const activeProjectId = useActiveProjectId();
  const { workspace, canEdit } = useActiveWorkspace();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const projectsQuery = useProjects(workspace?.id);
  const projects = projectsQuery.data?.projects ?? [];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") projectPickerClosed();
    };
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        projectPickerClosed();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onMouseDown);
    };
  }, [open, projectPickerClosed]);

  if (!open || !workspace) return null;

  const filtered = projects.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) || (p.description?.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-label="Project picker"
      className="absolute left-3 top-[104px] z-50 w-[296px] rounded-[16px] border border-ab-line bg-ab-surface p-2.5 shadow-2xl"
    >
      <div className="relative flex items-center">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 size-3.5 text-ab-gray"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search projects..."
          aria-label="Search projects"
          autoFocus
          className="h-9 w-full rounded-[10px] border border-ab-line bg-ab-bg pl-8 pr-8 text-xs text-ab-ink placeholder:text-ab-gray focus:border-ab-accent focus:outline-none"
        />
        <span className="pointer-events-none absolute right-3 text-[11px] text-ab-gray">
          {filtered.length}
        </span>
      </div>

      <p className="px-2 pb-1.5 pt-3 text-[10px] font-semibold uppercase tracking-wider text-ab-gray">
        Projects
      </p>

      <div className="max-h-[280px] space-y-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-1 py-6 text-center text-xs text-ab-muted">
            <FolderKanban className="size-4 text-ab-gray" aria-hidden="true" />
            <span>No matching projects</span>
          </div>
        ) : (
          filtered.map((project, idx) => {
            const tile = getProjectTileStyle(idx);
            const TileIcon = tile.Icon;
            const isActive = project.id === activeProjectId;
            return (
              <button
                key={project.id}
                type="button"
                onClick={() => {
                  projectPickerClosed();
                  router.push(`/w/${workspace.slug}/p/${project.id}`);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-[10px] px-2 py-2 text-left transition-colors",
                  isActive
                    ? "border border-ab-line bg-ab-soft text-ab-ink"
                    : "border border-transparent hover:bg-ab-soft/70",
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-[8px]",
                    tile.bg,
                    tile.fg,
                  )}
                >
                  <TileIcon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-ab-ink">
                    {project.name}
                  </span>
                  <span className="block truncate text-[11px] text-ab-muted">
                    {project.description || "Structured blueprint project"}
                  </span>
                </span>
                {isActive && <Check className="size-4 shrink-0 text-ab-accent" aria-hidden="true" />}
              </button>
            );
          })
        )}
      </div>

      {canEdit && (
        <div className="mt-2 border-t border-ab-line pt-2">
          <button
            type="button"
            onClick={() => {
              projectPickerClosed();
              newProjectDialogOpened();
            }}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-ab-line bg-ab-bg text-xs font-medium text-ab-ink transition-colors hover:bg-ab-raised"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Create new project</span>
          </button>
        </div>
      )}
    </div>
  );
}
