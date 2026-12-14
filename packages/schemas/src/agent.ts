// Agent run contracts, QStash job payload, and SSE event stream schemas.
import { z } from "zod";
import { BlueprintSchema } from "./blueprint";
import { IsoTimestampSchema, UuidSchema } from "./common";

export const AgentRunStatusSchema = z.enum(["queued", "running", "succeeded", "failed"]);

export const AgentStepSchema = z.enum([
  "understand_request",
  "retrieve_examples",
  "generate_blueprint",
  "validate",
  "persist_blueprint",
  "reply",
]);

export const AgentRunSchema = z.object({
  id: UuidSchema,
  projectId: UuidSchema,
  threadId: UuidSchema,
  status: AgentRunStatusSchema,
  currentStep: z.string().nullable(),
  error: z.string().nullable(),
  attempts: z.number().int().nonnegative(),
  createdAt: IsoTimestampSchema,
  finishedAt: IsoTimestampSchema.nullable(),
});

export const StartAgentRunParamsSchema = z.object({
  projectId: UuidSchema,
});

// FR3.2: prompts are limited to 4,000 characters.
export const PROMPT_MAX_LENGTH = 4000;

export const StartAgentRunBodySchema = z.object({
  threadId: UuidSchema.optional(),
  prompt: z.string().trim().min(1).max(PROMPT_MAX_LENGTH),
});

export const StartAgentRunResponseSchema = z.object({
  runId: UuidSchema,
  threadId: UuidSchema,
});

export const RunIdParamsSchema = z.object({
  runId: UuidSchema,
});

export const AgentRunJobBodySchema = z.object({
  runId: UuidSchema,
  projectId: UuidSchema,
  threadId: UuidSchema,
  workspaceId: UuidSchema,
  userId: UuidSchema,
  prompt: z.string().min(1),
});

export const AgentRunJobResponseSchema = z.object({
  ok: z.literal(true),
  runId: UuidSchema,
});

export const AgentRunEventTypeSchema = z.enum(["step", "token", "blueprint", "error", "done"]);

export const StepEventPayloadSchema = z.object({
  step: z.string().min(1),
  status: z.enum(["started", "completed", "retrying"]),
  message: z.string().optional(),
});

export const TokenEventPayloadSchema = z.object({
  token: z.string(),
  messageId: UuidSchema.optional(),
});

export const BlueprintEventPayloadSchema = z.object({
  blueprintId: UuidSchema,
  version: z.number().int().positive(),
  content: BlueprintSchema,
});

export const ErrorEventPayloadSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
});

export const DoneEventPayloadSchema = z.object({
  runId: UuidSchema,
  status: z.enum(["succeeded", "failed"]),
  blueprintId: UuidSchema.nullable().optional(),
  messageId: UuidSchema.nullable().optional(),
});

const BaseSseEventFields = {
  id: z.union([z.string(), z.number()]).optional(),
  runId: UuidSchema.optional(),
  createdAt: IsoTimestampSchema.optional(),
};

export const AgentRunEventSchema = z.discriminatedUnion("type", [
  z.object({
    ...BaseSseEventFields,
    type: z.literal("step"),
    payload: StepEventPayloadSchema,
  }),
  z.object({
    ...BaseSseEventFields,
    type: z.literal("token"),
    payload: TokenEventPayloadSchema,
  }),
  z.object({
    ...BaseSseEventFields,
    type: z.literal("blueprint"),
    payload: BlueprintEventPayloadSchema,
  }),
  z.object({
    ...BaseSseEventFields,
    type: z.literal("error"),
    payload: ErrorEventPayloadSchema,
  }),
  z.object({
    ...BaseSseEventFields,
    type: z.literal("done"),
    payload: DoneEventPayloadSchema,
  }),
]);

export type AgentRunStatus = z.infer<typeof AgentRunStatusSchema>;
export type AgentStep = z.infer<typeof AgentStepSchema>;
export type AgentRun = z.infer<typeof AgentRunSchema>;
export type StartAgentRunParams = z.infer<typeof StartAgentRunParamsSchema>;
export type StartAgentRunBody = z.infer<typeof StartAgentRunBodySchema>;
export type StartAgentRunResponse = z.infer<typeof StartAgentRunResponseSchema>;
export type RunIdParams = z.infer<typeof RunIdParamsSchema>;
export type AgentRunJobBody = z.infer<typeof AgentRunJobBodySchema>;
export type AgentRunJobResponse = z.infer<typeof AgentRunJobResponseSchema>;
export type AgentRunEventType = z.infer<typeof AgentRunEventTypeSchema>;
export type StepEventPayload = z.infer<typeof StepEventPayloadSchema>;
export type TokenEventPayload = z.infer<typeof TokenEventPayloadSchema>;
export type BlueprintEventPayload = z.infer<typeof BlueprintEventPayloadSchema>;
export type ErrorEventPayload = z.infer<typeof ErrorEventPayloadSchema>;
export type DoneEventPayload = z.infer<typeof DoneEventPayloadSchema>;
export type AgentRunEvent = z.infer<typeof AgentRunEventSchema>;
