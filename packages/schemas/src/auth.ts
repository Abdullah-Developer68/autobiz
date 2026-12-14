// Auth schemas and GET /api/me response contract.
import { z } from "zod";
import { IsoTimestampSchema, UuidSchema, WorkspaceRoleSchema } from "./common";

export const UserSchema = z.object({
  id: UuidSchema,
  name: z.string().min(1),
  email: z.email(),
  emailVerified: z.boolean(),
  image: z.string().nullable(),
  termsAcceptedAt: IsoTimestampSchema.nullable(),
  termsAcceptedIp: z.string().nullable(),
  createdAt: IsoTimestampSchema,
  updatedAt: IsoTimestampSchema,
});

export const SignUpBodySchema = z.object({
  name: z.string().min(1).max(120),
  email: z.email(),
  password: z.string().min(8).max(128),
  termsAccepted: z.literal(true),
});

export const SignInBodySchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const MeWorkspaceSchema = z.object({
  id: UuidSchema,
  name: z.string().min(1),
  slug: z.string().min(1),
  plan: z.string().min(1),
  role: WorkspaceRoleSchema,
  createdAt: IsoTimestampSchema,
});

export const MeResponseSchema = z.object({
  user: UserSchema,
  activeWorkspaceId: UuidSchema.nullable(),
  workspaces: z.array(MeWorkspaceSchema),
});

export type User = z.infer<typeof UserSchema>;
export type SignUpBody = z.infer<typeof SignUpBodySchema>;
export type SignInBody = z.infer<typeof SignInBodySchema>;
export type MeWorkspace = z.infer<typeof MeWorkspaceSchema>;
export type MeResponse = z.infer<typeof MeResponseSchema>;
