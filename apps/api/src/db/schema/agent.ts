// Agent run state and replayable SSE event log.
import {
  bigserial,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { chatThreads } from "./chat";
import { agentRunEventTypeEnum, agentRunKindEnum, agentRunStatusEnum } from "./enums";
import { projects } from "./project";

export const agentRuns = pgTable(
  "agent_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    threadId: uuid("thread_id")
      .notNull()
      .references(() => chatThreads.id, { onDelete: "cascade" }),
    kind: agentRunKindEnum("kind").notNull().default("blueprint"),
    status: agentRunStatusEnum("status").notNull().default("queued"),
    currentStep: text("current_step"),
    error: text("error"),
    attempts: integer("attempts").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [
    index("agent_runs_project_id_idx").on(table.projectId),
    index("agent_runs_thread_id_idx").on(table.threadId),
  ],
);

export const agentRunEvents = pgTable(
  "agent_run_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    runId: uuid("run_id")
      .notNull()
      .references(() => agentRuns.id, { onDelete: "cascade" }),
    type: agentRunEventTypeEnum("type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("agent_run_events_run_id_id_idx").on(table.runId, table.id)],
);
