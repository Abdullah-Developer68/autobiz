// pgvector embeddings table with a 1024-dim HNSW cosine similarity index.
import { index, pgTable, text, timestamp, uuid, vector } from "drizzle-orm/pg-core";
import { embeddingSourceTypeEnum } from "./enums";
import { projects } from "./project";
import { workspaces } from "./workspace";

export const embeddings = pgTable(
  "embeddings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id").references(() => workspaces.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
    sourceType: embeddingSourceTypeEnum("source_type").notNull(),
    sourceId: text("source_id").notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 1024 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("embeddings_embedding_hnsw_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
    index("embeddings_source_type_idx").on(table.sourceType),
  ],
);
