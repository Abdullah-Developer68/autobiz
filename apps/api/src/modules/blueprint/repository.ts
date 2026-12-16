// Drizzle repository for versioned blueprints, approval audit logs, and pgvector retrieval.
import type { Blueprint, BlueprintRecord } from "@autobiz/types";
import { and, cosineDistance, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "../../db/client";
import { auditLogs, blueprints, embeddings, projects } from "../../db/schema/index";
import { AppError } from "../../middleware/errors";
import type { RetrievedExample } from "../../types/agent";

function toBlueprintRecord(row: typeof blueprints.$inferSelect): BlueprintRecord {
  return {
    id: row.id,
    projectId: row.projectId,
    version: row.version,
    status: row.status,
    sourcePrompt: row.sourcePrompt,
    content: row.content,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    approvedAt: row.approvedAt ? row.approvedAt.toISOString() : null,
  };
}

export const blueprintRepository = {
  async listByProject(projectId: string): Promise<BlueprintRecord[]> {
    const rows = await db
      .select()
      .from(blueprints)
      .where(eq(blueprints.projectId, projectId))
      .orderBy(desc(blueprints.version));

    return rows.map(toBlueprintRecord);
  },

  async findLatestByProject(projectId: string): Promise<BlueprintRecord | null> {
    const [row] = await db
      .select()
      .from(blueprints)
      .where(eq(blueprints.projectId, projectId))
      .orderBy(desc(blueprints.version))
      .limit(1);

    return row ? toBlueprintRecord(row) : null;
  },

  // Newest approved version: the one the website is built from
  async findLatestApprovedByProject(projectId: string): Promise<BlueprintRecord | null> {
    const [row] = await db
      .select()
      .from(blueprints)
      .where(and(eq(blueprints.projectId, projectId), eq(blueprints.status, "approved")))
      .orderBy(desc(blueprints.version))
      .limit(1);

    return row ? toBlueprintRecord(row) : null;
  },

  async findByIdAndProject(
    blueprintId: string,
    projectId: string,
  ): Promise<BlueprintRecord | null> {
    const [row] = await db
      .select()
      .from(blueprints)
      .where(and(eq(blueprints.id, blueprintId), eq(blueprints.projectId, projectId)))
      .limit(1);

    return row ? toBlueprintRecord(row) : null;
  },

  // Persists a new draft version, supersedes prior drafts, and moves project to blueprint_ready.
  async createNewVersion(input: {
    projectId: string;
    sourcePrompt: string;
    content: Blueprint;
    createdBy: string | null;
  }): Promise<BlueprintRecord> {
    return db.transaction(async (tx) => {
      await tx
        .update(blueprints)
        .set({ status: "superseded" })
        .where(and(eq(blueprints.projectId, input.projectId), eq(blueprints.status, "draft")));

      const [latest] = await tx
        .select({ maxVersion: sql<number>`coalesce(max(${blueprints.version}), 0)` })
        .from(blueprints)
        .where(eq(blueprints.projectId, input.projectId));

      const nextVersion = Number(latest?.maxVersion ?? 0) + 1;

      const [inserted] = await tx
        .insert(blueprints)
        .values({
          projectId: input.projectId,
          version: nextVersion,
          status: "draft",
          sourcePrompt: input.sourcePrompt,
          content: input.content,
          createdBy: input.createdBy,
        })
        .returning();

      if (!inserted) {
        throw new Error("Failed to insert blueprint version");
      }

      await tx
        .update(projects)
        .set({ status: "blueprint_ready", updatedAt: new Date() })
        .where(eq(projects.id, input.projectId));

      return toBlueprintRecord(inserted);
    });
  },

  // Marks the target blueprint and project approved and appends a blueprint.approved audit row.
  async approveBlueprint(input: {
    projectId: string;
    blueprintId: string;
    workspaceId: string;
    actorId: string;
  }): Promise<BlueprintRecord> {
    return db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(blueprints)
        .where(and(eq(blueprints.id, input.blueprintId), eq(blueprints.projectId, input.projectId)))
        .limit(1);

      if (!existing) {
        throw new AppError(404, "NOT_FOUND", "Blueprint not found for this project");
      }

      await tx
        .update(blueprints)
        .set({ status: "superseded" })
        .where(
          and(
            eq(blueprints.projectId, input.projectId),
            eq(blueprints.status, "approved"),
            ne(blueprints.id, input.blueprintId),
          ),
        );

      const now = new Date();
      const [updated] = await tx
        .update(blueprints)
        .set({ status: "approved", approvedAt: now })
        .where(eq(blueprints.id, input.blueprintId))
        .returning();

      if (!updated) {
        throw new AppError(404, "NOT_FOUND", "Blueprint not found for this project");
      }

      await tx
        .update(projects)
        .set({ status: "approved", updatedAt: now })
        .where(eq(projects.id, input.projectId));

      await tx.insert(auditLogs).values({
        workspaceId: input.workspaceId,
        actorId: input.actorId,
        action: "blueprint.approved",
        targetType: "blueprint",
        targetId: updated.id,
        metadata: {
          projectId: input.projectId,
          version: updated.version,
          provisioningStatus: "queued",
        },
      });

      return toBlueprintRecord(updated);
    });
  },

  async storeEmbedding(input: {
    workspaceId: string | null;
    projectId: string | null;
    sourceType: "example_blueprint" | "blueprint" | "prompt";
    sourceId: string;
    content: string;
    vector: number[];
  }): Promise<void> {
    await db.insert(embeddings).values({
      workspaceId: input.workspaceId,
      projectId: input.projectId,
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      content: input.content,
      embedding: input.vector,
    });
  },

  // Finds top-K similar blueprints using pgvector cosine distance across global examples and workspace history.
  async findSimilarExamples(input: {
    workspaceId: string;
    vector: number[];
    limit?: number;
  }): Promise<RetrievedExample[]> {
    const limit = input.limit ?? 3;
    const distanceExpr = sql<number>`${cosineDistance(embeddings.embedding, input.vector)}`;

    const rows = await db
      .select({
        sourceId: embeddings.sourceId,
        sourceType: embeddings.sourceType,
        content: embeddings.content,
        distance: distanceExpr,
      })
      .from(embeddings)
      .where(
        or(
          and(isNull(embeddings.workspaceId), eq(embeddings.sourceType, "example_blueprint")),
          and(
            eq(embeddings.workspaceId, input.workspaceId),
            inArray(embeddings.sourceType, ["blueprint", "prompt"]),
          ),
        ),
      )
      .orderBy(distanceExpr)
      .limit(limit);

    return rows.map((row) => ({
      sourceId: row.sourceId,
      sourceType: row.sourceType,
      content: row.content,
      distance: Number(row.distance),
    }));
  },
};
