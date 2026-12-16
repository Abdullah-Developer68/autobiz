// Projects filter bar + 3-column project card grid (real API list with deterministic visual hints).
"use client";

import { useProjects } from "@autobiz/api-client";
import type { Project, ProjectStatus } from "@autobiz/types";
import { LayoutGrid, List, Plus } from "lucide-react";
import Link from "next/link";
import { getProjectTileStyle } from "@/components/project/project-tile";
import { Button } from "@/components/ui/button";
import { ByteMascot } from "@/components/ui/byte-mascot";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill, type StatusTone } from "@/components/ui/status-pill";
import { formatRelativeTime } from "@/lib/format";
import { DASHBOARD_SAMPLE } from "@/lib/sample/dashboard";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useDashboardActions, useDashboardOwnershipFilter } from "@/stores/dashboard";
import {
  useProjectActions,
  useProjectSearchQuery,
  useProjectViewMode,
} from "@/stores/project";

function mapApiStatus(status: ProjectStatus): { label: string; tone: StatusTone } {
  switch (status) {
    case "approved":
      return { label: "Live", tone: "green" };
    case "blueprint_ready":
      return { label: "Ready for review", tone: "orange" };
    case "draft":
      return { label: "Draft", tone: "gray" };
  }
}

function getProjectPresentation(project: Project): {
  typeLabel: string;
  statusLabel: string;
  statusTone: StatusTone;
} {
  const hint = DASHBOARD_SAMPLE.projectHintsByName[project.name];
  if (hint) {
    return hint;
  }

  const fallbackStatus = mapApiStatus(project.status);
  const shortType = project.description
    ? project.description.split(/[—,.]/)[0]?.trim().slice(0, 32) || "Web application"
    : "Web application";

  return {
    typeLabel: shortType,
    statusLabel: fallbackStatus.label,
    statusTone: fallbackStatus.tone,
  };
}

export function DashboardProjectsSection() {
  const { workspace, user, canEdit, isLoading: wsLoading } = useActiveWorkspace();
  const projectsQuery = useProjects(workspace?.id);
  const searchQuery = useProjectSearchQuery();
  const viewMode = useProjectViewMode();
  const ownershipFilter = useDashboardOwnershipFilter();
  const { ownershipFilterSelected } = useDashboardActions();
  const { viewModeChanged, newProjectDialogOpened } = useProjectActions();

  const projects = projectsQuery.data?.projects ?? [];
  const isLoading = wsLoading || projectsQuery.isLoading;

  const ownedCount = user ? projects.filter((p) => p.createdBy === user.id).length : projects.length;
  const sharedCount = user ? projects.filter((p) => p.createdBy !== user.id).length : 0;

  const filteredProjects = projects.filter((project) => {
    if (ownershipFilter === "owned" && user && project.createdBy !== user.id) {
      return false;
    }
    if (ownershipFilter === "shared" && user && project.createdBy === user.id) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const presentation = getProjectPresentation(project);
    return (
      project.name.toLowerCase().includes(q) ||
      presentation.typeLabel.toLowerCase().includes(q) ||
      (project.description?.toLowerCase().includes(q) ?? false)
    );
  });

  const nextViewMode = viewMode === "grid" ? "list" : "grid";

  return (
    <section aria-labelledby="projects-heading" className="flex w-full flex-col gap-[12px]">
      <div className="flex w-full flex-wrap items-center gap-[10px]">
        <h2 id="projects-heading" className="text-[16px] font-semibold text-ab-ink">
          Projects
        </h2>

        <SegmentedControl
          aria-label="Filter projects by ownership"
          value={ownershipFilter}
          onValueChange={ownershipFilterSelected}
          options={[
            { value: "all", label: `All ${projects.length}` },
            { value: "owned", label: `Owned by me ${ownedCount}` },
            { value: "shared", label: `Shared with me ${sharedCount}` },
          ]}
        />

        <div className="flex-1" />

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => viewModeChanged(nextViewMode)}
          aria-label={viewMode === "grid" ? "Switch to list view" : "Switch to grid view"}
          className="h-[32px] gap-[6px] px-[12px] text-[12px]"
        >
          {viewMode === "grid" ? (
            <>
              <LayoutGrid className="size-[14px]" aria-hidden="true" />
              <span>Grid</span>
            </>
          ) : (
            <>
              <List className="size-[14px]" aria-hidden="true" />
              <span>List</span>
            </>
          )}
        </Button>
      </div>

      {isLoading ? (
        <div className="grid w-full grid-cols-1 gap-[12px] md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} className="h-[98px] rounded-[16px]" />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-[16px] border border-dashed border-ab-line bg-ab-surface/60 px-6 py-12 text-center">
          <ByteMascot size="md" />
          <div className="max-w-sm space-y-1">
            <h3 className="text-[15px] font-semibold text-ab-ink">
              {projects.length === 0 ? "No projects yet" : "No projects match your filter"}
            </h3>
            <p className="text-[13px] text-ab-muted">
              {projects.length === 0
                ? "Create your first project and describe your app idea to Byte."
                : "Try clearing the search query or switching the ownership tab."}
            </p>
          </div>
          {projects.length === 0 && canEdit && (
            <Button type="button" size="sm" onClick={newProjectDialogOpened}>
              <Plus className="size-3.5" aria-hidden="true" />
              <span>Start your first project</span>
            </Button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid w-full grid-cols-1 gap-[12px] md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project, idx) => {
            const tile = getProjectTileStyle(project.name, idx);
            const TileIcon = tile.Icon;
            const presentation = getProjectPresentation(project);

            return (
              <Link
                key={project.id}
                href={workspace ? `/w/${workspace.slug}/p/${project.id}` : "#"}
                className="group flex flex-col gap-[12px] rounded-[16px] border border-ab-line bg-ab-surface p-[14px] transition-colors hover:border-ab-border-strong hover:bg-ab-soft/60"
              >
                <div className="flex w-full items-center gap-[10px]">
                  <span
                    className="flex size-[36px] shrink-0 items-center justify-center rounded-[9px]"
                    style={{ backgroundColor: tile.bg, color: tile.fg }}
                    aria-hidden="true"
                  >
                    <TileIcon className="size-[18px]" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
                    <h3 className="truncate text-[14px] font-semibold leading-normal text-ab-ink group-hover:text-ab-accent">
                      {project.name}
                    </h3>
                    <p className="truncate text-[12px] leading-normal text-ab-muted">
                      {presentation.typeLabel}
                    </p>
                  </div>
                </div>

                <div className="flex w-full items-center justify-between gap-[10px]">
                  <StatusPill label={presentation.statusLabel} tone={presentation.statusTone} />
                  <span className="whitespace-nowrap text-[11px] text-ab-gray">
                    {formatRelativeTime(project.updatedAt)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-[16px] border border-ab-line bg-ab-surface">
          {filteredProjects.map((project, idx) => {
            const tile = getProjectTileStyle(project.name, idx);
            const TileIcon = tile.Icon;
            const presentation = getProjectPresentation(project);

            return (
              <Link
                key={project.id}
                href={workspace ? `/w/${workspace.slug}/p/${project.id}` : "#"}
                className="flex items-center justify-between gap-4 border-b border-ab-line px-[16px] py-[12px] transition-colors last:border-b-0 hover:bg-ab-soft/60"
              >
                <div className="flex min-w-0 items-center gap-[10px]">
                  <span
                    className="flex size-[32px] shrink-0 items-center justify-center rounded-[8px]"
                    style={{ backgroundColor: tile.bg, color: tile.fg }}
                    aria-hidden="true"
                  >
                    <TileIcon className="size-[16px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-ab-ink">{project.name}</p>
                    <p className="truncate text-[12px] text-ab-muted">{presentation.typeLabel}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <StatusPill label={presentation.statusLabel} tone={presentation.statusTone} />
                  <span className="w-16 text-right text-[11px] text-ab-gray">
                    {formatRelativeTime(project.updatedAt)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
