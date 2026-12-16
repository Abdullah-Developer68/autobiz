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

export const agentRunKindEnum = pgEnum("agent_run_kind", ["blueprint", "build", "edit"]);

export const agentRunEventTypeEnum = pgEnum("agent_run_event_type", [
  "step",
  "token",
  "blueprint",
  "code",
  "site",
  "error",
  "done",
]);

export const projectFileKindEnum = pgEnum("project_file_kind", ["document", "image"]);

export const projectSiteStatusEnum = pgEnum("project_site_status", [
  "building",
  "ready",
  "error",
  "stopped",
]);

export const embeddingSourceTypeEnum = pgEnum("embedding_source_type", [
  "example_blueprint",
  "blueprint",
  "prompt",
]);
