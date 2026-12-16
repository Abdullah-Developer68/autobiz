// Blueprint review view (ui_blueprint): header with status pill + version tabs + Compare diff,
// 3-column Pages & routes / Data tables / Roles & access cards, and bottom change/approve bar.
"use client";

import { useApproveBlueprint, useBlueprints, useProject } from "@autobiz/api-client";
import type { BlueprintPage, BlueprintRecord, BlueprintStatus } from "@autobiz/types";
import {
  ArrowUp,
  Database,
  GitCompareArrows,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  Route,
  Shield,
  Sparkles,
  Table2,
  Wrench,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import {
  useBlueprintActions,
  useBlueprintRevisionInput,
  useLiveBlueprint,
  useSelectedBlueprintId,
} from "@/stores/blueprint";
import { useActiveThreadId } from "@/stores/chat";
import { useActiveProjectId } from "@/stores/project";
import { useToastActions } from "@/stores/toast";

function getBlueprintStatusMeta(status: BlueprintStatus): {
  label: string;
  tone: "orange" | "green" | "gray";
} {
  switch (status) {
    case "draft":
      return { label: "Ready for review", tone: "orange" };
    case "approved":
      return { label: "Approved", tone: "green" };
    case "superseded":
      return { label: "Superseded", tone: "gray" };
  }
}

function inferRouteRole(page: BlueprintPage): string | null {
  if (!page.protected) return null;
  if (page.route.startsWith("/admin")) return "Staff";
  if (page.route.startsWith("/account")) return "Customer";
  return "Member";
}

function computeDiffSummary(current: BlueprintRecord, previous: BlueprintRecord): string[] {
  const changes: string[] = [];
  const prevRoutes = new Set(previous.content.pages.map((p) => p.route));
  for (const page of current.content.pages) {
    if (!prevRoutes.has(page.route)) {
      changes.push(`+ ${page.name} page`);
    }
  }
  const prevTables = new Map(previous.content.dataModel.map((t) => [t.table, t]));
  for (const table of current.content.dataModel) {
    const prevTable = prevTables.get(table.table);
    if (!prevTable) continue;
    for (const field of table.fields) {
      const prevField = prevTable.fields.find((f) => f.name === field.name);
      if (prevField && !prevField.required && field.required) {
        changes.push(`${table.table}.${field.name} is now required`);
      }
    }
  }
  return changes;
}

const ROLE_HINTS: Record<string, string> = {
  Owner: "Amina · full access",
  Staff: "Kitchen team · 2 people",
  Customer: "Signed-in shoppers",
};

export function BlueprintPanel() {
  const projectId = useActiveProjectId();
  const selectedId = useSelectedBlueprintId();
  const liveBlueprint = useLiveBlueprint();
  const revisionInput = useBlueprintRevisionInput();
  const { blueprintVersionSelected, revisionInputChanged, revisionSubmitted } =
    useBlueprintActions();
  const { toastPushed } = useToastActions();
  const { canEdit } = useActiveWorkspace();
  const { submitPrompt, followRun, isRunning } = useAgentRunner();
  const activeThreadId = useActiveThreadId();

  const [compareOpen, setCompareOpen] = useState(true);

  const projectQuery = useProject(projectId);
  const blueprintsQuery = useBlueprints(projectId);
  const approveMutation = useApproveBlueprint(projectId ?? "");

  // Merge live streamed blueprint with persisted versions sorted newest first.
  const versions: BlueprintRecord[] = useMemo(() => {
    const serverList = blueprintsQuery.data?.blueprints ?? [];
    if (liveBlueprint && !serverList.some((b) => b.id === liveBlueprint.id)) {
      return [liveBlueprint, ...serverList].sort((a, b) => b.version - a.version);
    }
    return [...serverList].sort((a, b) => b.version - a.version);
  }, [blueprintsQuery.data?.blueprints, liveBlueprint]);

  const versionsAsc = useMemo(() => [...versions].reverse(), [versions]);

  const activeBlueprint: BlueprintRecord | null = useMemo(() => {
    if (selectedId) {
      const found = versions.find((v) => v.id === selectedId);
      if (found) return found;
    }
    return versions[0] ?? projectQuery.data?.latestBlueprint ?? null;
  }, [selectedId, versions, projectQuery.data?.latestBlueprint]);

  const previousBlueprint: BlueprintRecord | null = useMemo(() => {
    if (!activeBlueprint) return null;
    return versions.find((v) => v.version === activeBlueprint.version - 1) ?? null;
  }, [activeBlueprint, versions]);

  const addedRoutes = useMemo(() => {
    if (!activeBlueprint || !previousBlueprint || !compareOpen) return new Set<string>();
    const prev = new Set(previousBlueprint.content.pages.map((p) => p.route));
    return new Set(
      activeBlueprint.content.pages.filter((p) => !prev.has(p.route)).map((p) => p.route),
    );
  }, [activeBlueprint, previousBlueprint, compareOpen]);

  const diffItems = useMemo(() => {
    if (!activeBlueprint || !previousBlueprint) return [];
    return computeDiffSummary(activeBlueprint, previousBlueprint);
  }, [activeBlueprint, previousBlueprint]);

  const handleApprove = async () => {
    if (!activeBlueprint || !canEdit) return;
    try {
      const result = await approveMutation.mutateAsync({
        blueprintId: activeBlueprint.id,
        threadId: activeThreadId ?? undefined,
      });
      const { provisioning } = result;
      toastPushed({
        title: `Blueprint v${result.blueprint.version} approved`,
        description: provisioning.message,
        variant: provisioning.status === "failed" ? "error" : "success",
      });
      // The website build streams into the chat and the Code / Preview tabs
      if (provisioning.runId && provisioning.threadId) {
        followRun({
          runId: provisioning.runId,
          threadId: provisioning.threadId,
          prompt: `Build the website from blueprint v${result.blueprint.version}`,
          kind: "build",
        });
      }
    } catch (err) {
      toastPushed({
        title: "Could not approve blueprint",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  const handleRevisionSubmit = (e: FormEvent) => {
    e.preventDefault();
    const prompt = revisionInput.trim();
    if (!prompt || !canEdit || isRunning) return;
    revisionSubmitted();
    void submitPrompt(prompt, { target: "blueprint" });
  };

  const handleRegenerate = () => {
    if (!activeBlueprint || !canEdit || isRunning) return;
    void submitPrompt(
      activeBlueprint.sourcePrompt ||
        `Regenerate the blueprint for ${projectQuery.data?.project.name ?? "this project"}`,
      { target: "blueprint" },
    );
  };

  if (projectQuery.isLoading || blueprintsQuery.isLoading) {
    return (
      <section aria-label="Blueprint" className="flex flex-1 flex-col bg-[#141414] p-6">
        <Skeleton className="h-9 w-72" />
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-[16px]" />
          <Skeleton className="h-80 rounded-[16px]" />
          <Skeleton className="h-80 rounded-[16px]" />
        </div>
      </section>
    );
  }

  if (!activeBlueprint) {
    return (
      <section
        aria-label="Blueprint"
        className="flex flex-1 flex-col items-center justify-center bg-[#141414] p-8 text-center"
      >
        <div className="max-w-sm space-y-3 rounded-[20px] border border-ab-line bg-ab-bg p-8">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-ab-accent-soft text-ab-accent">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-ab-ink">No blueprint yet</h2>
          <p className="text-[13px] leading-[19px] text-ab-muted">
            Send a prompt to Byte in the chat panel to generate your first structured Next.js,
            Convex, and Clerk application blueprint.
          </p>
        </div>
      </section>
    );
  }

  const projectName = projectQuery.data?.project.name ?? activeBlueprint.content.appName;
  const { content } = activeBlueprint;
  const statusMeta = getBlueprintStatusMeta(activeBlueprint.status);
  const isApproved = activeBlueprint.status === "approved";
  const isSuperseded = activeBlueprint.status === "superseded";
  const approveDisabled = !canEdit || isRunning || isSuperseded || approveMutation.isPending;

  return (
    <section
      aria-label="Blueprint"
      className="flex h-full min-h-0 flex-1 flex-col justify-between bg-[#141414] p-4 @min-[840px]:p-6"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-[18px] overflow-y-auto pr-0.5">
        {/* Header row */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[20px] font-semibold text-ab-ink">
                {projectName} · Blueprint v{activeBlueprint.version}
              </h1>
              <StatusPill
                data-testid="blueprint-status"
                label={statusMeta.label}
                tone={statusMeta.tone}
                className="h-[22px] text-[11px]"
              />
            </div>
            <p className="text-[13px] text-ab-muted">{content.summary}</p>
          </div>

          <div className="flex items-center gap-2">
            {versionsAsc.length > 0 && (
              <div
                role="tablist"
                aria-label="Blueprint versions"
                className="inline-flex h-[34px] items-center gap-0.5 rounded-full border border-ab-line bg-[#141414] p-[3px]"
              >
                {versionsAsc.map((version) => {
                  const active = version.id === activeBlueprint.id;
                  return (
                    <button
                      key={version.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => blueprintVersionSelected(version.id)}
                      className={cn(
                        "inline-flex h-full items-center rounded-full px-3 text-[12px] font-medium transition-colors",
                        active ? "bg-ab-raised text-ab-ink" : "text-ab-muted hover:text-ab-ink",
                      )}
                    >
                      v{version.version}
                    </button>
                  );
                })}
              </div>
            )}

            {previousBlueprint && (
              <button
                type="button"
                aria-pressed={compareOpen}
                onClick={() => setCompareOpen((v) => !v)}
                className={cn(
                  "inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors",
                  compareOpen
                    ? "border-ab-ring bg-ab-surface text-ab-ink"
                    : "border-ab-line bg-transparent text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
                )}
              >
                <GitCompareArrows className="size-3.5" aria-hidden="true" />
                <span>Compare v{previousBlueprint.version}</span>
              </button>
            )}
          </div>
        </div>

        {/* 3-column overview cards matching ui_blueprint.png */}
        <div className="grid grid-cols-1 items-start gap-3 @min-[680px]:grid-cols-3">
          {/* Column 1: Pages & routes */}
          <div className="flex flex-col gap-3 rounded-[16px] border border-ab-line bg-ab-bg p-3.5 @min-[840px]:p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-ab-ink">
                <Route className="size-4 text-ab-muted" aria-hidden="true" />
                <span>Pages &amp; routes</span>
              </div>
              <span className="text-[12px] text-ab-gray">{content.pages.length} pages</span>
            </div>

            <div className="flex flex-col divide-y divide-ab-line/70">
              {content.pages.map((page) => {
                const roleLabel = inferRouteRole(page);
                const isNew = addedRoutes.has(page.route);
                return (
                  <div
                    key={page.route}
                    className="flex items-center justify-between gap-1.5 py-2.5 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-[13px] font-semibold text-ab-ink">
                        {page.route}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-ab-gray">{page.name}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {isNew && (
                        <span className="inline-flex h-[20px] items-center rounded-full border border-[#38573F] bg-[#1E2D22] px-1.5 text-[10.5px] font-medium text-ab-accent">
                          v{activeBlueprint.version}
                        </span>
                      )}
                      {roleLabel && (
                        <span className="inline-flex h-[21px] items-center gap-1 rounded-full border border-ab-line bg-ab-surface px-1.5 text-[10.5px] text-ab-muted">
                          <Lock className="size-2.5 text-ab-gray" aria-hidden="true" />
                          <span>{roleLabel}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Column 2: Data tables */}
          <div className="flex flex-col gap-3 rounded-[16px] border border-ab-line bg-ab-bg p-3.5 @min-[840px]:p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-ab-ink">
                <Database className="size-4 text-ab-muted" aria-hidden="true" />
                <span>Data tables</span>
              </div>
              <span className="text-[12px] text-ab-gray">{content.dataModel.length} tables</span>
            </div>

            <div className="flex flex-col divide-y divide-ab-line/70">
              {content.dataModel.map((table) => (
                <div key={table.table} className="py-2.5 first:pt-1 last:pb-1">
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ab-ink">
                    <Table2 className="size-3.5 text-ab-gray" aria-hidden="true" />
                    <span>{table.table}</span>
                  </div>
                  <p className="mt-1 font-mono text-[11.5px] leading-[18px] text-ab-gray">
                    {table.fields.map((f) => f.name).join(" · ")}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: Roles & access + Changed since v(N-1) */}
          <div className="flex flex-col gap-3 rounded-[16px] border border-ab-line bg-ab-bg p-3.5 @min-[840px]:p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-ab-ink">
                <Shield className="size-4 text-ab-muted" aria-hidden="true" />
                <span>Roles &amp; access</span>
              </div>
              <span className="text-[12px] text-ab-gray">{content.roles.length} roles</span>
            </div>

            <div className="flex flex-col divide-y divide-ab-line/70">
              {content.roles.map((role) => (
                <div key={role.name} className="py-2.5 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-ab-ink">{role.name}</span>
                    {ROLE_HINTS[role.name] && (
                      <span className="text-[11.5px] text-ab-gray">{ROLE_HINTS[role.name]}</span>
                    )}
                  </div>
                  <p className="mt-1 text-[12px] leading-[17px] text-ab-muted">
                    {role.permissions.join(" · ")}
                  </p>
                </div>
              ))}
            </div>

            {compareOpen && previousBlueprint && diffItems.length > 0 && (
              <div className="mt-1 rounded-[12px] border border-dashed border-ab-line bg-ab-surface/70 p-3">
                <p className="text-[12px] font-semibold text-ab-ink">
                  Changed since v{previousBlueprint.version}
                </p>
                <p className="mt-1 text-[12px] leading-[18px] text-ab-muted">
                  {diffItems.join(" · ")}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom change-request & approve bar */}
      <div className="mt-4 flex shrink-0 flex-col gap-2 pt-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleRevisionSubmit} className="relative flex min-w-[180px] flex-1">
            <input
              type="text"
              value={revisionInput}
              onChange={(e) => revisionInputChanged(e.target.value)}
              disabled={!canEdit || isRunning}
              placeholder='Ask for changes, e.g. "add gift cards"'
              aria-label="Ask for changes to blueprint"
              className="h-[44px] w-full rounded-full border border-ab-line bg-ab-bg pl-4 pr-11 text-[13.5px] text-ab-ink placeholder:text-ab-gray focus:border-ab-ring focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              aria-label="Send blueprint revision"
              disabled={!revisionInput.trim() || !canEdit || isRunning}
              className="absolute right-1.5 top-1/2 inline-flex size-[32px] -translate-y-1/2 items-center justify-center rounded-full bg-ab-surface text-ab-muted transition-colors hover:bg-ab-raised hover:text-ab-ink disabled:opacity-40"
            >
              <ArrowUp className="size-4" aria-hidden="true" />
            </button>
          </form>

          <button
            type="button"
            disabled={!canEdit || isRunning}
            onClick={handleRegenerate}
            className="inline-flex h-[44px] items-center gap-2 rounded-full border border-ab-line bg-ab-bg px-4 text-[13.5px] font-medium text-ab-ink transition-colors hover:bg-ab-soft disabled:opacity-50"
          >
            <RefreshCw className="size-4 text-ab-muted" aria-hidden="true" />
            <span>Regenerate</span>
          </button>

          <button
            type="button"
            aria-label="Approve blueprint"
            disabled={approveDisabled}
            onClick={() => void handleApprove()}
            className="inline-flex h-[44px] items-center gap-2 rounded-full bg-ab-accent px-5 text-[14px] font-semibold text-[#111111] transition-colors hover:bg-ab-accent/90 disabled:opacity-50"
          >
            {approveMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Wrench className="size-4" aria-hidden="true" />
            )}
            <span>{isApproved ? "Approved" : "Approve and build"}</span>
          </button>
        </div>

        <div className="flex items-center justify-end gap-1.5 text-[11.5px] text-ab-gray">
          <Info className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Approving builds a live site in a Daytona sandbox.</span>
        </div>
      </div>
    </section>
  );
}
