// Workspace, membership, and invitation API contracts.
import { z } from "zod";
import { IsoTimestampSchema, UuidSchema, WorkspaceRoleSchema } from "./common";

export const WorkspaceSchema = z.object({
  id: UuidSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
  plan: z.string().min(1),
  createdAt: IsoTimestampSchema,
});

export const WorkspaceWithRoleSchema = WorkspaceSchema.extend({
  role: WorkspaceRoleSchema,
});

export const WorkspaceIdParamsSchema = z.object({
  id: UuidSchema,
});

export const ListWorkspacesResponseSchema = z.object({
  workspaces: z.array(WorkspaceWithRoleSchema),
  activeWorkspaceId: UuidSchema.nullable(),
});

export const CreateWorkspaceBodySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens")
    .optional(),
});

export const CreateWorkspaceResponseSchema = z.object({
  workspace: WorkspaceWithRoleSchema,
});

export const ActivateWorkspaceResponseSchema = z.object({
  activeWorkspaceId: UuidSchema,
  workspace: WorkspaceWithRoleSchema,
});

export const WorkspaceMemberUserSchema = z.object({
  id: UuidSchema,
  name: z.string().min(1),
  email: z.email(),
  image: z.string().nullable(),
});

export const WorkspaceMemberSchema = z.object({
  id: UuidSchema,
  workspaceId: UuidSchema,
  userId: UuidSchema,
  role: WorkspaceRoleSchema,
  joinedAt: IsoTimestampSchema,
  user: WorkspaceMemberUserSchema,
});

export const WorkspaceInvitationSchema = z.object({
  id: UuidSchema,
  workspaceId: UuidSchema,
  email: z.email(),
  role: WorkspaceRoleSchema,
  status: z.string().min(1),
  expiresAt: IsoTimestampSchema,
  inviterId: UuidSchema,
});

export const ListWorkspaceMembersResponseSchema = z.object({
  members: z.array(WorkspaceMemberSchema),
  invitations: z.array(WorkspaceInvitationSchema),
});

export const InviteMemberBodySchema = z.object({
  email: z.email(),
  role: WorkspaceRoleSchema,
});

export const InviteMemberResponseSchema = z.object({
  invitation: WorkspaceInvitationSchema,
});

export const WorkspaceMemberParamsSchema = z.object({
  id: UuidSchema,
  memberId: UuidSchema,
});

export const UpdateMemberRoleBodySchema = z.object({
  role: WorkspaceRoleSchema,
});

export const UpdateMemberRoleResponseSchema = z.object({
  member: WorkspaceMemberSchema,
});

export const RemoveMemberResponseSchema = z.object({
  removed: z.literal(true),
  memberId: UuidSchema,
});

export type Workspace = z.infer<typeof WorkspaceSchema>;
export type WorkspaceWithRole = z.infer<typeof WorkspaceWithRoleSchema>;
export type WorkspaceIdParams = z.infer<typeof WorkspaceIdParamsSchema>;
export type ListWorkspacesResponse = z.infer<typeof ListWorkspacesResponseSchema>;
export type CreateWorkspaceBody = z.infer<typeof CreateWorkspaceBodySchema>;
export type CreateWorkspaceResponse = z.infer<typeof CreateWorkspaceResponseSchema>;
export type ActivateWorkspaceResponse = z.infer<typeof ActivateWorkspaceResponseSchema>;
export type WorkspaceMemberUser = z.infer<typeof WorkspaceMemberUserSchema>;
export type WorkspaceMember = z.infer<typeof WorkspaceMemberSchema>;
export type WorkspaceInvitation = z.infer<typeof WorkspaceInvitationSchema>;
export type ListWorkspaceMembersResponse = z.infer<typeof ListWorkspaceMembersResponseSchema>;
export type InviteMemberBody = z.infer<typeof InviteMemberBodySchema>;
export type InviteMemberResponse = z.infer<typeof InviteMemberResponseSchema>;
export type WorkspaceMemberParams = z.infer<typeof WorkspaceMemberParamsSchema>;
export type UpdateMemberRoleBody = z.infer<typeof UpdateMemberRoleBodySchema>;
export type UpdateMemberRoleResponse = z.infer<typeof UpdateMemberRoleResponseSchema>;
export type RemoveMemberResponse = z.infer<typeof RemoveMemberResponseSchema>;
