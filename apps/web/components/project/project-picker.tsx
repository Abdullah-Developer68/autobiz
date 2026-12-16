// Project picker list (ui_picker): search with count, PROJECTS list with industry tiles, name, type and a
// check on the current project, then "Create new project". Shown in a popover under the thread title.
"use client";

import { useProjects } from "@autobiz/api-client";
import { Check, FolderKanban, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { InputWithIcon } from "@/components/ui/input";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useActiveProjectId, useProjectActions } from "@/stores/project";
import { ProjectTile } from "./project-tile";

// Short project type from the description: "Bakery storefront with daily pre-orders" -> "Bakery storefront"
export function projectTypeLabel(description: string | null | undefined): string {
  if (!description) return "Blueprint project";
  const head = description.split(/\s(?:with|and|—|-)\s|,|\.|;/)[0]?.trim() ?? description;
  return head.length > 0 ? head : description;
}

export function ProjectPickerList({ onDone }: { onDone: () => void }) {
  const { workspace, canEdit } = useActiveWorkspace();
  const activeProjectId = useActiveProjectId();
  const { newProjectDialogOpened } = useProjectActions();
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
    <div className="flex flex-col">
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
      <div className="flex max-h-[min(460px,60vh)] flex-col gap-0.5 overflow-y-auto px-2 pb-2 pt-1">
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
                aria-current={isActive ? "true" : undefined}
                onClick={() => {
                  onDone();
                  if (workspace && !isActive) router.push(`/w/${workspace.slug}/p/${project.id}`);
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
                    {projectTypeLabel(project.description)}
                  </span>
                </span>
                {isActive && (
                  <Check className="size-[15px] shrink-0 text-ab-accent" aria-hidden="true" />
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
              onDone();
              newProjectDialogOpened();
            }}
            className="flex h-[34px] w-full items-center justify-center gap-2 rounded-[9px] border border-ab-ring bg-ab-surface text-[12px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
          >
            <Plus className="size-3.5 text-ab-accent" aria-hidden="true" />
            <span>Create new project</span>
          </button>
        </div>
      )}
    </div>
  );
}
