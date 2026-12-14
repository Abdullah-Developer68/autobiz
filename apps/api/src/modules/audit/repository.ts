// Append-only persistence layer for workspace audit logs.
import type { AuditLog } from "@autobiz/types";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { auditLogs } from "../../db/schema/index";

type InsertAuditLogInput = {
  workspaceId: string;
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
};

type ListAuditLogsFilter = {
  limit: number;
  action?: string;
};

function toAuditLog(row: typeof auditLogs.$inferSelect): AuditLog {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    actorId: row.actorId,
    action: row.action,
    targetType: row.targetType,
    targetId: row.targetId,
    metadata: row.metadata ?? {},
    timestamp: row.timestamp.toISOString(),
  };
}

export const auditRepository = {
  async insert(input: InsertAuditLogInput): Promise<AuditLog> {
    const [row] = await db
      .insert(auditLogs)
      .values({
        workspaceId: input.workspaceId,
        actorId: input.actorId ?? null,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId ?? null,
        metadata: input.metadata ?? {},
      })
      .returning();

    if (!row) {
      throw new Error("Failed to insert audit log entry");
    }

    return toAuditLog(row);
  },

  async listByWorkspace(workspaceId: string, filter: ListAuditLogsFilter): Promise<AuditLog[]> {
    const conditions = [eq(auditLogs.workspaceId, workspaceId)];
    if (filter.action) {
      conditions.push(eq(auditLogs.action, filter.action));
    }

    const rows = await db
      .select()
      .from(auditLogs)
      .where(and(...conditions))
      .orderBy(desc(auditLogs.timestamp))
      .limit(filter.limit);

    return rows.map(toAuditLog);
  },
};
