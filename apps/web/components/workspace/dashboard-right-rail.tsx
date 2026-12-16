// Right rail on the workspace Home dashboard: AI builds quota + Recent activity (real audit logs).
"use client";

import { useAuditLogs, useWorkspaceMembers } from "@autobiz/api-client";
import type { AuditLog, WorkspaceMember } from "@autobiz/types";
import {
  Calendar,
  CheckCircle2,
  Clapperboard,
  FolderPlus,
  KeyRound,
  Rocket,
  Sparkles,
  UserPlus,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatRelativeTime, getFirstName } from "@/lib/format";
import { DASHBOARD_SAMPLE } from "@/lib/sample/dashboard";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useSettingsActions } from "@/stores/settings";

type FormattedActivity = {
  id: string;
  Icon: typeof Rocket;
  line: string;
  actor: string;
  when: string;
};

function resolveActorName(
  actorId: string | null,
  members: ReadonlyArray<WorkspaceMember>,
  currentUserId?: string,
  currentUserName?: string,
): string {
  if (!actorId) return "Byte";
  const matched = members.find((m) => m.userId === actorId);
  if (matched) return getFirstName(matched.user.name);
  if (currentUserId && actorId === currentUserId) return getFirstName(currentUserName);
  return "Byte";
}

function formatAuditLogActivity(
  log: AuditLog,
  members: ReadonlyArray<WorkspaceMember>,
  currentUserId?: string,
  currentUserName?: string,
): FormattedActivity {
  const meta = log.metadata;
  const actor = resolveActorName(log.actorId, members, currentUserId, currentUserName);
  const when = formatRelativeTime(log.timestamp);

  switch (log.action) {
    case "blueprint.generated": {
      const project = typeof meta.project === "string" ? meta.project : "project";
      const version = meta.version !== undefined ? ` v${String(meta.version)}` : "";
      return {
        id: log.id,
        Icon: Sparkles,
        line: `Generated blueprint${version} for ${project}`,
        actor: "Byte",
        when,
      };
    }
    case "blueprint.approved": {
      const project = typeof meta.project === "string" ? meta.project : "project";
      return {
        id: log.id,
        Icon: CheckCircle2,
        line: `Approved blueprint for ${project}`,
        actor,
        when,
      };
    }
    case "credential.created": {
      const provider = typeof meta.provider === "string" ? meta.provider : "API";
      return {
        id: log.id,
        Icon: KeyRound,
        line: `Updated the ${provider} API key`,
        actor,
        when,
      };
    }
    case "credential.deleted": {
      const provider = typeof meta.provider === "string" ? meta.provider : "API";
      return {
        id: log.id,
        Icon: KeyRound,
        line: `Revoked ${provider} API key`,
        actor,
        when,
      };
    }
    case "member.invited": {
      const email = typeof meta.email === "string" ? meta.email : "a teammate";
      const role = typeof meta.role === "string" ? ` as ${meta.role}` : "";
      return {
        id: log.id,
        Icon: UserPlus,
        line: `Invited ${email}${role}`,
        actor,
        when,
      };
    }
    case "project.created": {
      const name = typeof meta.name === "string" ? meta.name : "new project";
      return {
        id: log.id,
        Icon: FolderPlus,
        line: `Created project ${name}`,
        actor,
        when,
      };
    }
    default:
      return {
        id: log.id,
        Icon: Wrench,
        line: log.action.replaceAll(".", " "),
        actor,
        when,
      };
  }
}

function getSampleActivityIcon(icon: (typeof DASHBOARD_SAMPLE.recentActivity)[number]["icon"]) {
  switch (icon) {
    case "rocket":
      return Rocket;
    case "wrench":
      return Wrench;
    case "clapperboard":
      return Clapperboard;
    case "calendar":
      return Calendar;
    case "user-plus":
      return UserPlus;
  }
}

export function DashboardRightRail() {
  const { workspace, user, isOwner } = useActiveWorkspace();
  const { sectionSelected } = useSettingsActions();
  const auditLogsQuery = useAuditLogs(isOwner ? workspace?.id : null, { limit: 5 });
  const membersQuery = useWorkspaceMembers(isOwner ? workspace?.id : null);

  const logs = auditLogsQuery.data?.logs ?? [];
  const members = membersQuery.data?.members ?? [];

  const activities: ReadonlyArray<FormattedActivity> =
    isOwner && logs.length > 0
      ? logs.slice(0, 5).map((log) => formatAuditLogActivity(log, members, user?.id, user?.name))
      : DASHBOARD_SAMPLE.recentActivity.map((item) => ({
          id: item.id,
          Icon: getSampleActivityIcon(item.icon),
          line: item.line,
          actor: item.actor,
          when: item.when,
        }));

  const used = DASHBOARD_SAMPLE.aiBuilds.used;
  const limit = DASHBOARD_SAMPLE.aiBuilds.limit;
  const pct = Math.round((used / limit) * 100);

  return (
    <aside className="flex w-full shrink-0 flex-col gap-[16px] xl:w-[340px]">
      <div className="flex w-full flex-col gap-[10px] rounded-[16px] border border-ab-line bg-ab-surface p-[16px]">
        <div className="flex w-full items-center justify-between gap-[10px]">
          <h2 className="text-[13px] font-semibold text-ab-ink">AI builds this month</h2>
          <span className="text-[13px] font-medium text-ab-muted">
            {used} of {limit}
          </span>
        </div>

        <ProgressBar
          value={pct}
          tone="green"
          track="soft"
          height={6}
          aria-label={`AI builds this month: ${used} of ${limit}`}
        />

        <div className="flex w-full items-center justify-between gap-[10px]">
          <span className="text-[11px] text-ab-gray">{DASHBOARD_SAMPLE.aiBuilds.resetNote}</span>
          {workspace && (
            <Link
              href={`/w/${workspace.slug}/settings`}
              onClick={() => sectionSelected("billing")}
              className="text-[12px] font-semibold text-ab-ink hover:underline"
            >
              Upgrade
            </Link>
          )}
        </div>
      </div>

      <div className="flex w-full flex-col gap-[14px] rounded-[16px] border border-ab-line bg-ab-surface p-[16px]">
        <div className="flex w-full items-center justify-between gap-[10px]">
          <h2 className="text-[13px] font-semibold text-ab-ink">Recent activity</h2>
          <span className="inline-flex items-center gap-[6px] text-[11px] font-medium text-ab-accent">
            <span className="size-[6px] rounded-full bg-ab-accent" aria-hidden="true" />
            Live
          </span>
        </div>

        <div className="flex w-full flex-col gap-[14px]">
          {activities.map(({ id, Icon, line, actor, when }) => (
            <div key={id} className="flex w-full items-start gap-[10px]">
              <span
                className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-ab-soft text-ab-ink"
                aria-hidden="true"
              >
                <Icon className="size-[14px]" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <p className="text-[12px] leading-[17px] text-ab-body">{line}</p>
                <span className="text-[11px] text-ab-gray">
                  {actor} · {when}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
