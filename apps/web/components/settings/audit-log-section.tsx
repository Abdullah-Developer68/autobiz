// Owner-only workspace audit log card matching ui_settings.png with real entries and JSON export.
"use client";

import { useAuditLogs, useWorkspaceMembers } from "@autobiz/api-client";
import type { AuditLog, WorkspaceMember } from "@autobiz/types";
import { Download, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveWorkspace } from "@/lib/use-active-workspace";

function formatAuditTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86_400_000);
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    const h = date.getHours();
    const m = String(date.getMinutes()).padStart(2, "0");
    return `Today ${h}:${m}`;
  }
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "User";
  return `${parts[0]} ${parts[parts.length - 1]![0]}.`;
}

function resolveActorLabel(
  log: AuditLog,
  members: ReadonlyArray<WorkspaceMember>,
  currentUserId?: string,
  currentUserName?: string,
): string {
  if (log.action === "blueprint.generated") return "Byte";
  if (!log.actorId) return "System";
  const found = members.find((m) => m.userId === log.actorId);
  if (found) return formatShortName(found.user.name);
  if (currentUserId && log.actorId === currentUserId && currentUserName) {
    return formatShortName(currentUserName);
  }
  return "Member";
}

function describeAuditEvent(log: AuditLog): string {
  const meta = log.metadata;
  switch (log.action) {
    case "blueprint.generated": {
      const project = typeof meta.project === "string" ? meta.project : "project";
      const version = meta.version !== undefined ? ` (v${String(meta.version)})` : "";
      return `Generated blueprint for ${project}${version}`;
    }
    case "blueprint.approved": {
      const project = typeof meta.project === "string" ? meta.project : "project";
      const version = meta.version !== undefined ? ` (v${String(meta.version)})` : "";
      return `Approved ${project} blueprint${version}`;
    }
    case "credential.created": {
      const provider = typeof meta.provider === "string" ? meta.provider : "API";
      return `Added the ${provider} API key`;
    }
    case "credential.deleted": {
      const provider = typeof meta.provider === "string" ? meta.provider : "API";
      return `Revoked the ${provider} API key`;
    }
    case "member.invited": {
      const email = typeof meta.email === "string" ? meta.email : "a member";
      const role = typeof meta.role === "string" ? ` as ${meta.role}` : "";
      return `Invited ${email}${role}`;
    }
    case "member.role_updated": {
      const role = typeof meta.role === "string" ? meta.role : "member";
      return `Updated member role to ${role}`;
    }
    case "member.removed":
      return "Removed a workspace member";
    case "project.created": {
      const name = typeof meta.name === "string" ? meta.name : "project";
      return `Created project ${name}`;
    }
    default: {
      const details = Object.entries(meta)
        .map(([k, v]) => `${k}: ${String(v)}`)
        .join(" · ");
      return details ? `${log.action} (${details})` : log.action.replaceAll(".", " ");
    }
  }
}

export function AuditLogSection() {
  const { workspace, user, isOwner } = useActiveWorkspace();
  const logsQuery = useAuditLogs(isOwner ? workspace?.id : null, { limit: 100 });
  const membersQuery = useWorkspaceMembers(isOwner ? workspace?.id : null);

  if (!isOwner) {
    return (
      <div
        id="audit-log-card"
        className="rounded-[14px] border border-ab-line bg-ab-surface p-[14px]"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ab-warning" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-[14px] font-semibold text-ab-ink">Audit log</h2>
            <p className="text-[12px] text-ab-muted">
              Only workspace owners can inspect or export the append-only workspace audit trail.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const logs = logsQuery.data?.logs ?? [];
  const members = membersQuery.data?.members ?? [];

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
    <div
      id="audit-log-card"
      className="flex w-full flex-col rounded-[14px] border border-ab-line bg-ab-surface px-[14px] py-[12px]"
    >
      <div className="flex w-full items-center gap-[10px] pb-[8px]">
        <h2 className="text-[14px] font-semibold text-ab-ink">Audit log</h2>
        <span className="text-[11px] text-ab-gray">Kept for 90 days</span>
        <span className="flex-1" />

        <Button
          type="button"
          variant="outline"
          size="xs"
          disabled={logs.length === 0}
          onClick={handleExportJson}
          className="h-[28px] gap-[6px] px-[12px] text-[12px]"
        >
          <Download className="size-[14px]" aria-hidden="true" />
          <span>Export JSON</span>
        </Button>
      </div>

      {logsQuery.isLoading ? (
        <div className="space-y-2 border-t border-ab-line pt-2.5">
          <Skeleton className="h-7 rounded-[8px]" />
          <Skeleton className="h-7 rounded-[8px]" />
          <Skeleton className="h-7 rounded-[8px]" />
        </div>
      ) : logs.length === 0 ? (
        <p className="border-t border-ab-line py-6 text-center text-[12px] text-ab-muted">
          No audit events recorded yet.
        </p>
      ) : (
        <div className="flex w-full flex-col">
          {logs.map((log) => (
            <div
              key={log.id}
              className="flex w-full flex-wrap items-center gap-x-[10px] gap-y-1 border-t border-ab-line py-[9px] sm:flex-nowrap"
            >
              <span className="shrink-0 whitespace-nowrap text-[12px] text-ab-gray sm:w-[96px]">
                {formatAuditTime(log.timestamp)}
              </span>
              <span className="shrink-0 truncate text-[12px] font-medium text-ab-ink sm:w-[88px]">
                {resolveActorLabel(log, members, user?.id, user?.name)}
              </span>
              <span className="min-w-0 flex-1 basis-full truncate text-[12px] text-ab-body sm:basis-auto">
                {describeAuditEvent(log)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
