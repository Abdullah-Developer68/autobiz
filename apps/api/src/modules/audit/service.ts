// Workspace audit log service (append-only recorder and paginated reader).
import type { AuditLog, ListAuditLogsQuery, ListAuditLogsResponse } from "@autobiz/types";
import { auditRepository } from "./repository";

const DEFAULT_AUDIT_LIMIT = 50;

export type RecordAuditLogInput = {
  workspaceId: string;
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
};

export const auditService = {
  async record(input: RecordAuditLogInput): Promise<AuditLog> {
    return auditRepository.insert({
      workspaceId: input.workspaceId,
      actorId: input.actorId ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      metadata: input.metadata ?? {},
    });
  },

  async list(workspaceId: string, query: ListAuditLogsQuery): Promise<ListAuditLogsResponse> {
    const logs = await auditRepository.listByWorkspace(workspaceId, {
      limit: query.limit ?? DEFAULT_AUDIT_LIMIT,
      action: query.action,
    });

    return { logs };
  },
};
