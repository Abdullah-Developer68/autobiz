// Right column on Workspace Settings (ui_settings.png): Members & roles, Notifications, This month.
"use client";

import {
  useInviteWorkspaceMember,
  useRemoveWorkspaceMember,
  useUpdateWorkspaceMemberRole,
  useWorkspaceMembers,
} from "@autobiz/api-client";
import { InviteMemberBodySchema, type InviteMemberBody, type WorkspaceRole } from "@autobiz/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronDown, Loader2, ShieldAlert, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Switch } from "@/components/ui/switch";
import { getInitials } from "@/lib/format";
import { SETTINGS_SAMPLE } from "@/lib/sample/settings";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import {
  useInviteDialogOpen,
  useNotificationPref,
  useSettingsActions,
} from "@/stores/settings";
import { useToastActions } from "@/stores/toast";
import type { NotificationPreferenceKey } from "@/types/settings";

const ROLE_OPTIONS: ReadonlyArray<WorkspaceRole> = ["owner", "editor", "viewer"];

const NOTIFICATION_ROWS: ReadonlyArray<{
  key: NotificationPreferenceKey;
  label: string;
}> = [
  { key: "buildStatus", label: "Build finished or failed" },
  { key: "postsApproval", label: "Posts waiting for approval" },
  { key: "weeklyAnalytics", label: "Weekly analytics report" },
];

function formatShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "User";
  return `${parts[0]} ${parts[parts.length - 1]![0]}.`;
}

function NotificationRow({ prefKey, label }: { prefKey: NotificationPreferenceKey; label: string }) {
  const checked = useNotificationPref(prefKey);
  const { notificationToggled } = useSettingsActions();

  return (
    <div className="flex w-full items-center justify-between gap-[10px]">
      <label
        htmlFor={`rail-notify-${prefKey}`}
        className="flex-1 cursor-pointer text-[12px] text-ab-body select-none"
      >
        {label}
      </label>
      <Switch
        id={`rail-notify-${prefKey}`}
        checked={checked}
        onCheckedChange={(next) => notificationToggled(prefKey, next)}
      />
    </div>
  );
}

export function SettingsRightRail() {
  const { workspace, user, isOwner } = useActiveWorkspace();
  const inviteDialogOpen = useInviteDialogOpen();
  const { inviteDialogOpened, inviteDialogClosed } = useSettingsActions();
  const { toastPushed } = useToastActions();

  const workspaceId = workspace?.id ?? "";
  const membersQuery = useWorkspaceMembers(isOwner ? workspaceId : null);
  const inviteMutation = useInviteWorkspaceMember(workspaceId);
  const updateRoleMutation = useUpdateWorkspaceMemberRole(workspaceId);
  const removeMutation = useRemoveWorkspaceMember(workspaceId);

  const form = useForm<InviteMemberBody>({
    resolver: zodResolver(InviteMemberBodySchema),
    defaultValues: { email: "", role: "editor" },
  });

  const members = membersQuery.data?.members ?? [];

  const handleRoleChange = async (memberId: string, role: WorkspaceRole) => {
    try {
      await updateRoleMutation.mutateAsync({ memberId, body: { role } });
      toastPushed({ title: `Updated role to ${role}`, variant: "success" });
    } catch (err) {
      toastPushed({
        title: "Could not update role",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  const handleRemove = async (memberId: string, memberName: string) => {
    try {
      await removeMutation.mutateAsync(memberId);
      toastPushed({ title: `Removed ${memberName}`, variant: "success" });
    } catch (err) {
      toastPushed({
        title: "Could not remove member",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  const handleInvite = form.handleSubmit(async (values) => {
    try {
      await inviteMutation.mutateAsync(values);
      toastPushed({ title: `Invited ${values.email} as ${values.role}`, variant: "success" });
      form.reset({ email: "", role: "editor" });
      inviteDialogClosed();
    } catch (err) {
      toastPushed({
        title: "Could not send invitation",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  });

  return (
    <aside className="flex w-full shrink-0 flex-col gap-[16px] xl:w-[272px] 2xl:w-[300px]">
      <div className="flex w-full flex-col gap-[10px] rounded-[14px] border border-ab-line bg-ab-surface p-[14px]">
        <div className="flex w-full items-center justify-between gap-[10px]">
          <h2 className="text-[14px] font-semibold text-ab-ink">Members &amp; roles</h2>
          {isOwner && (
            <button
              type="button"
              onClick={inviteDialogOpened}
              className="text-[12px] font-medium text-ab-ink hover:underline"
            >
              Invite
            </button>
          )}
        </div>

        {isOwner ? (
          members.length > 0 ? (
            <div className="flex w-full flex-col gap-[10px]">
              {members.slice(0, 5).map((member) => {
                const isSelf = member.userId === user?.id;
                const roleLabel =
                  member.role.charAt(0).toUpperCase() + member.role.slice(1);

                return (
                  <div key={member.id} className="flex w-full items-center gap-[10px]">
                    <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-ab-ring text-[10px] font-semibold text-ab-ink">
                      {getInitials(member.user.name)}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ab-ink">
                      {formatShortName(member.user.name)}
                    </span>

                    {isSelf ? (
                      <span
                        title="Owners cannot demote themselves"
                        className="inline-flex h-[24px] shrink-0 items-center gap-[4px] rounded-full border border-ab-line px-[8px] text-[11px] font-medium text-ab-body"
                      >
                        <span>{roleLabel}</span>
                        <ChevronDown className="size-[11px] text-ab-gray" aria-hidden="true" />
                      </span>
                    ) : (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            disabled={updateRoleMutation.isPending || removeMutation.isPending}
                            aria-label={`Change role for ${member.user.name}`}
                            className="inline-flex h-[24px] shrink-0 items-center gap-[4px] rounded-full border border-ab-line px-[8px] text-[11px] font-medium text-ab-body transition-colors hover:border-ab-border-strong hover:text-ab-ink disabled:opacity-60"
                          >
                            <span>{roleLabel}</span>
                            <ChevronDown className="size-[11px] text-ab-gray" aria-hidden="true" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[150px]">
                          {ROLE_OPTIONS.map((role) => (
                            <DropdownMenuItem
                              key={role}
                              onSelect={() => void handleRoleChange(member.id, role)}
                              className="justify-between capitalize"
                            >
                              <span>{role}</span>
                              {member.role === role && (
                                <Check className="size-3.5 text-ab-accent" aria-hidden="true" />
                              )}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onSelect={() => void handleRemove(member.id, member.user.name)}
                            className="text-ab-status-pink focus:text-ab-status-pink"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[12px] text-ab-muted">Loading workspace members...</p>
          )
        ) : (
          <div className="flex w-full items-center gap-[10px]">
            <span className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-ab-ring text-[10px] font-semibold text-ab-ink">
              {getInitials(user?.name ?? "U")}
            </span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ab-ink">
              {formatShortName(user?.name ?? "Member")}
            </span>
            <span className="inline-flex h-[24px] shrink-0 items-center rounded-full border border-ab-line px-[8px] text-[11px] font-medium capitalize text-ab-body">
              {workspace?.role ?? "member"}
            </span>
          </div>
        )}
      </div>

      <div className="flex w-full flex-col gap-[10px] rounded-[14px] border border-ab-line bg-ab-surface p-[14px]">
        <h2 className="text-[14px] font-semibold text-ab-ink">Notifications</h2>

        {NOTIFICATION_ROWS.map((row) => (
          <NotificationRow key={row.key} prefKey={row.key} label={row.label} />
        ))}

        <div className="flex w-full items-center gap-[5px]">
          <ShieldAlert className="size-[12px] shrink-0 text-ab-gray" aria-hidden="true" />
          <p className="text-[11px] leading-[16px] tracking-[-0.01em] text-ab-gray">
            Security alerts are always sent, even when muted.
          </p>
        </div>
      </div>

      <div className="flex w-full flex-col gap-[8px] rounded-[14px] border border-ab-line bg-ab-surface p-[14px]">
        <h2 className="text-[14px] font-semibold text-ab-ink">This month</h2>

        {SETTINGS_SAMPLE.monthlyUsage.map((metric) => (
          <div key={metric.id} className="flex w-full flex-col gap-[8px]">
            <div className="flex w-full items-center justify-between gap-[10px]">
              <span className="text-[12px] text-ab-muted">{metric.label}</span>
              <span className="text-[12px] font-medium text-ab-ink">{metric.valueLabel}</span>
            </div>
            <ProgressBar
              value={metric.percent}
              tone="green"
              track="soft"
              height={6}
              aria-label={`${metric.label}: ${metric.valueLabel}`}
            />
          </div>
        ))}
      </div>

      <Dialog open={inviteDialogOpen} onOpenChange={(next) => !next && inviteDialogClosed()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite workspace member</DialogTitle>
            <DialogDescription>
              Grant Owner, Editor, or Viewer access to {workspace?.name ?? "this workspace"}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleInvite} className="mt-5 space-y-4">
            <Field
              label="Work email"
              htmlFor="rail-invite-email"
              error={form.formState.errors.email?.message}
            >
              <Input
                id="rail-invite-email"
                type="email"
                placeholder="teammate@company.com"
                {...form.register("email")}
              />
            </Field>

            <Field
              label="Role"
              htmlFor="rail-invite-role"
              error={form.formState.errors.role?.message}
            >
              <select
                id="rail-invite-role"
                className="h-[42px] w-full rounded-[11px] border border-ab-input-line bg-ab-surface px-3.5 text-[14px] capitalize text-ab-ink outline-none focus:border-ab-chip-selected"
                {...form.register("role")}
              >
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </Field>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" onClick={inviteDialogClosed}>
                Cancel
              </Button>
              <Button type="submit" disabled={inviteMutation.isPending}>
                {inviteMutation.isPending && (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                <span>Send invite</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
