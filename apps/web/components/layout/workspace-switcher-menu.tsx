// Workspace switcher and account menu popover wired to shared workspace store and sign-out.
"use client";

import { useActivateWorkspace } from "@autobiz/api-client";
import { useWorkspaceSelectionActions } from "@autobiz/stores";
import { useQueryClient } from "@tanstack/react-query";
import { Check, LogOut, Moon, Plus, Settings, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { signOut } from "@/lib/auth-client";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useLayoutActions, useWorkspaceMenuOpen } from "@/stores/layout";
import { useToastActions } from "@/stores/toast";

export function WorkspaceSwitcherMenu() {
  const open = useWorkspaceMenuOpen();
  const { workspaceMenuClosed, newWorkspaceDialogOpened } = useLayoutActions();
  const { workspaceSelected, workspaceSelectionCleared } = useWorkspaceSelectionActions();
  const { toastPushed } = useToastActions();
  const { workspace, workspaces, user } = useActiveWorkspace();
  const activateMutation = useActivateWorkspace();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") workspaceMenuClosed();
    };
    const onMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        workspaceMenuClosed();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onMouseDown);
    };
  }, [open, workspaceMenuClosed]);

  if (!open) return null;

  const handleSwitchWorkspace = async (targetId: string, targetSlug: string) => {
    workspaceMenuClosed();
    workspaceSelected(targetId);
    try {
      await activateMutation.mutateAsync(targetId);
      router.push(`/w/${targetSlug}`);
    } catch {
      toastPushed({ title: "Could not switch workspace", variant: "error" });
    }
  };

  const handleSignOut = async () => {
    workspaceMenuClosed();
    try {
      await signOut();
    } finally {
      workspaceSelectionCleared();
      queryClient.clear();
      router.replace("/sign-in");
    }
  };

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Workspace and account menu"
      className="absolute bottom-[68px] left-3 z-50 w-[236px] rounded-[16px] border border-ab-line bg-ab-surface p-2 shadow-2xl"
    >
      <div className="px-2.5 py-1.5">
        <p className="truncate text-xs font-medium text-ab-ink">{user?.name || "Account"}</p>
        <p className="truncate text-[11px] text-ab-muted">{user?.email || ""}</p>
      </div>

      <div className="my-1.5 border-t border-ab-line" />

      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ab-gray">
        Workspaces
      </p>
      <div className="max-h-[160px] space-y-0.5 overflow-y-auto">
        {workspaces.map((ws) => {
          const isCurrent = ws.id === workspace?.id;
          return (
            <button
              key={ws.id}
              type="button"
              role="menuitem"
              onClick={() => void handleSwitchWorkspace(ws.id, ws.slug)}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-left text-xs transition-colors",
                isCurrent ? "bg-ab-soft font-medium text-ab-ink" : "text-ab-body hover:bg-ab-soft",
              )}
            >
              <span className="min-w-0 truncate">
                {ws.name}{" "}
                <span className="ml-1 text-[10px] capitalize text-ab-gray">({ws.role})</span>
              </span>
              {isCurrent && <Check className="size-3.5 shrink-0 text-ab-accent" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        role="menuitem"
        onClick={newWorkspaceDialogOpened}
        className="mt-1 flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        <span>New workspace</span>
      </button>

      <div className="my-1.5 border-t border-ab-line" />

      {workspace && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            workspaceMenuClosed();
            router.push(`/w/${workspace.slug}/settings`);
          }}
          className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs text-ab-body transition-colors hover:bg-ab-soft hover:text-ab-ink"
        >
          <Settings className="size-3.5 text-ab-muted" aria-hidden="true" />
          <span>Workspace settings</span>
        </button>
      )}

      <button
        type="button"
        role="menuitem"
        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs text-ab-body transition-colors hover:bg-ab-soft hover:text-ab-ink"
      >
        {theme === "light" ? (
          <Moon className="size-3.5 text-ab-muted" aria-hidden="true" />
        ) : (
          <Sun className="size-3.5 text-ab-muted" aria-hidden="true" />
        )}
        <span>{theme === "light" ? "Switch to dark theme" : "Switch to light theme"}</span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => void handleSignOut()}
        className="flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-xs text-destructive transition-colors hover:bg-destructive/10"
      >
        <LogOut className="size-3.5" aria-hidden="true" />
        <span>Sign out</span>
      </button>
    </div>
  );
}
