// Shared primitives, roles, and the standard API error envelope.
import { z } from "zod";

export const UuidSchema = z.uuid();
export const IsoTimestampSchema = z.string().min(1);

export const WorkspaceRoleSchema = z.enum(["owner", "editor", "viewer"]);
export type WorkspaceRole = z.infer<typeof WorkspaceRoleSchema>;

export const ApiErrorBodySchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  details: z.unknown().optional(),
});

export const ApiErrorEnvelopeSchema = z.object({
  error: ApiErrorBodySchema,
});

export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;
export type ApiErrorEnvelope = z.infer<typeof ApiErrorEnvelopeSchema>;
