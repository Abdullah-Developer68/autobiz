// Versioned app blueprints stored as validated JSONB documents.
import type { Blueprint } from "@autobiz/types";
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth";
import { blueprintStatusEnum } from "./enums";
import { projects } from "./project";

export const blueprints = pgTable(
  "blueprints",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    status: blueprintStatusEnum("status").notNull().default("draft"),
    sourcePrompt: text("source_prompt").notNull(),
    content: jsonb("content").$type<Blueprint>().notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("blueprints_project_version_uidx").on(table.projectId, table.version),
    index("blueprints_project_id_idx").on(table.projectId),
  ],
);
