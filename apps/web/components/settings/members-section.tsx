// Owner-only workspace members & invitations manager (invite, change role, remove).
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/ui/status-pill";
import { formatFutureTime, getInitials } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useToastActions } from "@/stores/toast";

const ROLE_OPTIONS: WorkspaceRole[] = ["owner", "editor", "viewer"];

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
      <div className="rounded-[16px] border border-ab-line bg-ab-surface p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-ab-warning" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ab-ink">Members &amp; roles</h2>
            <p className="text-sm text-ab-muted">
              Only workspace owners can view invitations, invite new collaborators, or modify member
              roles. Your current role is <span className="font-medium capitalize text-ab-ink">{workspace?.role}</span>.
            </p>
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
    <div className="space-y-4">
      {/* Invite card */}
      <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-ab-ink">Invite collaborator</h2>
          <p className="mt-0.5 text-xs text-ab-muted">
            Assign Owner, Editor, or Viewer permissions for {workspace?.name}.
          </p>
        </div>

        <form onSubmit={handleInvite} className="flex flex-wrap items-start gap-3">
          <div className="min-w-[220px] flex-1 space-y-1">
            <label htmlFor="invite-email" className="sr-only">
              Collaborator email
            </label>
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ab-gray"
              />
              <Input
                id="invite-email"
                type="email"
                placeholder="teammate@company.com"
                className="pl-10"
                {...form.register("email")}
              />
            </div>
            {form.formState.errors.email && (
              <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="invite-role" className="sr-only">
              Role
            </label>
            <select
              id="invite-role"
              className="h-10 rounded-[11px] border border-ab-line bg-ab-bg px-3 text-sm capitalize text-ab-ink focus:border-ab-accent focus:outline-none"
              {...form.register("role")}
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" disabled={inviteMutation.isPending} className="h-10 px-5">
            {inviteMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="size-4" aria-hidden="true" />
            )}
            <span>Invite</span>
          </Button>
        </form>
      </div>

      {/* Active members list */}
      <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-ab-ink">Members</h3>
            <p className="text-xs text-ab-muted">{members.length} active workspace members</p>
          </div>
        </div>

        {membersQuery.isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : (
          <div className="divide-y divide-ab-line">
            {members.map((member) => {
              const isSelf = member.userId === user?.id;
              return (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-ab-line bg-ab-soft text-xs font-semibold text-ab-ink">
                      {getInitials(member.user.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ab-ink">
                        {member.user.name}
                        {isSelf && <span className="ml-1.5 text-xs text-ab-gray">(You)</span>}
                      </p>
                      <p className="truncate text-xs text-ab-muted">{member.user.email}</p>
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
                      className="h-8 rounded-full border border-ab-line bg-ab-bg px-3 text-xs capitalize text-ab-ink focus:border-ab-accent focus:outline-none disabled:opacity-60"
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
                        size="icon-sm"
                        aria-label={`Remove ${member.user.name}`}
                        disabled={removeMutation.isPending}
                        onClick={() => void handleRemove(member.id, member.user.name)}
                        className="text-ab-muted hover:text-destructive"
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

      {/* Pending invitations */}
      {invitations.length > 0 && (
        <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
          <h3 className="mb-3 text-sm font-semibold text-ab-ink">Pending invitations</h3>
          <div className="divide-y divide-ab-line">
            {invitations.map((invite) => (
              <div
                key={invite.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-medium text-ab-ink">{invite.email}</p>
                  <p className="text-[11px] text-ab-gray">
                    Expires {formatFutureTime(invite.expiresAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-ab-line bg-ab-soft px-2.5 py-0.5 capitalize text-ab-body">
                    {invite.role}
                  </span>
                  <StatusPill label={invite.status} tone="warning" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
