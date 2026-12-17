// Expanded sidebar (248px): mode switcher, project picker, thread list of the current project,
// and the workspace/account card. Docked on desktop (lg+) and slide-over drawer on mobile/tablet.
"use client";

import { useProjects, useThreads } from "@autobiz/api-client";
import { ChevronsLeft, MessagesSquare, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { CSSProperties } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import { formatShortRelative } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useAppMode } from "@/lib/use-app-mode";
import { useNewThread } from "@/lib/use-new-thread";
import { cn } from "@/lib/utils";
import { useActiveThreadId, useChatActions } from "@/stores/chat";
import { useLastProjectId, useLayoutActions, useSidebarWidth } from "@/stores/layout";
import { useActiveProjectId } from "@/stores/project";
import { MODE_META, MODE_ORDER } from "./mode-icons";
import { ProjectPickerPopover } from "./project-picker-popover";
import { WorkspaceSwitcherMenu } from "./workspace-switcher-menu";

function ModeSwitcher() {
  const { mode, hrefs } = useAppMode();
  const { sidebarOverlayClosed } = useLayoutActions();
  return (
    <nav
      aria-label="Modes"
      className="flex h-[34px] flex-1 gap-[2px] rounded-full border border-ab-line bg-ab-stage p-[2px]"
    >
      {MODE_ORDER.map((m) => {
        const { label, Icon } = MODE_META[m];
        const selected = m === mode;
        return (
          <Tooltip key={m} content={label} side="bottom">
            <Link
              href={hrefs[m]}
              onClick={sidebarOverlayClosed}
              aria-label={label}
              aria-current={selected ? "page" : undefined}
              className={cn(
                "flex h-full flex-1 items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                selected
                  ? "border-ab-border-strong bg-ab-soft text-ab-ink"
                  : "border-transparent text-ab-gray hover:text-ab-ink",
              )}
            >
              <Icon className="size-[15px]" aria-hidden="true" />
            </Link>
          </Tooltip>
        );
      })}
    </nav>
  );
}

function ThreadList() {
  const { workspace } = useActiveWorkspace();
  const activeProjectId = useActiveProjectId();
  const lastProjectId = useLastProjectId();
  const activeThreadId = useActiveThreadId();
  const { threadSelected } = useChatActions();
  const { sidebarOverlayClosed } = useLayoutActions();
  const router = useRouter();
  const pathname = usePathname();

  const projectsQuery = useProjects(workspace?.id);
  const projects = projectsQuery.data?.projects ?? [];

  // Threads of the open project, else the last visited one in this workspace, else the newest project
  const project =
    projects.find((p) => p.id === activeProjectId) ??
    projects.find((p) => p.id === lastProjectId) ??
    projects[0] ??
    null;

  const threadsQuery = useThreads(project?.id ?? null);
  const { startNewThread, disabled: newThreadDisabled, isCreating } = useNewThread(project?.id);
  const threads = threadsQuery.data?.threads ?? [];
  const projectHref = workspace && project ? `/w/${workspace.slug}/p/${project.id}` : null;
  const onProjectPage = projectHref ? pathname === projectHref : false;

  const openThread = (threadId: string) => {
    sidebarOverlayClosed();
    if (onProjectPage && projectHref) {
      threadSelected(threadId);
      router.replace(`${projectHref}?thread=${threadId}`, { scroll: false });
    } else if (projectHref) {
      router.push(`${projectHref}?thread=${threadId}`);
    }
  };

  return (
    <div className="flex w-full flex-col gap-0.5 pt-1">
      <p className="truncate px-1.5 pb-1.5 text-[12px] text-ab-gray">
        {project?.name ?? workspace?.name ?? ""}
      </p>
      <div className="flex w-full items-center gap-1">
        <button
          type="button"
          onClick={() => {
            if (projectHref) {
              sidebarOverlayClosed();
              router.push(projectHref);
            }
          }}
          className="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-[10px] px-2 text-left text-ab-muted transition-colors hover:bg-ab-soft/60 hover:text-ab-ink"
        >
          <MessagesSquare className="size-[15px] shrink-0" aria-hidden="true" />
          <span className="flex-1 text-[13px]">All threads</span>
          <span className="text-[12px] text-ab-gray">{threads.length}</span>
        </button>
        {/* New thread in this project (SPEC 12.3) */}
        <button
          type="button"
          aria-label="New thread"
          title="New thread"
          disabled={newThreadDisabled}
          onClick={() => void startNewThread()}
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full border border-ab-line text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink disabled:cursor-not-allowed disabled:opacity-40",
            isCreating && "animate-pulse",
          )}
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="flex w-full flex-col gap-0.5 pl-3.5">
        {threads.map((thread, index) => {
          // On other pages the newest thread stands in for the selected one, as in the designs
          const selected = onProjectPage ? thread.id === activeThreadId : index === 0;
          return (
            <button
              key={thread.id}
              type="button"
              onClick={() => openThread(thread.id)}
              aria-current={selected ? "true" : undefined}
              className={cn(
                "flex h-[34px] w-full items-center gap-2 rounded-[10px] px-2.5 text-left transition-colors",
                selected ? "bg-ab-soft" : "hover:bg-ab-soft/60",
              )}
            >
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-[13px]",
                  selected ? "font-medium text-ab-ink" : "text-ab-muted",
                )}
              >
                {thread.title}
              </span>
              <span className="shrink-0 text-[11px] text-ab-gray">
                {formatShortRelative(thread.createdAt)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AppSidebar({
  variant = "docked",
  className,
}: {
  variant?: "docked" | "overlay";
  className?: string;
}) {
  const { sidebarCollapsed, sidebarOverlayClosed } = useLayoutActions();
  const sidebarWidth = useSidebarWidth();
  const onCollapse = variant === "overlay" ? sidebarOverlayClosed : sidebarCollapsed;

  return (
    <aside
      aria-label="Primary navigation"
      style={
        variant === "docked"
          ? ({ "--sidebar-w": `${sidebarWidth}px` } as CSSProperties)
          : undefined
      }
      className={cn(
        "flex h-full w-[248px] shrink-0 flex-col gap-2.5 border-r border-ab-line bg-ab-bg px-3 py-3.5",
        variant === "docked" && "lg:w-[var(--sidebar-w)]",
        variant === "overlay" && "shadow-[12px_0_40px_#00000099]",
        className,
      )}
    >
      <div className="flex w-full items-center gap-1.5">
        <ModeSwitcher />
        <Tooltip content="Collapse sidebar" side="bottom">
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse sidebar"
            className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-ab-line text-ab-gray transition-colors outline-none hover:bg-ab-soft hover:text-ab-ink focus-visible:ring-2 focus-visible:ring-ab-blue/60"
          >
            <ChevronsLeft className="size-4" aria-hidden="true" />
          </button>
        </Tooltip>
      </div>

      <ProjectPickerPopover />

      <div className="h-px w-full shrink-0 bg-ab-line" />

      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        <ThreadList />
      </div>

      <WorkspaceSwitcherMenu />
    </aside>
  );
}
