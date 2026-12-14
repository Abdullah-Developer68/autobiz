// PostgreSQL enums shared across domain tables.
import { pgEnum } from "drizzle-orm/pg-core";

export const workspaceRoleEnum = pgEnum("workspace_role", ["owner", "editor", "viewer"]);

export const projectStatusEnum = pgEnum("project_status", [
  "draft",
  "blueprint_ready",
  "approved",
]);

export const blueprintStatusEnum = pgEnum("blueprint_status", [
  "draft",
  "approved",
  "superseded",
]);

export const chatMessageRoleEnum = pgEnum("chat_message_role", [
  "user",
  "assistant",
  "system",
]);

export const agentRunStatusEnum = pgEnum("agent_run_status", [
  "queued",
  "running",
  "succeeded",
  "failed",
]);

export const agentRunEventTypeEnum = pgEnum("agent_run_event_type", [
  "step",
  "token",
  "blueprint",
  "error",
  "done",
]);

export const embeddingSourceTypeEnum = pgEnum("embedding_source_type", [
  "example_blueprint",
  "blueprint",
  "prompt",
]);
