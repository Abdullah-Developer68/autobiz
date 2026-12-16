// Account card at the bottom of the sidebar; opens the workspace switcher and account menu.
"use client";

import { useActivateWorkspace } from "@autobiz/api-client";
import { useWorkspaceSelectionActions } from "@autobiz/stores";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronsUpDown, Home, LogOut, Moon, Plus, Settings, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { Avatar, DEFAULT_AVATAR_SRC } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/auth-client";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useLayoutActions, useWorkspaceMenuOpen } from "@/stores/layout";
import { useToastActions } from "@/stores/toast";

function planLabel(plan: string) {
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}

export function WorkspaceSwitcherMenu() {
  const open = useWorkspaceMenuOpen();
  const { workspaceMenuOpenChanged, newWorkspaceDialogOpened, sidebarOverlayClosed } =
    useLayoutActions();
  const { workspaceSelected, workspaceSelectionCleared } = useWorkspaceSelectionActions();
  const { toastPushed } = useToastActions();
  const { workspace, workspaces, user } = useActiveWorkspace();
  const activateMutation = useActivateWorkspace();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  const go = (href: string) => {
    sidebarOverlayClosed();
    router.push(href);
  };

  const handleSwitchWorkspace = async (targetId: string, targetSlug: string) => {
    workspaceSelected(targetId);
    try {
      await activateMutation.mutateAsync(targetId);
      go(`/w/${targetSlug}`);
    } catch {
      toastPushed({ title: "Could not switch workspace", variant: "error" });
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      workspaceSelectionCleared();
      queryClient.clear();
      router.replace("/sign-in");
    }
  };

  const isLight = resolvedTheme === "light";

  return (
    <DropdownMenu open={open} onOpenChange={workspaceMenuOpenChanged}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Switch workspace or account"
          className="flex w-full items-center gap-2.5 rounded-[12px] px-1.5 py-2 text-left transition-colors outline-none hover:bg-ab-soft focus-visible:ring-2 focus-visible:ring-ab-blue/60"
        >
          <Avatar src={user?.image || DEFAULT_AVATAR_SRC} name={user?.name} size={32} />
          <span className="flex min-w-0 flex-1 flex-col gap-px">
            <span className="truncate text-[13px] font-semibold text-ab-ink">
              {workspace?.name ?? user?.name ?? "Workspace"}
            </span>
            <span className="truncate text-[11px] text-ab-gray">{user?.email ?? ""}</span>
          </span>
          {workspace && <Badge variant="plan">{planLabel(workspace.plan)}</Badge>}
          <ChevronsUpDown className="size-3.5 shrink-0 text-ab-gray" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" sideOffset={6} className="w-[224px]">
        <div className="px-2.5 pb-1.5 pt-1">
          <p className="truncate text-[13px] font-medium text-ab-ink">{user?.name || "Account"}</p>
          <p className="truncate text-[11px] text-ab-gray">{user?.email || ""}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        {workspaces.map((ws) => (
          <DropdownMenuItem
            key={ws.id}
            checked={ws.id === workspace?.id}
            description={`${planLabel(ws.plan)} · ${ws.role}`}
            onSelect={() => void handleSwitchWorkspace(ws.id, ws.slug)}
          >
            {ws.name}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem icon={<Plus />} onSelect={newWorkspaceDialogOpened}>
          New workspace
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {workspace && (
          <>
            <DropdownMenuItem icon={<Home />} onSelect={() => go(`/w/${workspace.slug}`)}>
              Home
            </DropdownMenuItem>
            <DropdownMenuItem
              icon={<Settings />}
              onSelect={() => go(`/w/${workspace.slug}/settings`)}
            >
              Workspace settings
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuItem
          icon={isLight ? <Moon /> : <Sun />}
          onSelect={() => setTheme(isLight ? "dark" : "light")}
        >
          {isLight ? "Dark theme" : "Light theme"}
        </DropdownMenuItem>
        <DropdownMenuItem tone="danger" icon={<LogOut />} onSelect={() => void handleSignOut()}>
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
