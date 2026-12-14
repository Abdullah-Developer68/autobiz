// Workspace dashboard matching workspace-dashboard.png with stats, project grid, and activity rail.
"use client";

import { useAuditLogs, useProjects } from "@autobiz/api-client";
import type { ProjectStatus } from "@autobiz/types";
import {
  CheckCircle2,
  FileCode2,
  FolderKanban,
  LayoutGrid,
  List,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { getProjectTileStyle } from "@/components/layout/project-picker-popover";
import { Button } from "@/components/ui/button";
import { ByteMascot } from "@/components/ui/byte-mascot";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { formatRelativeTime, getFirstName } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import {
  useProjectActions,
  useProjectSearchQuery,
  useProjectStatusFilter,
  useProjectViewMode,
} from "@/stores/project";
import type { ProjectFilter } from "@/types/project";

function getStatusDisplay(status: ProjectStatus): {
  label: string;
  tone: "success" | "info" | "muted";
} {
  switch (status) {
    case "approved":
      return { label: "Approved", tone: "success" };
    case "blueprint_ready":
      return { label: "Blueprint ready", tone: "info" };
    case "draft":
      return { label: "Draft", tone: "muted" };
  }
}

export function WorkspaceDashboard() {
  const { workspace, user, canEdit, isOwner, isLoading: wsLoading } = useActiveWorkspace();
  const searchQuery = useProjectSearchQuery();
  const statusFilter = useProjectStatusFilter();
  const viewMode = useProjectViewMode();
  const { searchQueryChanged, statusFilterSelected, viewModeChanged, newProjectDialogOpened } =
    useProjectActions();

  const projectsQuery = useProjects(workspace?.id);
  const auditLogsQuery = useAuditLogs(isOwner ? workspace?.id : null, { limit: 6 });

  const projects = projectsQuery.data?.projects ?? [];
  const logs = auditLogsQuery.data?.logs ?? [];

  const approvedCount = projects.filter((p) => p.status === "approved").length;
  const readyCount = projects.filter((p) => p.status === "blueprint_ready").length;
  const draftCount = projects.filter((p) => p.status === "draft").length;

  const filteredProjects = projects.filter((project) => {
    if (statusFilter !== "all" && project.status !== statusFilter) {
      return false;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      project.name.toLowerCase().includes(q) ||
      (project.description?.toLowerCase().includes(q) ?? false)
    );
  });

  const filters: ReadonlyArray<{ id: ProjectFilter; label: string; count: number }> = [
    { id: "all", label: "All", count: projects.length },
    { id: "approved", label: "Approved", count: approvedCount },
    { id: "blueprint_ready", label: "Ready", count: readyCount },
    { id: "draft", label: "Draft", count: draftCount },
  ];

  const isLoading = wsLoading || projectsQuery.isLoading;

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-ab-bg">
      {/* Top bar matching workspace-dashboard.png */}
      <header className="flex h-[56px] shrink-0 items-center justify-between gap-4 border-b border-ab-line px-6">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="truncate text-ab-muted">{workspace?.name ?? "Workspace"} workspace</span>
          <span className="text-ab-gray">/</span>
          <span className="font-medium text-ab-ink">Home</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative hidden sm:block">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-ab-gray"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => searchQueryChanged(e.target.value)}
              placeholder="Search projects..."
              aria-label="Search projects"
              className="h-9 w-[240px] rounded-full border border-ab-line bg-ab-surface pl-9 pr-4 text-xs text-ab-ink placeholder:text-ab-gray transition-colors focus:border-ab-accent focus:outline-none"
            />
          </div>

          <Button
            type="button"
            onClick={newProjectDialogOpened}
            disabled={!canEdit}
            title={!canEdit ? "Viewers cannot create projects" : undefined}
            className="h-9 rounded-full px-4 text-xs font-semibold"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>New project</span>
          </Button>
        </div>
      </header>

      {/* Scrollable dashboard body */}
      <main className="flex-1 overflow-y-auto px-6 py-7 lg:px-8">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-7 xl:grid-cols-[minmax(0,1fr)_316px]">
          {/* Left main column */}
          <div className="space-y-7">
            <div className="space-y-1">
              <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-ab-ink">
                Good morning, {getFirstName(user?.name)}
              </h1>
              <p className="text-sm text-ab-muted">
                Here is the status of your app blueprints and Byte agent builds.
              </p>
            </div>

            {/* 4 KPI summary cards matching workspace-dashboard.png */}
            <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4">
              <div className="rounded-[16px] border border-ab-line bg-ab-surface p-4">
                <div className="flex items-center gap-2 text-xs text-ab-muted">
                  <FolderKanban className="size-3.5 text-ab-gray" aria-hidden="true" />
                  <span>Projects</span>
                </div>
                <p className="mt-2.5 text-[28px] font-semibold leading-none text-ab-ink">
                  {isLoading ? "–" : projects.length}
                </p>
                <p className="mt-2 text-xs text-ab-gray">In {workspace?.name ?? "workspace"}</p>
              </div>

              <div className="rounded-[16px] border border-ab-line bg-ab-surface p-4">
                <div className="flex items-center gap-2 text-xs text-ab-muted">
                  <CheckCircle2 className="size-3.5 text-ab-accent" aria-hidden="true" />
                  <span>Approved</span>
                </div>
                <p className="mt-2.5 text-[28px] font-semibold leading-none text-ab-ink">
                  {isLoading ? "–" : approvedCount}
                </p>
                <p className="mt-2 text-xs text-ab-gray">Ready for sandbox</p>
              </div>

              <div className="rounded-[16px] border border-ab-line bg-ab-surface p-4">
                <div className="flex items-center gap-2 text-xs text-ab-muted">
                  <Sparkles className="size-3.5 text-ab-info" aria-hidden="true" />
                  <span>In review</span>
                </div>
                <p className="mt-2.5 text-[28px] font-semibold leading-none text-ab-ink">
                  {isLoading ? "–" : readyCount}
                </p>
                <p className="mt-2 text-xs text-ab-gray">Blueprints awaiting sign-off</p>
              </div>

              <div className="rounded-[16px] border border-ab-line bg-ab-surface p-4">
                <div className="flex items-center gap-2 text-xs text-ab-muted">
                  <FileCode2 className="size-3.5 text-ab-gray" aria-hidden="true" />
                  <span>Drafts</span>
                </div>
                <p className="mt-2.5 text-[28px] font-semibold leading-none text-ab-ink">
                  {isLoading ? "–" : draftCount}
                </p>
                <p className="mt-2 text-xs text-ab-gray">Awaiting first prompt</p>
              </div>
            </div>

            {/* Projects filter bar + grid/list toggle */}
            <section aria-labelledby="projects-heading" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 id="projects-heading" className="text-base font-semibold text-ab-ink">
                    Projects
                  </h2>
                  <div
                    role="tablist"
                    aria-label="Filter projects by status"
                    className="inline-flex items-center gap-1 rounded-full border border-ab-line bg-ab-surface p-1"
                  >
                    {filters.map((filter) => {
                      const active = statusFilter === filter.id;
                      return (
                        <button
                          key={filter.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => statusFilterSelected(filter.id)}
                          className={cn(
                            "rounded-full px-3 py-1 text-xs transition-colors",
                            active
                              ? "bg-ab-raised font-medium text-ab-ink"
                              : "text-ab-muted hover:text-ab-ink",
                          )}
                        >
                          {filter.label} {filter.count}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="inline-flex items-center rounded-full border border-ab-line bg-ab-surface p-0.5">
                  <button
                    type="button"
                    onClick={() => viewModeChanged("grid")}
                    aria-label="Grid view"
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors",
                      viewMode === "grid"
                        ? "bg-ab-raised font-medium text-ab-ink"
                        : "text-ab-muted hover:text-ab-ink",
                    )}
                  >
                    <LayoutGrid className="size-3.5" aria-hidden="true" />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => viewModeChanged("list")}
                    aria-label="List view"
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors",
                      viewMode === "list"
                        ? "bg-ab-raised font-medium text-ab-ink"
                        : "text-ab-muted hover:text-ab-ink",
                    )}
                  >
                    <List className="size-3.5" aria-hidden="true" />
                    <span>List</span>
                  </button>
                </div>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <Skeleton key={n} className="h-[132px] rounded-[16px]" />
                  ))}
                </div>
              ) : filteredProjects.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-4 rounded-[20px] border border-dashed border-ab-line bg-ab-surface/60 px-6 py-14 text-center">
                  <ByteMascot size="md" />
                  <div className="max-w-sm space-y-1">
                    <h3 className="text-base font-semibold text-ab-ink">
                      {projects.length === 0 ? "No projects yet" : "No projects match your filter"}
                    </h3>
                    <p className="text-sm text-ab-muted">
                      {projects.length === 0
                        ? "Create your first project and describe your app idea to Byte."
                        : "Try clearing the search query or selecting another status tab."}
                    </p>
                  </div>
                  {projects.length === 0 && canEdit && (
                    <Button type="button" onClick={newProjectDialogOpened}>
                      <Plus className="size-4" aria-hidden="true" />
                      <span>New project</span>
                    </Button>
                  )}
                </div>
              ) : viewMode === "grid" ? (
                <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                  {filteredProjects.map((project, idx) => {
                    const tile = getProjectTileStyle(idx);
                    const TileIcon = tile.Icon;
                    const statusDisplay = getStatusDisplay(project.status);
                    return (
                      <Link
                        key={project.id}
                        href={workspace ? `/w/${workspace.slug}/p/${project.id}` : "#"}
                        className="group flex flex-col justify-between rounded-[16px] border border-ab-line bg-ab-surface p-4 transition-colors hover:border-ab-border-strong hover:bg-ab-soft/70"
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={cn(
                              "flex size-9 shrink-0 items-center justify-center rounded-[9px]",
                              tile.bg,
                              tile.fg,
                            )}
                          >
                            <TileIcon className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-sm font-semibold text-ab-ink group-hover:text-ab-accent">
                              {project.name}
                            </h3>
                            <p className="mt-0.5 line-clamp-2 text-xs text-ab-muted">
                              {project.description || "Structured Next.js + Convex + Clerk app"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between gap-2">
                          <StatusPill label={statusDisplay.label} tone={statusDisplay.tone} />
                          <span className="text-xs text-ab-gray">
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
                    const tile = getProjectTileStyle(idx);
                    const TileIcon = tile.Icon;
                    const statusDisplay = getStatusDisplay(project.status);
                    return (
                      <Link
                        key={project.id}
                        href={workspace ? `/w/${workspace.slug}/p/${project.id}` : "#"}
                        className="flex items-center justify-between gap-4 border-b border-ab-line px-4 py-3.5 last:border-b-0 transition-colors hover:bg-ab-soft/60"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-[8px]",
                              tile.bg,
                              tile.fg,
                            )}
                          >
                            <TileIcon className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ab-ink">
                              {project.name}
                            </p>
                            <p className="truncate text-xs text-ab-muted">
                              {project.description || "Structured app blueprint"}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-4">
                          <StatusPill label={statusDisplay.label} tone={statusDisplay.tone} />
                          <span className="w-16 text-right text-xs text-ab-gray">
                            {formatRelativeTime(project.updatedAt)}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Right rail matching workspace-dashboard.png */}
          <aside className="space-y-4">
            <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ab-ink">Blueprint progress</span>
                <span className="font-mono text-ab-muted">
                  {approvedCount} of {Math.max(projects.length, 1)}
                </span>
              </div>
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-ab-soft">
                <div
                  className="h-full rounded-full bg-ab-accent transition-all"
                  style={{
                    width: `${projects.length === 0 ? 0 : Math.round((approvedCount / projects.length) * 100)}%`,
                  }}
                />
              </div>
              <div className="mt-3.5 flex items-center justify-between text-xs">
                <span className="capitalize text-ab-gray">
                  {workspace?.plan ?? "free"} plan · {workspace?.role ?? "member"}
                </span>
                {workspace && (
                  <Link
                    href={`/w/${workspace.slug}/settings`}
                    className="font-medium text-ab-ink hover:text-ab-accent"
                  >
                    Manage
                  </Link>
                )}
              </div>
            </div>

            <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ab-ink">Recent activity</h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ab-accent">
                  <span className="size-1.5 rounded-full bg-ab-accent" aria-hidden="true" />
                  Live
                </span>
              </div>

              <div className="mt-4 space-y-3.5">
                {isOwner && logs.length > 0 ? (
                  logs.map((log) => (
                    <div key={log.id} className="flex items-start gap-2.5 text-xs">
                      <span
                        className="mt-1 size-1.5 shrink-0 rounded-full bg-ab-accent"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ab-body">
                          {log.action.replaceAll(".", " ")}
                        </p>
                        <p className="mt-0.5 text-[11px] text-ab-gray">
                          {log.targetType} · {formatRelativeTime(log.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : projects.length > 0 ? (
                  projects.slice(0, 5).map((p) => (
                    <Link
                      key={p.id}
                      href={workspace ? `/w/${workspace.slug}/p/${p.id}` : "#"}
                      className="flex items-start gap-2.5 text-xs hover:opacity-85"
                    >
                      <span
                        className="mt-1 size-1.5 shrink-0 rounded-full bg-ab-info"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-ab-body">Updated {p.name}</p>
                        <p className="mt-0.5 text-[11px] text-ab-gray">
                          {getStatusDisplay(p.status).label} · {formatRelativeTime(p.updatedAt)}
                        </p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="text-xs text-ab-muted">
                    Activity appears here as Byte generates and approves blueprints.
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
