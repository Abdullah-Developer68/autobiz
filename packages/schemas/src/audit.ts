// Workspace audit log schemas.
import { z } from "zod";
import { IsoTimestampSchema, UuidSchema } from "./common";

export const AuditLogSchema = z.object({
  id: UuidSchema,
  workspaceId: UuidSchema,
  actorId: UuidSchema.nullable(),
  action: z.string().min(1),
  targetType: z.string().min(1),
  targetId: z.string().nullable(),
  metadata: z.record(z.string(), z.unknown()),
  timestamp: IsoTimestampSchema,
});

export const ListAuditLogsParamsSchema = z.object({
  id: UuidSchema,
});

export const ListAuditLogsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).optional(),
  action: z.string().min(1).optional(),
});

export const ListAuditLogsResponseSchema = z.object({
  logs: z.array(AuditLogSchema),
});

export type AuditLog = z.infer<typeof AuditLogSchema>;
export type ListAuditLogsParams = z.infer<typeof ListAuditLogsParamsSchema>;
export type ListAuditLogsQuery = z.infer<typeof ListAuditLogsQuerySchema>;
export type ListAuditLogsResponse = z.infer<typeof ListAuditLogsResponseSchema>;
