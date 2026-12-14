// Collapsible left sidebar with workspace switcher, project picker, threads, and settings nav.
"use client";

import { useProjects, useThreads } from "@autobiz/api-client";
import {
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  Home,
  Layers,
  MessageSquare,
  Plus,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ByteMascot } from "@/components/ui/byte-mascot";
import { formatRelativeTime, getInitials } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useActiveThreadId, useChatActions } from "@/stores/chat";
import { useLayoutActions, useSidebarOpen } from "@/stores/layout";
import { useActiveProjectId, useProjectActions } from "@/stores/project";
import { ProjectPickerPopover } from "./project-picker-popover";
import { WorkspaceSwitcherMenu } from "./workspace-switcher-menu";

export function AppSidebar() {
  const sidebarOpen = useSidebarOpen();
  const { sidebarToggled, projectPickerToggled, workspaceMenuToggled } = useLayoutActions();
  const { newProjectDialogOpened } = useProjectActions();
  const activeProjectId = useActiveProjectId();
  const activeThreadId = useActiveThreadId();
  const { threadSelected } = useChatActions();
  const { workspace, user, canEdit } = useActiveWorkspace();
  const pathname = usePathname();
  const router = useRouter();

  const projectsQuery = useProjects(workspace?.id);
  const threadsQuery = useThreads(activeProjectId);

  const projects = projectsQuery.data?.projects ?? [];
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null;
  const threads = threadsQuery.data?.threads ?? [];

  const isDashboard = workspace ? pathname === `/w/${workspace.slug}` : false;
  const isSettings = workspace ? pathname.startsWith(`/w/${workspace.slug}/settings`) : false;
  const isBuilder = Boolean(activeProjectId && pathname.includes("/p/"));

  if (!sidebarOpen) {
    return (
      <aside
        aria-label="Primary navigation"
        className="relative flex w-[56px] shrink-0 flex-col items-center justify-between border-r border-ab-line bg-ab-bg py-3"
      >
        <div className="flex flex-col items-center gap-2.5">
          <Link
            href={workspace ? `/w/${workspace.slug}` : "/"}
            aria-label="AutoBiz home"
            className="flex size-9 items-center justify-center rounded-full transition-opacity hover:opacity-90"
          >
            <ByteMascot size="sm" />
          </Link>

          <button
            type="button"
            onClick={sidebarToggled}
            aria-label="Expand sidebar"
            className="flex size-9 items-center justify-center rounded-[10px] text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
          >
            <ChevronsRight className="size-4" aria-hidden="true" />
          </button>

          <div className="my-1 h-px w-6 bg-ab-line" />

          {workspace && (
            <Link
              href={`/w/${workspace.slug}`}
              aria-label="Workspace dashboard"
              className={cn(
                "flex size-9 items-center justify-center rounded-[10px] transition-colors",
                isDashboard
                  ? "bg-ab-soft text-ab-ink"
                  : "text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
              )}
            >
              <Layers className="size-4" aria-hidden="true" />
            </Link>
          )}

          {canEdit && (
            <button
              type="button"
              onClick={newProjectDialogOpened}
              aria-label="Add project"
              className="mt-1 flex size-9 items-center justify-center rounded-full bg-ab-ink text-ab-on-ink transition-opacity hover:opacity-90"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-col items-center gap-2">
          {workspace && (
            <Link
              href={`/w/${workspace.slug}/settings`}
              aria-label="Workspace settings"
              className={cn(
                "flex size-9 items-center justify-center rounded-[10px] transition-colors",
                isSettings
                  ? "bg-ab-soft text-ab-ink"
                  : "text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
              )}
            >
              <Settings className="size-4" aria-hidden="true" />
            </Link>
          )}

          <button
            type="button"
            onClick={workspaceMenuToggled}
            aria-label="Workspace and account menu"
            className="flex size-8 items-center justify-center rounded-full border border-ab-line bg-ab-surface text-xs font-semibold text-ab-ink transition-colors hover:border-ab-border-strong"
          >
            {getInitials(user?.name ?? "U")}
          </button>
        </div>

        <WorkspaceSwitcherMenu />
      </aside>
    );
  }

  return (
    <aside
      aria-label="Primary navigation"
      className="relative flex w-[240px] shrink-0 flex-col border-r border-ab-line bg-ab-bg"
    >
      {/* Top icon bar matching workspace-dashboard.png and sidebar-overlay.png */}
      <div className="flex h-[52px] items-center justify-between px-3">
        <div className="flex items-center gap-1 rounded-full border border-ab-line bg-ab-surface p-1">
          <Link
            href={workspace ? `/w/${workspace.slug}` : "/"}
            aria-label="Workspace home"
            className={cn(
              "flex size-7 items-center justify-center rounded-full transition-colors",
              isDashboard || isBuilder
                ? "bg-ab-raised text-ab-ink"
                : "text-ab-muted hover:text-ab-ink",
            )}
          >
            <Layers className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            href={workspace ? `/w/${workspace.slug}/settings` : "/"}
            aria-label="Settings"
            className={cn(
              "flex size-7 items-center justify-center rounded-full transition-colors",
              isSettings ? "bg-ab-raised text-ab-ink" : "text-ab-muted hover:text-ab-ink",
            )}
          >
            <Settings className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          onClick={sidebarToggled}
          aria-label="Collapse sidebar"
          className="flex size-8 items-center justify-center rounded-full border border-ab-line bg-ab-surface text-ab-muted transition-colors hover:bg-ab-raised hover:text-ab-ink"
        >
          <ChevronsLeft className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Project picker trigger */}
      <div className="px-3 pb-3 pt-1">
        <button
          type="button"
          onClick={projectPickerToggled}
          aria-label="Select a project"
          className="flex h-9 w-full items-center justify-between rounded-full border border-ab-line bg-ab-surface px-3.5 text-xs font-medium text-ab-body transition-colors hover:border-ab-border-strong hover:text-ab-ink"
        >
          <span className="truncate">{activeProject?.name ?? "Select a project"}</span>
          <ChevronsUpDown className="size-3.5 shrink-0 text-ab-gray" aria-hidden="true" />
        </button>
      </div>

      <ProjectPickerPopover />

      {/* Workspace navigation and threads/projects list */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        {workspace && (
          <div className="mb-3 space-y-0.5">
            <p className="px-2 pb-1.5 text-xs font-medium text-ab-muted">{workspace.name}</p>
            <Link
              href={`/w/${workspace.slug}`}
              className={cn(
                "flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] transition-colors",
                isDashboard
                  ? "bg-ab-soft font-medium text-ab-ink"
                  : "text-ab-muted hover:bg-ab-soft/60 hover:text-ab-ink",
              )}
            >
              <Home className="size-3.5" aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
            <Link
              href={`/w/${workspace.slug}/settings`}
              className={cn(
                "flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] transition-colors",
                isSettings
                  ? "bg-ab-soft font-medium text-ab-ink"
                  : "text-ab-muted hover:bg-ab-soft/60 hover:text-ab-ink",
              )}
            >
              <Settings className="size-3.5" aria-hidden="true" />
              <span>Settings</span>
            </Link>
          </div>
        )}

        {isBuilder ? (
          <div className="mt-4">
            <div className="flex items-center justify-between px-2 pb-1.5 text-xs text-ab-muted">
              <span className="flex items-center gap-1.5">
                <MessageSquare className="size-3.5" aria-hidden="true" />
                <span>All threads</span>
              </span>
              <span className="text-[11px] text-ab-gray">{threads.length}</span>
            </div>
            <div className="space-y-0.5">
              {threads.map((thread) => {
                const isSelected = thread.id === activeThreadId;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => threadSelected(thread.id)}
                    className={cn(
                      "flex h-9 w-full items-center justify-between gap-2 rounded-[10px] px-2.5 text-left text-[13px] transition-colors",
                      isSelected
                        ? "bg-ab-soft font-medium text-ab-ink"
                        : "text-ab-muted hover:bg-ab-soft/60 hover:text-ab-ink",
                    )}
                  >
                    <span className="truncate">{thread.title}</span>
                    <span className="shrink-0 text-[11px] text-ab-gray">
                      {formatRelativeTime(thread.createdAt)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <div className="flex items-center justify-between px-2 pb-1.5 text-xs text-ab-muted">
              <span>Recent projects</span>
              <span className="text-[11px] text-ab-gray">{projects.length}</span>
            </div>
            <div className="space-y-0.5">
              {projects.slice(0, 6).map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => workspace && router.push(`/w/${workspace.slug}/p/${project.id}`)}
                  className="flex h-9 w-full items-center justify-between gap-2 rounded-[10px] px-2.5 text-left text-[13px] text-ab-muted transition-colors hover:bg-ab-soft/60 hover:text-ab-ink"
                >
                  <span className="truncate">{project.name}</span>
                  <span className="shrink-0 text-[11px] text-ab-gray">
                    {formatRelativeTime(project.updatedAt)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom workspace + user switcher */}
      <div className="border-t border-ab-line p-3">
        <button
          type="button"
          onClick={workspaceMenuToggled}
          aria-label="Switch workspace or account"
          className="flex w-full items-center gap-2.5 rounded-[12px] p-1.5 text-left transition-colors hover:bg-ab-soft"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ab-line bg-ab-surface text-xs font-semibold text-ab-ink">
            {getInitials(user?.name ?? workspace?.name ?? "A")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-ab-ink">
              {workspace?.name ?? "Workspace"}
            </span>
            <span className="block truncate text-[11px] text-ab-muted">
              {user?.email ?? ""}
            </span>
          </span>
          {workspace && (
            <span className="rounded-full border border-ab-line bg-ab-surface px-2 py-0.5 text-[10px] font-medium capitalize text-ab-body">
              {workspace.plan}
            </span>
          )}
          <ChevronsUpDown className="size-3.5 shrink-0 text-ab-gray" aria-hidden="true" />
        </button>
      </div>

      <WorkspaceSwitcherMenu />
    </aside>
  );
}
