// Workspace and member management service backed by Better Auth's organization plugin.
import { randomBytes } from "node:crypto";
import type {
  ActivateWorkspaceResponse,
  CreateWorkspaceBody,
  CreateWorkspaceResponse,
  InviteMemberBody,
  InviteMemberResponse,
  ListWorkspaceMembersResponse,
  ListWorkspacesResponse,
  RemoveMemberResponse,
  UpdateMemberRoleBody,
  UpdateMemberRoleResponse,
  WorkspaceInvitation,
  WorkspaceMember,
  WorkspaceRole,
  WorkspaceWithRole,
} from "@autobiz/types";
import { isAPIError } from "better-auth/api";
import { auth } from "../../lib/auth";
import { AppError } from "../../middleware/errors";
import { auditService } from "../audit/service";
import { telemetryService } from "../telemetry/service";
import { workspaceRepository } from "./repository";

function toIso(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return new Date(String(value)).toISOString();
}

function asRole(value: unknown): WorkspaceRole {
  if (value === "owner" || value === "editor" || value === "viewer") {
    return value;
  }
  return "viewer";
}

function slugifyWorkspaceName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return cleaned.length >= 2 ? cleaned : "workspace";
}

function mapOrganizationError(err: unknown): never {
  if (err instanceof AppError) {
    throw err;
  }

  if (isAPIError(err)) {
    const body = err.body as { code?: string; message?: string } | undefined;
    const code = body?.code ?? "WORKSPACE_ERROR";
    const message = body?.message ?? err.message ?? "Workspace operation failed";

    if (
      code === "ORGANIZATION_ALREADY_EXISTS" ||
      code === "ORGANIZATION_SLUG_ALREADY_TAKEN" ||
      code === "USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION" ||
      code === "USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION"
    ) {
      throw new AppError(409, "CONFLICT", message);
    }

    if (code === "ORGANIZATION_NOT_FOUND" || code === "MEMBER_NOT_FOUND") {
      throw new AppError(404, "NOT_FOUND", message);
    }

    const status = err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 400;
    throw new AppError(status, code, message);
  }

  throw err;
}

function isSlugConflictError(err: unknown): boolean {
  if (!isAPIError(err)) {
    return false;
  }
  const code = (err.body as { code?: string } | undefined)?.code;
  return code === "ORGANIZATION_ALREADY_EXISTS" || code === "ORGANIZATION_SLUG_ALREADY_TAKEN";
}

async function resolveUniqueSlug(name: string, explicitSlug?: string): Promise<string> {
  if (explicitSlug) {
    return explicitSlug;
  }

  const base = slugifyWorkspaceName(name);
  const existing = await workspaceRepository.findBySlug(base);
  if (!existing) {
    return base;
  }

  const suffix = randomBytes(3).toString("hex");
  return `${base.slice(0, 52)}-${suffix}`;
}

export const workspaceService = {
  async list(
    headers: Headers,
    userId: string,
    activeWorkspaceId: string | null,
  ): Promise<ListWorkspacesResponse> {
    try {
      const [orgs, rolesByWorkspace] = await Promise.all([
        auth.api.listOrganizations({ headers }),
        workspaceRepository.findRolesByUser(userId),
      ]);

      const workspaces: WorkspaceWithRole[] = (orgs ?? [])
        .map((org) => {
          const raw = org as Record<string, unknown>;
          return {
            id: org.id,
            name: org.name,
            slug: org.slug,
            plan: typeof raw.plan === "string" ? raw.plan : "free",
            role: rolesByWorkspace.get(org.id) ?? "viewer",
            createdAt: toIso(org.createdAt),
          };
        })
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

      return { workspaces, activeWorkspaceId };
    } catch (err) {
      mapOrganizationError(err);
    }
  },

  async create(
    headers: Headers,
    actorId: string,
    body: CreateWorkspaceBody,
  ): Promise<CreateWorkspaceResponse> {
    const trimmedName = body.name.trim();
    if (trimmedName.length < 2) {
      throw new AppError(400, "VALIDATION_ERROR", "Workspace name must be at least 2 characters");
    }

    const explicitSlug = body.slug?.trim();
    let createdOrg: Record<string, unknown> | null = null;

    const maxAttempts = explicitSlug ? 1 : 4;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const slug =
        attempt === 0
          ? await resolveUniqueSlug(trimmedName, explicitSlug)
          : `${slugifyWorkspaceName(trimmedName).slice(0, 52)}-${randomBytes(3).toString("hex")}`;

      try {
        const org = await auth.api.createOrganization({
          headers,
          body: {
            name: trimmedName,
            slug,
          },
        });
        createdOrg = org as Record<string, unknown> | null;
        break;
      } catch (err) {
        if (!explicitSlug && isSlugConflictError(err) && attempt < maxAttempts - 1) {
          continue;
        }
        mapOrganizationError(err);
      }
    }

    if (!createdOrg) {
      throw new AppError(500, "WORKSPACE_CREATE_FAILED", "Failed to create workspace");
    }

    const workspace: WorkspaceWithRole = {
      id: String(createdOrg.id),
      name: String(createdOrg.name),
      slug: String(createdOrg.slug),
      plan: typeof createdOrg.plan === "string" ? createdOrg.plan : "free",
      role: "owner",
      createdAt: toIso(createdOrg.createdAt),
    };

    await auditService.record({
      workspaceId: workspace.id,
      actorId,
      action: "workspace.created",
      targetType: "workspace",
      targetId: workspace.id,
      metadata: {
        name: workspace.name,
        slug: workspace.slug,
      },
    });

    telemetryService.track("workspace_created", {
      distinctId: actorId,
      workspaceId: workspace.id,
      properties: { personal: false, slug: workspace.slug },
    });

    return { workspace };
  },

  async activate(
    headers: Headers,
    workspaceId: string,
    role: WorkspaceRole,
  ): Promise<ActivateWorkspaceResponse> {
    try {
      const org = await auth.api.setActiveOrganization({
        headers,
        body: { organizationId: workspaceId },
      });

      if (!org) {
        throw new AppError(404, "NOT_FOUND", "Workspace not found");
      }

      const raw = org as Record<string, unknown>;
      return {
        activeWorkspaceId: org.id,
        workspace: {
          id: org.id,
          name: org.name,
          slug: org.slug,
          plan: typeof raw.plan === "string" ? raw.plan : "free",
          role,
          createdAt: toIso(org.createdAt),
        },
      };
    } catch (err) {
      mapOrganizationError(err);
    }
  },

  async listMembers(headers: Headers, workspaceId: string): Promise<ListWorkspaceMembersResponse> {
    try {
      const [membersResult, invitationsResult] = await Promise.all([
        auth.api.listMembers({
          headers,
          query: { organizationId: workspaceId },
        }),
        auth.api.listInvitations({
          headers,
          query: { organizationId: workspaceId },
        }),
      ]);

      const rawMembers = (membersResult?.members ?? []) as Array<Record<string, unknown>>;
      const members: WorkspaceMember[] = rawMembers.map((m) => {
        const rawUser = (m.user ?? {}) as Record<string, unknown>;
        return {
          id: String(m.id),
          workspaceId: String(m.organizationId ?? m.workspaceId ?? workspaceId),
          userId: String(m.userId),
          role: asRole(m.role),
          joinedAt: toIso(m.createdAt ?? m.joinedAt),
          user: {
            id: String(rawUser.id ?? m.userId),
            name: String(rawUser.name ?? ""),
            email: String(rawUser.email ?? ""),
            image: typeof rawUser.image === "string" ? rawUser.image : null,
          },
        };
      });

      const rawInvitations = (invitationsResult ?? []) as Array<Record<string, unknown>>;
      const invitations: WorkspaceInvitation[] = rawInvitations.map((inv) => ({
        id: String(inv.id),
        workspaceId: String(inv.organizationId ?? inv.workspaceId ?? workspaceId),
        email: String(inv.email),
        role: asRole(inv.role),
        status: String(inv.status ?? "pending"),
        expiresAt: toIso(inv.expiresAt),
        inviterId: String(inv.inviterId),
      }));

      return { members, invitations };
    } catch (err) {
      mapOrganizationError(err);
    }
  },

  async inviteMember(
    headers: Headers,
    workspaceId: string,
    actorId: string,
    body: InviteMemberBody,
  ): Promise<InviteMemberResponse> {
    try {
      const created = await auth.api.createInvitation({
        headers,
        body: {
          organizationId: workspaceId,
          email: body.email.trim().toLowerCase(),
          role: body.role,
        },
      });

      const raw = created as unknown as Record<string, unknown>;
      const invitation: WorkspaceInvitation = {
        id: String(raw.id),
        workspaceId: String(raw.organizationId ?? raw.workspaceId ?? workspaceId),
        email: String(raw.email),
        role: asRole(raw.role),
        status: String(raw.status ?? "pending"),
        expiresAt: toIso(raw.expiresAt),
        inviterId: String(raw.inviterId ?? actorId),
      };

      await auditService.record({
        workspaceId,
        actorId,
        action: "member.invited",
        targetType: "workspace_invitation",
        targetId: invitation.id,
        metadata: {
          email: invitation.email,
          role: invitation.role,
        },
      });

      return { invitation };
    } catch (err) {
      mapOrganizationError(err);
    }
  },

  async updateMemberRole(
    headers: Headers,
    workspaceId: string,
    actorId: string,
    memberId: string,
    body: UpdateMemberRoleBody,
  ): Promise<UpdateMemberRoleResponse> {
    const target = await workspaceRepository.findMemberById(workspaceId, memberId);
    if (!target) {
      throw new AppError(404, "NOT_FOUND", "Workspace member not found");
    }

    // Prevent leaving a workspace with zero owners.
    if (target.role === "owner" && body.role !== "owner") {
      const ownerCount = await workspaceRepository.countOwners(workspaceId);
      if (ownerCount <= 1) {
        throw new AppError(400, "LAST_OWNER", "Cannot demote the last owner of a workspace");
      }
    }

    try {
      await auth.api.updateMemberRole({
        headers,
        body: {
          organizationId: workspaceId,
          memberId,
          role: body.role,
        },
      });
    } catch (err) {
      mapOrganizationError(err);
    }

    await auditService.record({
      workspaceId,
      actorId,
      action: "member.role_changed",
      targetType: "workspace_member",
      targetId: memberId,
      metadata: {
        targetUserId: target.userId,
        previousRole: target.role,
        newRole: body.role,
      },
    });

    return {
      member: {
        ...target,
        role: body.role,
      },
    };
  },

  async removeMember(
    headers: Headers,
    workspaceId: string,
    actorId: string,
    memberId: string,
  ): Promise<RemoveMemberResponse> {
    const target = await workspaceRepository.findMemberById(workspaceId, memberId);
    if (!target) {
      throw new AppError(404, "NOT_FOUND", "Workspace member not found");
    }

    if (target.role === "owner") {
      const ownerCount = await workspaceRepository.countOwners(workspaceId);
      if (ownerCount <= 1) {
        throw new AppError(400, "LAST_OWNER", "Cannot remove the last owner of a workspace");
      }
    }

    try {
      await auth.api.removeMember({
        headers,
        body: {
          organizationId: workspaceId,
          memberIdOrEmail: memberId,
        },
      });
    } catch (err) {
      mapOrganizationError(err);
    }

    await auditService.record({
      workspaceId,
      actorId,
      action: "member.removed",
      targetType: "workspace_member",
      targetId: memberId,
      metadata: {
        targetUserId: target.userId,
        role: target.role,
        email: target.user.email,
      },
    });

    return {
      removed: true,
      memberId,
    };
  },
};
