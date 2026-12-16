// Owner-only full Members & roles management view (invite, change role, remove, pending invites).
"use client";

import {
  useInviteWorkspaceMember,
  useRemoveWorkspaceMember,
  useUpdateWorkspaceMemberRole,
  useWorkspaceMembers,
} from "@autobiz/api-client";
import { InviteMemberBodySchema, type InviteMemberBody, type WorkspaceRole } from "@autobiz/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail, ShieldAlert, Trash2, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { InputWithIcon } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { formatFutureTime, getInitials } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useToastActions } from "@/stores/toast";

const ROLE_OPTIONS: ReadonlyArray<WorkspaceRole> = ["owner", "editor", "viewer"];

export function MembersSection() {
  const { workspace, user, isOwner } = useActiveWorkspace();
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

  if (!isOwner) {
    return (
      <div className="flex flex-col gap-[16px]">
        <div className="flex flex-col gap-[4px]">
          <h1 className="text-[20px] font-semibold leading-normal text-ab-ink">
            Members &amp; roles
          </h1>
          <p className="text-[13px] text-ab-muted">
            Manage who has Owner, Editor, or Viewer access to this workspace.
          </p>
        </div>
        <div className="rounded-[14px] border border-ab-line bg-ab-surface p-[16px]">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ab-warning" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-[14px] font-semibold text-ab-ink">Owner access required</h2>
              <p className="text-[12px] text-ab-muted">
                Only workspace owners can invite collaborators or modify roles. Your current role is{" "}
                <span className="font-medium capitalize text-ab-ink">{workspace?.role}</span>.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const members = membersQuery.data?.members ?? [];
  const invitations = membersQuery.data?.invitations ?? [];

  const handleInvite = form.handleSubmit(async (values) => {
    try {
      await inviteMutation.mutateAsync(values);
      toastPushed({ title: `Invited ${values.email} as ${values.role}`, variant: "success" });
      form.reset({ email: "", role: "editor" });
    } catch (err) {
      toastPushed({
        title: "Could not send invitation",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  });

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

  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="text-[20px] font-semibold leading-normal text-ab-ink">
          Members &amp; roles
        </h1>
        <p className="text-[13px] text-ab-muted">
          Assign Owner, Editor, or Viewer permissions for {workspace?.name ?? "your workspace"}.
        </p>
      </div>

      <div className="rounded-[14px] border border-ab-line bg-ab-surface p-[14px]">
        <div className="mb-3">
          <h2 className="text-[14px] font-semibold text-ab-ink">Invite collaborator</h2>
          <p className="mt-0.5 text-[12px] text-ab-muted">
            Send a workspace invitation with scoped project permissions.
          </p>
        </div>

        <form onSubmit={handleInvite} className="flex flex-wrap items-start gap-[10px]">
          <div className="min-w-[220px] flex-1 space-y-1">
            <label htmlFor="invite-email" className="sr-only">
              Collaborator email
            </label>
            <InputWithIcon
              id="invite-email"
              type="email"
              icon={<Mail aria-hidden="true" />}
              placeholder="teammate@company.com"
              {...form.register("email")}
            />
            {form.formState.errors.email && (
              <p className="text-[12px] text-ab-status-pink">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="invite-role" className="sr-only">
              Role
            </label>
            <select
              id="invite-role"
              className="h-[42px] rounded-[11px] border border-ab-input-line bg-ab-surface px-3.5 text-[13px] capitalize text-ab-ink outline-none focus:border-ab-chip-selected"
              {...form.register("role")}
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" disabled={inviteMutation.isPending} className="h-[42px] px-5">
            {inviteMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="size-4" aria-hidden="true" />
            )}
            <span>Invite</span>
          </Button>
        </form>
      </div>

      <div className="rounded-[14px] border border-ab-line bg-ab-surface px-[14px] py-[12px]">
        <div className="pb-[8px]">
          <h2 className="text-[14px] font-semibold text-ab-ink">Active members</h2>
          <p className="text-[11px] text-ab-gray">{members.length} members in this workspace</p>
        </div>

        {membersQuery.isLoading ? (
          <div className="space-y-2 border-t border-ab-line pt-2.5">
            <Skeleton className="h-11 rounded-[10px]" />
            <Skeleton className="h-11 rounded-[10px]" />
          </div>
        ) : (
          <div className="flex flex-col">
            {members.map((member) => {
              const isSelf = member.userId === user?.id;
              return (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-t border-ab-line py-[10px]"
                >
                  <div className="flex min-w-0 items-center gap-[10px]">
                    <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-ab-ring text-[11px] font-semibold text-ab-ink">
                      {getInitials(member.user.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-ab-ink">
                        {member.user.name}
                        {isSelf && <span className="ml-1.5 text-[11px] text-ab-gray">(You)</span>}
                      </p>
                      <p className="truncate text-[11px] text-ab-muted">{member.user.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor={`role-${member.id}`} className="sr-only">
                      Role for {member.user.name}
                    </label>
                    <select
                      id={`role-${member.id}`}
                      value={member.role}
                      disabled={isSelf || updateRoleMutation.isPending}
                      onChange={(e) =>
                        void handleRoleChange(member.id, e.target.value as WorkspaceRole)
                      }
                      className="h-[28px] rounded-full border border-ab-line bg-ab-bg px-3 text-[11px] font-medium capitalize text-ab-body outline-none focus:border-ab-border-strong disabled:opacity-60"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>

                    {!isSelf && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Remove ${member.user.name}`}
                        disabled={removeMutation.isPending}
                        onClick={() => void handleRemove(member.id, member.user.name)}
                        className="text-ab-muted hover:text-ab-status-pink"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {invitations.length > 0 && (
        <div className="rounded-[14px] border border-ab-line bg-ab-surface px-[14px] py-[12px]">
          <h2 className="pb-[8px] text-[14px] font-semibold text-ab-ink">Pending invitations</h2>
          <div className="flex flex-col">
            {invitations.map((invite) => (
              <div
                key={invite.id}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-ab-line py-[9px] text-[12px]"
              >
                <div>
                  <p className="font-medium text-ab-ink">{invite.email}</p>
                  <p className="text-[11px] text-ab-gray">
                    Expires {formatFutureTime(invite.expiresAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-ab-line bg-ab-soft px-2.5 py-0.5 text-[11px] capitalize text-ab-body">
                    {invite.role}
                  </span>
                  <StatusPill label={invite.status} tone="orange" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
