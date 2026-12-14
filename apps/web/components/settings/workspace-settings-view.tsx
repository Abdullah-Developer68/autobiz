// Workspace Settings page layout matching workspace-settings.png with left nav and right rail.
"use client";

import { useWorkspaceMembers } from "@autobiz/api-client";
import {
  Building2,
  ClipboardList,
  KeyRound,
  Moon,
  Plus,
  Shield,
  Sun,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status-pill";
import { getInitials } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useLayoutActions } from "@/stores/layout";
import { useSettingsActions, useSettingsSection } from "@/stores/settings";
import type { SettingsSection } from "@/types/settings";
import { AuditLogSection } from "./audit-log-section";
import { MembersSection } from "./members-section";
import { VaultSection } from "./vault-section";

const NAV_ITEMS: ReadonlyArray<{
  id: SettingsSection;
  label: string;
  Icon: typeof Users;
}> = [
  { id: "members", label: "Members & roles", Icon: Users },
  { id: "vault", label: "API keys", Icon: KeyRound },
  { id: "audit", label: "Audit log", Icon: ClipboardList },
  { id: "workspace", label: "Workspace", Icon: Building2 },
];

export function WorkspaceSettingsView() {
  const { workspace, isOwner } = useActiveWorkspace();
  const activeSection = useSettingsSection();
  const { sectionSelected } = useSettingsActions();
  const { newWorkspaceDialogOpened } = useLayoutActions();
  const { theme, setTheme } = useTheme();

  const membersQuery = useWorkspaceMembers(isOwner ? workspace?.id : null);
  const members = membersQuery.data?.members ?? [];

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-ab-bg">
      {/* Top settings header matching workspace-settings.png */}
      <header className="flex h-[56px] shrink-0 items-center justify-between gap-4 border-b border-ab-line px-6">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          {workspace ? (
            <Link
              href={`/w/${workspace.slug}`}
              className="truncate text-ab-muted hover:text-ab-ink"
            >
              {workspace.name} workspace
            </Link>
          ) : (
            <span className="text-ab-muted">Workspace</span>
          )}
          <span className="text-ab-gray">/</span>
          <span className="font-medium text-ab-ink">Settings</span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => sectionSelected("audit")}
        >
          <ClipboardList className="size-3.5" aria-hidden="true" />
          <span>Audit log</span>
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-7 lg:px-8">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-7 lg:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[210px_minmax(0,1fr)_280px]">
          {/* Left settings nav */}
          <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:flex-col">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => sectionSelected(id)}
                  className={cn(
                    "flex h-9 shrink-0 items-center gap-2.5 rounded-[10px] px-3 text-left text-[13px] transition-colors",
                    active
                      ? "bg-ab-soft font-medium text-ab-ink"
                      : "text-ab-muted hover:bg-ab-soft/60 hover:text-ab-ink",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Main settings content (shows selected section + quick overview of vault/audit on desktop) */}
          <main className="space-y-6">
            {activeSection === "workspace" && (
              <div className="space-y-4">
                <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-ab-ink">Workspace overview</h2>
                      <p className="mt-0.5 text-xs text-ab-muted">
                        General details and appearance preferences for your workspace.
                      </p>
                    </div>
                    <StatusPill label={workspace?.plan ?? "free"} tone="success" />
                  </div>

                  <dl className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
                    <div className="rounded-[12px] border border-ab-line bg-ab-bg p-3.5">
                      <dt className="text-ab-gray">Workspace name</dt>
                      <dd className="mt-1 text-sm font-medium text-ab-ink">
                        {workspace?.name ?? "—"}
                      </dd>
                    </div>
                    <div className="rounded-[12px] border border-ab-line bg-ab-bg p-3.5">
                      <dt className="text-ab-gray">Slug</dt>
                      <dd className="mt-1 font-mono text-sm text-ab-ink">
                        {workspace?.slug ?? "—"}
                      </dd>
                    </div>
                    <div className="rounded-[12px] border border-ab-line bg-ab-bg p-3.5">
                      <dt className="text-ab-gray">Your role</dt>
                      <dd className="mt-1 text-sm font-medium capitalize text-ab-ink">
                        {workspace?.role ?? "—"}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ab-line pt-4">
                    <div>
                      <p className="text-xs font-medium text-ab-ink">Theme</p>
                      <p className="text-[11px] text-ab-muted">
                        Switch between AutoBiz dark studio (default) and light mode.
                      </p>
                    </div>
                    <div className="inline-flex rounded-full border border-ab-line bg-ab-bg p-0.5">
                      <button
                        type="button"
                        onClick={() => setTheme("dark")}
                        className={cn(
                          "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs transition-colors",
                          theme !== "light"
                            ? "bg-ab-raised font-medium text-ab-ink"
                            : "text-ab-muted hover:text-ab-ink",
                        )}
                      >
                        <Moon className="size-3.5" aria-hidden="true" />
                        <span>Dark</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheme("light")}
                        className={cn(
                          "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs transition-colors",
                          theme === "light"
                            ? "bg-ab-raised font-medium text-ab-ink"
                            : "text-ab-muted hover:text-ab-ink",
                        )}
                      >
                        <Sun className="size-3.5" aria-hidden="true" />
                        <span>Light</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-[16px] border border-ab-line bg-ab-surface p-5">
                  <div>
                    <h3 className="text-sm font-semibold text-ab-ink">Create another workspace</h3>
                    <p className="mt-0.5 text-xs text-ab-muted">
                      Isolate client projects, team permissions, and API vault credentials.
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={newWorkspaceDialogOpened}>
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>New workspace</span>
                  </Button>
                </div>
              </div>
            )}

            {activeSection === "members" && (
              <>
                <MembersSection />
                <VaultSection />
                <AuditLogSection />
              </>
            )}

            {activeSection === "vault" && <VaultSection />}
            {activeSection === "audit" && <AuditLogSection />}
          </main>

          {/* Right summary rail matching workspace-settings.png */}
          <aside className="hidden space-y-4 xl:block">
            <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ab-ink">Members &amp; roles</h3>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => sectionSelected("members")}
                    className="text-xs font-medium text-ab-accent hover:underline"
                  >
                    Manage
                  </button>
                )}
              </div>

              <div className="mt-4 space-y-3">
                {isOwner && members.length > 0 ? (
                  members.slice(0, 5).map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-ab-line bg-ab-soft text-[11px] font-semibold text-ab-ink">
                          {getInitials(m.user.name)}
                        </span>
                        <span className="truncate text-ab-body">{m.user.name}</span>
                      </div>
                      <span className="rounded-full border border-ab-line bg-ab-bg px-2.5 py-0.5 text-[11px] capitalize text-ab-muted">
                        {m.role}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-ab-muted">
                    Role: <span className="capitalize text-ab-ink">{workspace?.role ?? "—"}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-ab-ink">
                <Shield className="size-4 text-ab-accent" aria-hidden="true" />
                <span>Vault security</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ab-muted">
                All workspace API keys are encrypted at rest with AES-256-GCM and restricted to
                workspace owners. Every member, key, and blueprint action is written to the
                append-only audit log.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
