// Owner-only append-only workspace audit log table with action filter and JSON export.
"use client";

import { useAuditLogs } from "@autobiz/api-client";
import { Download, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatShortTimestamp } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useAuditActionFilter, useSettingsActions } from "@/stores/settings";

function summarizeMetadata(metadata: Record<string, unknown>): string {
  const entries = Object.entries(metadata);
  if (entries.length === 0) return "—";
  return entries.map(([k, v]) => `${k}: ${String(v)}`).join(" · ");
}

export function AuditLogSection() {
  const { workspace, isOwner } = useActiveWorkspace();
  const actionFilter = useAuditActionFilter();
  const { auditFilterChanged } = useSettingsActions();

  const logsQuery = useAuditLogs(
    isOwner ? workspace?.id : null,
    actionFilter.trim() ? { limit: 100, action: actionFilter.trim() } : { limit: 100 },
  );

  if (!isOwner) {
    return (
      <div className="rounded-[16px] border border-ab-line bg-ab-surface p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-ab-warning" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ab-ink">Audit log</h2>
            <p className="text-sm text-ab-muted">
              Only workspace owners can inspect the append-only workspace audit trail.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const logs = logsQuery.data?.logs ?? [];

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${workspace?.slug ?? "workspace"}-audit-log.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ab-ink">Audit log</h2>
          <p className="mt-0.5 text-xs text-ab-muted">
            Append-only history of member, vault, project, and blueprint approval events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ab-gray"
            />
            <input
              type="text"
              value={actionFilter}
              onChange={(e) => auditFilterChanged(e.target.value)}
              placeholder="Filter action..."
              aria-label="Filter audit actions"
              className="h-8 w-44 rounded-full border border-ab-line bg-ab-bg pl-8 pr-3 text-xs text-ab-ink placeholder:text-ab-gray focus:border-ab-accent focus:outline-none"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void logsQuery.refetch()}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={logs.length === 0}
            onClick={handleExportJson}
          >
            <Download className="size-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </Button>
        </div>
      </div>

      {logsQuery.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : logs.length === 0 ? (
        <p className="py-8 text-center text-xs text-ab-muted">
          No audit events recorded for this filter.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-ab-line text-[11px] font-medium text-ab-gray">
                <th className="pb-2.5 pr-4">Time</th>
                <th className="pb-2.5 pr-4">Action</th>
                <th className="pb-2.5 pr-4">Target</th>
                <th className="pb-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ab-line">
              {logs.map((log) => (
                <tr key={log.id} className="text-ab-body">
                  <td className="whitespace-nowrap py-3 pr-4 text-ab-muted">
                    {formatShortTimestamp(log.timestamp)}
                  </td>
                  <td className="whitespace-nowrap py-3 pr-4">
                    <span className="rounded-full border border-ab-line bg-ab-bg px-2.5 py-0.5 font-mono text-[11px] text-ab-ink">
                      {log.action}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-3 pr-4 font-mono text-[11px] text-ab-muted">
                    {log.targetType}
                    {log.targetId ? ` · ${log.targetId.slice(0, 8)}` : ""}
                  </td>
                  <td className="max-w-[300px] truncate py-3 text-ab-muted">
                    {summarizeMetadata(log.metadata)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
