// Idempotent database seed for the 6 global example blueprints and their 1024-dim embeddings.
import { BlueprintSchema } from "@autobiz/schemas";
import { and, eq, isNull } from "drizzle-orm";
import { createEmbeddingModel, withAiRetry } from "../ai/index";
import { env } from "../config/env";
import { db, queryClient } from "./client";
import { embeddings } from "./schema/index";
import { EXAMPLE_BLUEPRINT_SEEDS, serializeExampleForEmbedding } from "./seed-examples";

export async function seedExampleBlueprints(): Promise<{
  inserted: number;
  updated: number;
  skipped: number;
}> {
  if (!env.DATABASE_URL) {
    console.log("Skipping seed: DATABASE_URL is not configured.");
    return { inserted: 0, updated: 0, skipped: 0 };
  }

  // Validate every example blueprint against BlueprintSchema before touching the database.
  for (const seed of EXAMPLE_BLUEPRINT_SEEDS) {
    BlueprintSchema.parse(seed.blueprint);
  }

  const embedder = createEmbeddingModel();
  let inserted = 0;
  let updated = 0;
  let skipped = 0;

  for (const seed of EXAMPLE_BLUEPRINT_SEEDS) {
    const content = serializeExampleForEmbedding(seed);

    const [existing] = await db
      .select({ id: embeddings.id, content: embeddings.content })
      .from(embeddings)
      .where(
        and(
          isNull(embeddings.workspaceId),
          eq(embeddings.sourceType, "example_blueprint"),
          eq(embeddings.sourceId, seed.sourceId),
        ),
      )
      .limit(1);

    if (existing && existing.content === content) {
      skipped += 1;
      console.log(`[seed] unchanged ${seed.sourceId}`);
      continue;
    }

    const vector = await withAiRetry(() => embedder.embedQuery(content), {
      label: `seed_embed_${seed.sourceId}`,
    });

    if (vector.length !== env.EMBEDDING_DIMENSIONS) {
      throw new Error(
        `Unexpected embedding dimension for ${seed.sourceId}: got ${vector.length}, expected ${env.EMBEDDING_DIMENSIONS}`,
      );
    }

    if (existing) {
      await db
        .update(embeddings)
        .set({ content, embedding: vector })
        .where(eq(embeddings.id, existing.id));
      updated += 1;
      console.log(`[seed] updated ${seed.sourceId} (dim=${vector.length})`);
    } else {
      await db.insert(embeddings).values({
        workspaceId: null,
        projectId: null,
        sourceType: "example_blueprint",
        sourceId: seed.sourceId,
        content,
        embedding: vector,
      });
      inserted += 1;
      console.log(`[seed] inserted ${seed.sourceId} (dim=${vector.length})`);
    }
  }

  console.log(
    `[seed] complete: inserted=${inserted}, updated=${updated}, skipped=${skipped}, total=${EXAMPLE_BLUEPRINT_SEEDS.length}`,
  );
  return { inserted, updated, skipped };
}

async function main() {
  try {
    await seedExampleBlueprints();
  } finally {
    await queryClient.end({ timeout: 5 });
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
