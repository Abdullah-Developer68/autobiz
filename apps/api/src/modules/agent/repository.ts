// Drizzle repository for agent runs and replayable SSE event rows.
import type { AgentRun, AgentRunEventType, AgentRunKind } from "@autobiz/types";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import { db } from "../../db/client";
import { agentRunEvents, agentRuns } from "../../db/schema/index";
import type { PersistedRunEvent } from "../../types/agent";

function toAgentRun(row: typeof agentRuns.$inferSelect): AgentRun {
  return {
    id: row.id,
    projectId: row.projectId,
    threadId: row.threadId,
    kind: row.kind,
    status: row.status,
    currentStep: row.currentStep,
    error: row.error,
    attempts: row.attempts,
    createdAt: row.createdAt.toISOString(),
    finishedAt: row.finishedAt ? row.finishedAt.toISOString() : null,
  };
}

function toPersistedEvent(row: typeof agentRunEvents.$inferSelect): PersistedRunEvent {
  return {
    id: row.id,
    runId: row.runId,
    type: row.type,
    payload: row.payload,
    createdAt: row.createdAt.toISOString(),
  };
}

export const agentRepository = {
  async createRun(input: {
    projectId: string;
    threadId: string;
    kind: AgentRunKind;
  }): Promise<AgentRun> {
    const [row] = await db
      .insert(agentRuns)
      .values({
        projectId: input.projectId,
        threadId: input.threadId,
        kind: input.kind,
        status: "queued",
      })
      .returning();

    if (!row) {
      throw new Error("Failed to create agent run");
    }

    return toAgentRun(row);
  },

  async findRunById(runId: string): Promise<AgentRun | null> {
    const [row] = await db.select().from(agentRuns).where(eq(agentRuns.id, runId)).limit(1);
    return row ? toAgentRun(row) : null;
  },

  // Atomically claims a queued run so duplicate QStash deliveries are idempotent.
  async claimQueuedRun(runId: string): Promise<AgentRun | null> {
    const [row] = await db
      .update(agentRuns)
      .set({
        status: "running",
        attempts: sql`${agentRuns.attempts} + 1`,
      })
      .where(and(eq(agentRuns.id, runId), eq(agentRuns.status, "queued")))
      .returning();

    return row ? toAgentRun(row) : null;
  },

  async updateCurrentStep(runId: string, step: string): Promise<void> {
    await db.update(agentRuns).set({ currentStep: step }).where(eq(agentRuns.id, runId));
  },

  async markRunSucceeded(runId: string): Promise<void> {
    await db
      .update(agentRuns)
      .set({
        status: "succeeded",
        finishedAt: new Date(),
      })
      .where(eq(agentRuns.id, runId));
  },

  async markRunFailed(runId: string, errorMessage: string): Promise<void> {
    await db
      .update(agentRuns)
      .set({
        status: "failed",
        error: errorMessage,
        finishedAt: new Date(),
      })
      .where(eq(agentRuns.id, runId));
  },

  async appendRunEvent(input: {
    runId: string;
    type: AgentRunEventType;
    payload: Record<string, unknown>;
  }): Promise<PersistedRunEvent> {
    const [row] = await db
      .insert(agentRunEvents)
      .values({
        runId: input.runId,
        type: input.type,
        payload: input.payload,
      })
      .returning();

    if (!row) {
      throw new Error("Failed to persist agent run event");
    }

    return toPersistedEvent(row);
  },

  async listRunEventsAfter(runId: string, afterEventId: number): Promise<PersistedRunEvent[]> {
    const rows = await db
      .select()
      .from(agentRunEvents)
      .where(and(eq(agentRunEvents.runId, runId), gt(agentRunEvents.id, afterEventId)))
      .orderBy(asc(agentRunEvents.id));

    return rows.map(toPersistedEvent);
  },
};
