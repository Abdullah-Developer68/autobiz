// Per-project chat threads and messages for agent Byte.
import type { MessageAttachment, PickedElement } from "@autobiz/types";
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { agentRuns } from "./agent";
import { users } from "./auth";
import { chatMessageRoleEnum } from "./enums";
import { projects } from "./project";

export const chatThreads = pgTable(
  "chat_threads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("chat_threads_project_id_idx").on(table.projectId)],
);

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    threadId: uuid("thread_id")
      .notNull()
      .references(() => chatThreads.id, { onDelete: "cascade" }),
    role: chatMessageRoleEnum("role").notNull(),
    content: text("content").notNull(),
    runId: uuid("run_id").references((): AnyPgColumn => agentRuns.id, {
      onDelete: "set null",
    }),
    attachments: jsonb("attachments").$type<MessageAttachment[]>().notNull().default([]),
    element: jsonb("element").$type<PickedElement>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("chat_messages_thread_created_idx").on(table.threadId, table.createdAt)],
);
