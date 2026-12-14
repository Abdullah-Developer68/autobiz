// Structured blueprint viewer, version selector, revision bar, and Approve blueprint action.
"use client";

import { useApproveBlueprint, useBlueprints, useProject } from "@autobiz/api-client";
import type { BlueprintFeaturePriority, BlueprintRecord, BlueprintStatus } from "@autobiz/types";
import {
  ArrowUp,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Database,
  FileText,
  Info,
  Layers,
  Loader2,
  Lock,
  Shield,
  Sparkles,
  Table2,
  Wrench,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { formatShortTimestamp } from "@/lib/format";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import {
  useBlueprintActions,
  useBlueprintRevisionInput,
  useBlueprintViewTab,
  useLiveBlueprint,
  useSelectedBlueprintId,
} from "@/stores/blueprint";
import { useActiveProjectId } from "@/stores/project";
import { useToastActions } from "@/stores/toast";

function getBlueprintStatusMeta(status: BlueprintStatus): {
  label: string;
  tone: "warning" | "success" | "muted";
} {
  switch (status) {
    case "draft":
      return { label: "Ready for review", tone: "warning" };
    case "approved":
      return { label: "Approved", tone: "success" };
    case "superseded":
      return { label: "Superseded", tone: "muted" };
  }
}

function getPriorityTone(priority: BlueprintFeaturePriority): string {
  switch (priority) {
    case "must":
      return "border-ab-accent-border bg-ab-accent-soft text-ab-accent";
    case "should":
      return "border-ab-info/30 bg-ab-info-soft text-ab-info";
    case "could":
      return "border-ab-line bg-ab-soft text-ab-muted";
  }
}

export function BlueprintPanel() {
  const projectId = useActiveProjectId();
  const selectedId = useSelectedBlueprintId();
  const viewTab = useBlueprintViewTab();
  const liveBlueprint = useLiveBlueprint();
  const revisionInput = useBlueprintRevisionInput();
  const { blueprintVersionSelected, blueprintTabChanged, revisionInputChanged, revisionSubmitted } =
    useBlueprintActions();
  const { toastPushed } = useToastActions();
  const { canEdit } = useActiveWorkspace();
  const { submitPrompt, isRunning } = useAgentRunner();

  const [copiedJson, setCopiedJson] = useState(false);

  const projectQuery = useProject(projectId);
  const blueprintsQuery = useBlueprints(projectId);
  const approveMutation = useApproveBlueprint(projectId ?? "");

  // Merge live streamed blueprint with persisted versions without duplicates.
  const versions: BlueprintRecord[] = useMemo(() => {
    const serverList = blueprintsQuery.data?.blueprints ?? [];
    if (liveBlueprint && !serverList.some((b) => b.id === liveBlueprint.id)) {
      return [liveBlueprint, ...serverList].sort((a, b) => b.version - a.version);
    }
    return [...serverList].sort((a, b) => b.version - a.version);
  }, [blueprintsQuery.data?.blueprints, liveBlueprint]);

  const activeBlueprint: BlueprintRecord | null = useMemo(() => {
    if (selectedId) {
      const found = versions.find((v) => v.id === selectedId);
      if (found) return found;
    }
    return versions[0] ?? projectQuery.data?.latestBlueprint ?? null;
  }, [selectedId, versions, projectQuery.data?.latestBlueprint]);

  const handleApprove = async () => {
    if (!activeBlueprint || !canEdit) return;
    try {
      const result = await approveMutation.mutateAsync(activeBlueprint.id);
      toastPushed({
        title: `Blueprint v${result.blueprint.version} approved`,
        description: result.provisioning.message,
        variant: "success",
      });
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
    void submitPrompt(prompt);
  };

  const handleCopyJson = async () => {
    if (!activeBlueprint) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(activeBlueprint.content, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      toastPushed({ title: "Copy failed", variant: "error" });
    }
  };

  if (projectQuery.isLoading || blueprintsQuery.isLoading) {
    return (
      <section className="flex flex-1 flex-col bg-ab-stage p-5">
        <Skeleton className="h-10 w-64" />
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
      <section className="flex flex-1 flex-col items-center justify-center bg-ab-stage p-8 text-center">
        <div className="max-w-sm space-y-3 rounded-[20px] border border-ab-line bg-ab-bg p-8">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-ab-accent-soft text-ab-accent">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-ab-ink">No blueprint yet</h2>
          <p className="text-xs leading-relaxed text-ab-muted">
            Send a prompt to Byte in the chat panel to generate your first Zod-validated Next.js,
            Convex, and Clerk application blueprint.
          </p>
        </div>
      </section>
    );
  }

  const { content } = activeBlueprint;
  const statusMeta = getBlueprintStatusMeta(activeBlueprint.status);
  const isApproved = activeBlueprint.status === "approved";
  const isSuperseded = activeBlueprint.status === "superseded";
  const approveDisabled = !canEdit || isRunning || isSuperseded || approveMutation.isPending;

  return (
    <section aria-label="Blueprint" className="flex min-w-0 flex-1 flex-col bg-ab-stage">
      {/* Top blueprint toolbar matching blueprint-review.png */}
      <div className="flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-ab-line bg-ab-bg px-4">
        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Blueprint view mode"
            className="inline-flex items-center rounded-full border border-ab-line bg-ab-surface p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === "overview"}
              onClick={() => blueprintTabChanged("overview")}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors",
                viewTab === "overview"
                  ? "border border-ab-accent-border bg-ab-accent-soft text-ab-accent"
                  : "text-ab-muted hover:text-ab-ink",
              )}
            >
              <Layers className="size-3.5" aria-hidden="true" />
              <span>Blueprint</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewTab === "json"}
              onClick={() => blueprintTabChanged("json")}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors",
                viewTab === "json"
                  ? "border border-ab-accent-border bg-ab-accent-soft text-ab-accent"
                  : "text-ab-muted hover:text-ab-ink",
              )}
            >
              <Code2 className="size-3.5" aria-hidden="true" />
              <span>JSON</span>
            </button>
          </div>

          <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-ab-line bg-ab-surface px-3 py-1 font-mono text-[11px] text-ab-muted">
            {content.stack.frontend} · {content.stack.backend} · {content.stack.auth}
          </span>
        </div>

        {/* Version history pill selector */}
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Blueprint versions"
            className="inline-flex items-center rounded-full border border-ab-line bg-ab-surface p-0.5"
          >
            {[...versions]
              .sort((a, b) => a.version - b.version)
              .map((version) => {
                const isSelected = version.id === activeBlueprint.id;
                return (
                  <button
                    key={version.id}
                    type="button"
                    onClick={() => blueprintVersionSelected(version.id)}
                    className={cn(
                      "rounded-full px-2.5 py-1 font-mono text-xs transition-colors",
                      isSelected
                        ? "bg-ab-raised font-semibold text-ab-ink"
                        : "text-ab-muted hover:text-ab-ink",
                    )}
                  >
                    v{version.version}
                  </button>
                );
              })}
          </div>
        </div>
      </div>

      {/* Main blueprint canvas card */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-5">
        <div className="mx-auto flex max-w-[1040px] flex-col gap-5 rounded-[18px] border border-ab-line bg-ab-bg p-5 lg:p-6">
          {/* Header block */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-semibold tracking-tight text-ab-ink">
                  {content.appName} · Blueprint v{activeBlueprint.version}
                </h1>
                <span data-testid="blueprint-status">
                  <StatusPill label={statusMeta.label} tone={statusMeta.tone} />
                </span>
              </div>
              <p className="max-w-2xl text-sm leading-relaxed text-ab-muted">{content.summary}</p>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="rounded-full border border-ab-line bg-ab-surface px-2.5 py-0.5 font-mono text-[11px] text-ab-body">
                  {content.stack.frontend} · {content.stack.backend} · {content.stack.auth}
                </span>
                {content.targetUsers.map((audience) => (
                  <span
                    key={audience}
                    className="rounded-full border border-ab-line bg-ab-soft px-2.5 py-0.5 text-[11px] text-ab-muted"
                  >
                    {audience}
                  </span>
                ))}
              </div>
            </div>

            {viewTab === "json" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyJson()}
              >
                {copiedJson ? (
                  <>
                    <Check className="size-3.5 text-ab-accent" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" aria-hidden="true" />
                    <span>Copy JSON</span>
                  </>
                )}
              </Button>
            )}
          </div>

          {viewTab === "json" ? (
            <pre className="overflow-x-auto rounded-[14px] border border-ab-line bg-ab-stage p-4 font-mono text-xs leading-relaxed text-ab-body">
              {JSON.stringify(content, null, 2)}
            </pre>
          ) : (
            <>
              {/* 3-column primary bento grid matching blueprint-review.png */}
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                {/* Pages & routes */}
                <div className="flex flex-col rounded-[16px] border border-ab-line bg-ab-surface p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-ab-ink">
                      <FileText className="size-4 shrink-0 text-ab-muted" aria-hidden="true" />
                      <span>Pages &amp; routes</span>
                    </h2>
                    <span className="shrink-0 whitespace-nowrap text-xs text-ab-gray">
                      {content.pages.length} pages
                    </span>
                  </div>

                  <div className="space-y-2">
                    {content.pages.map((page) => (
                      <div
                        key={page.route}
                        className="rounded-[12px] border border-ab-line/80 bg-ab-bg/70 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-semibold text-ab-ink">
                              {page.route}
                            </p>
                            <p className="mt-0.5 text-xs font-medium text-ab-body">{page.name}</p>
                          </div>
                          {page.protected && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ab-line bg-ab-surface px-2 py-0.5 text-[10px] font-medium text-ab-muted">
                              <Lock className="size-2.5" aria-hidden="true" />
                              Protected
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-ab-muted">
                          {page.purpose}
                        </p>
                        {page.components.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {page.components.map((comp) => (
                              <span
                                key={comp}
                                className="rounded-md bg-ab-soft px-1.5 py-0.5 font-mono text-[10px] text-ab-gray"
                              >
                                {comp}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Data tables */}
                <div className="flex flex-col rounded-[16px] border border-ab-line bg-ab-surface p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-ab-ink">
                      <Database className="size-4 shrink-0 text-ab-muted" aria-hidden="true" />
                      <span>Data tables</span>
                    </h2>
                    <span className="shrink-0 whitespace-nowrap text-xs text-ab-gray">
                      {content.dataModel.length} tables
                    </span>
                  </div>

                  <div className="space-y-2">
                    {content.dataModel.map((model) => (
                      <div
                        key={model.table}
                        className="rounded-[12px] border border-ab-line/80 bg-ab-bg/70 p-3"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-ab-ink">
                          <Table2 className="size-3.5 text-ab-accent" aria-hidden="true" />
                          <span>{model.table}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {model.fields.map((field) => (
                            <span
                              key={field.name}
                              className="inline-flex items-center gap-1 rounded-md border border-ab-line bg-ab-surface px-1.5 py-0.5 font-mono text-[10px] text-ab-body"
                            >
                              <span>
                                {field.name}
                                {field.required ? "*" : ""}
                              </span>
                              <span className="text-ab-gray">:{field.type}</span>
                              {field.unique && (
                                <span className="text-ab-accent" title="Unique">
                                  uniq
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                        {model.relations.length > 0 && (
                          <p className="mt-2 truncate font-mono text-[10px] text-ab-gray">
                            {model.relations.join(" · ")}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Roles & access */}
                <div className="flex flex-col rounded-[16px] border border-ab-line bg-ab-surface p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-ab-ink">
                      <Shield className="size-4 shrink-0 text-ab-muted" aria-hidden="true" />
                      <span>Roles &amp; access</span>
                    </h2>
                    <span className="shrink-0 whitespace-nowrap text-xs text-ab-gray">
                      {content.roles.length} roles
                    </span>
                  </div>

                  <div className="space-y-2">
                    {content.roles.map((role) => (
                      <div
                        key={role.name}
                        className="rounded-[12px] border border-ab-line/80 bg-ab-bg/70 p-3"
                      >
                        <p className="text-xs font-semibold text-ab-ink">{role.name}</p>
                        <p className="mt-1 text-xs leading-relaxed text-ab-muted">
                          {role.permissions.join(" · ")}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Source prompt note */}
                  <div className="mt-auto pt-3">
                    <div className="rounded-[12px] border border-dashed border-ab-line bg-ab-bg/40 p-3">
                      <p className="text-[11px] font-medium text-ab-body">
                        Source prompt (v{activeBlueprint.version})
                      </p>
                      <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-ab-muted">
                        {activeBlueprint.sourcePrompt}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Secondary 2-column row: Features by priority + Integrations & Acceptance criteria */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-[16px] border border-ab-line bg-ab-surface p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-ab-ink">
                      <Sparkles className="size-4 text-ab-accent" aria-hidden="true" />
                      <span>Features by priority</span>
                    </h2>
                    <span className="text-xs text-ab-gray">{content.features.length} features</span>
                  </div>
                  <div className="space-y-2">
                    {content.features.map((feature) => (
                      <div
                        key={feature.name}
                        className="flex items-start justify-between gap-3 rounded-[12px] border border-ab-line/80 bg-ab-bg/70 p-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ab-ink">{feature.name}</p>
                          <p className="mt-0.5 text-xs text-ab-muted">{feature.description}</p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                            getPriorityTone(feature.priority),
                          )}
                        >
                          {feature.priority}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-4 rounded-[16px] border border-ab-line bg-ab-surface p-4">
                  <div>
                    <h2 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-ab-ink">
                      <Wrench className="size-4 text-ab-muted" aria-hidden="true" />
                      <span>Integrations</span>
                    </h2>
                    <div className="flex flex-wrap gap-1.5">
                      {content.integrations.length > 0 ? (
                        content.integrations.map((item) => (
                          <span
                            key={item}
                            className="rounded-full border border-ab-line bg-ab-bg px-2.5 py-1 text-xs text-ab-body"
                          >
                            {item}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-ab-muted">Core stack only</span>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-ab-line pt-3.5">
                    <h2 className="mb-2.5 text-sm font-semibold text-ab-ink">
                      Acceptance criteria
                    </h2>
                    <ul className="space-y-2">
                      {content.acceptanceCriteria.map((criterion) => (
                        <li
                          key={criterion}
                          className="flex items-start gap-2 text-xs leading-relaxed text-ab-body"
                        >
                          <CheckCircle2
                            className="mt-0.5 size-3.5 shrink-0 text-ab-accent"
                            aria-hidden="true"
                          />
                          <span>{criterion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom sticky revision + Approve blueprint bar matching blueprint-review.png */}
      <div className="shrink-0 border-t border-ab-line bg-ab-bg px-4 py-3.5 lg:px-5">
        <div className="mx-auto flex max-w-[1040px] flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <form onSubmit={handleRevisionSubmit} className="relative flex min-w-[240px] flex-1">
              <input
                type="text"
                value={revisionInput}
                onChange={(e) => revisionInputChanged(e.target.value)}
                disabled={!canEdit || isRunning}
                aria-label="Request blueprint changes"
                placeholder={
                  canEdit
                    ? 'Ask for changes, e.g. "add gift cards" to generate a new version'
                    : "View-only access"
                }
                className="h-11 w-full rounded-full border border-ab-line bg-ab-surface pl-4 pr-12 text-sm text-ab-ink placeholder:text-ab-gray transition-colors focus:border-ab-accent focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                aria-label="Submit revision"
                disabled={!canEdit || isRunning || !revisionInput.trim()}
                className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-ab-raised text-ab-ink transition-colors hover:bg-ab-accent hover:text-ab-on-ink disabled:opacity-40"
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </button>
            </form>

            {isApproved ? (
              <div className="inline-flex h-11 items-center gap-2 rounded-full border border-ab-accent-border bg-ab-accent-soft px-5 text-sm font-semibold text-ab-accent">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>Approved</span>
                {activeBlueprint.approvedAt && (
                  <span className="hidden sm:inline text-xs font-normal text-ab-body">
                    · {formatShortTimestamp(activeBlueprint.approvedAt)}
                  </span>
                )}
              </div>
            ) : (
              <Button
                type="button"
                size="lg"
                disabled={approveDisabled}
                onClick={() => void handleApprove()}
                className="h-11 rounded-full px-6 text-sm font-semibold"
              >
                {approveMutation.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Approving...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    <span>Approve blueprint</span>
                  </>
                )}
              </Button>
            )}
          </div>

          <div className="flex items-center justify-end gap-1.5 text-[11px] text-ab-gray">
            <Info className="size-3.5" aria-hidden="true" />
            <span>
              {!canEdit
                ? "Only workspace editors and owners can approve blueprints."
                : isApproved
                  ? "Blueprint approved · sandbox provisioning is queued for the next milestone."
                  : isSuperseded
                    ? "Select the latest blueprint version to approve it."
                    : "Approving locks this blueprint version and queues sandbox provisioning."}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
