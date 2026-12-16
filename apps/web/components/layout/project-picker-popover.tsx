// Project picker (ui_picker): "Select a project" button opening a searchable project list.
"use client";

import { useProjects } from "@autobiz/api-client";
import { Check, FolderKanban, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ProjectTile } from "@/components/project/project-tile";
import { InputWithIcon } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SelectButton } from "@/components/ui/select-button";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useLayoutActions, useProjectPickerOpen } from "@/stores/layout";
import { useActiveProjectId, useProjectActions } from "@/stores/project";

export function ProjectPickerPopover() {
  const open = useProjectPickerOpen();
  const { projectPickerOpenChanged, projectPickerClosed, sidebarOverlayClosed } =
    useLayoutActions();
  const { newProjectDialogOpened } = useProjectActions();
  const activeProjectId = useActiveProjectId();
  const { workspace, canEdit } = useActiveWorkspace();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const projectsQuery = useProjects(workspace?.id);
  const projects = projectsQuery.data?.projects ?? [];
  const q = query.trim().toLowerCase();
  const filtered = q
    ? projects.filter(
        (p) =>
          p.name.toLowerCase().includes(q) || (p.description?.toLowerCase().includes(q) ?? false),
      )
    : projects;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        projectPickerOpenChanged(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <SelectButton placeholder="Select a project" aria-label="Select a project" />
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={8}
        alignOffset={-6}
        aria-label="Project picker"
        className="w-[316px]"
      >
        <div className="px-3 pb-2 pt-3">
          <InputWithIcon
            variant="compact"
            icon={<Search aria-hidden="true" />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects…"
            aria-label="Search projects"
            autoFocus
            trailing={<span className="text-[12px] text-ab-gray">{filtered.length}</span>}
          />
        </div>
        <p className="px-3.5 py-1 text-[10px] font-semibold tracking-[0.8px] text-ab-gray">
          PROJECTS
        </p>
        <div className="flex max-h-[320px] flex-col gap-0.5 overflow-y-auto px-2 pb-2 pt-1">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-1 py-6 text-center text-[12px] text-ab-muted">
              <FolderKanban className="size-4 text-ab-gray" aria-hidden="true" />
              <span>No matching projects</span>
            </div>
          ) : (
            filtered.map((project, idx) => {
              const isActive = project.id === activeProjectId;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => {
                    projectPickerClosed();
                    sidebarOverlayClosed();
                    if (workspace) router.push(`/w/${workspace.slug}/p/${project.id}`);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-[10px] border px-2.5 py-2 text-left transition-colors",
                    isActive
                      ? "border-[#3F3F3F] bg-ab-soft"
                      : "border-transparent hover:bg-ab-soft/70",
                  )}
                >
                  <ProjectTile name={project.name} index={idx} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      className={cn(
                        "truncate text-[13px] text-ab-ink",
                        isActive ? "font-semibold" : "font-medium",
                      )}
                    >
                      {project.name}
                    </span>
                    <span className="truncate text-[11px] text-ab-gray">
                      {project.description || "Blueprint project"}
                    </span>
                  </span>
                  {isActive && (
                    <Check className="size-[15px] shrink-0 text-ab-ink" aria-hidden="true" />
                  )}
                </button>
              );
            })
          )}
        </div>
        {canEdit && (
          <div className="border-t border-ab-line px-3 py-2.5">
            <button
              type="button"
              onClick={() => {
                projectPickerClosed();
                sidebarOverlayClosed();
                newProjectDialogOpened();
              }}
              className="flex h-[34px] w-full items-center justify-center gap-2 rounded-[9px] border border-ab-ring bg-ab-surface text-[12px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Create new project</span>
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
