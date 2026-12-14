// Encrypted API-key vault schemas (responses expose only last4).
import { z } from "zod";
import { IsoTimestampSchema, UuidSchema } from "./common";

export const ApiCredentialSchema = z.object({
  id: UuidSchema,
  workspaceId: UuidSchema,
  provider: z.string().min(1),
  label: z.string().min(1),
  last4: z.string().min(1).max(4),
  createdBy: UuidSchema.nullable(),
  createdAt: IsoTimestampSchema,
});

export const ListCredentialsParamsSchema = z.object({
  id: UuidSchema,
});

export const ListCredentialsResponseSchema = z.object({
  credentials: z.array(ApiCredentialSchema),
});

export const CreateCredentialBodySchema = z.object({
  provider: z.string().min(1).max(64),
  label: z.string().min(1).max(100),
  secret: z.string().min(4).max(4096),
});

export const CreateCredentialResponseSchema = z.object({
  credential: ApiCredentialSchema,
});

export const DeleteCredentialParamsSchema = z.object({
  id: UuidSchema,
  credentialId: UuidSchema,
});

export const DeleteCredentialResponseSchema = z.object({
  deleted: z.literal(true),
  credentialId: UuidSchema,
});

export type ApiCredential = z.infer<typeof ApiCredentialSchema>;
export type ListCredentialsParams = z.infer<typeof ListCredentialsParamsSchema>;
export type ListCredentialsResponse = z.infer<typeof ListCredentialsResponseSchema>;
export type CreateCredentialBody = z.infer<typeof CreateCredentialBodySchema>;
export type CreateCredentialResponse = z.infer<typeof CreateCredentialResponseSchema>;
export type DeleteCredentialParams = z.infer<typeof DeleteCredentialParamsSchema>;
export type DeleteCredentialResponse = z.infer<typeof DeleteCredentialResponseSchema>;
