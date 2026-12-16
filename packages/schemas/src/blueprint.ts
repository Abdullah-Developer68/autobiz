// Blueprint structured output schema (SPEC Section 7) and blueprint API contracts.
import { z } from "zod";
import { IsoTimestampSchema, UuidSchema } from "./common";

export const BlueprintStackSchema = z.object({
  frontend: z.literal("Next.js"),
  backend: z.literal("Convex"),
  auth: z.literal("Clerk"),
});

export const BlueprintPageSchema = z.object({
  name: z.string().min(1),
  route: z.string().min(1),
  purpose: z.string().min(1),
  protected: z.boolean(),
  components: z.array(z.string().min(1)),
});

export const BlueprintFieldSchema = z.object({
  name: z.string().min(1),
  type: z.string().min(1),
  required: z.boolean(),
  unique: z.boolean().optional(),
});

export const BlueprintDataModelSchema = z.object({
  table: z.string().min(1),
  fields: z.array(BlueprintFieldSchema).min(1),
  relations: z.array(z.string().min(1)),
});

export const BlueprintRoleSchema = z.object({
  name: z.string().min(1),
  permissions: z.array(z.string().min(1)),
});

export const BlueprintFeaturePrioritySchema = z.enum(["must", "should", "could"]);

export const BlueprintFeatureSchema = z.object({
  name: z.string().min(1),
  description: z.string().min(1),
  priority: BlueprintFeaturePrioritySchema,
});

// Core structured schema produced by the AI agent for a founder's generated app.
export const BlueprintSchema = z.object({
  appName: z.string().min(1),
  summary: z.string().min(1),
  targetUsers: z.array(z.string().min(1)).min(1),
  stack: BlueprintStackSchema,
  pages: z.array(BlueprintPageSchema).min(1),
  dataModel: z.array(BlueprintDataModelSchema).min(1),
  roles: z.array(BlueprintRoleSchema).min(1),
  features: z.array(BlueprintFeatureSchema).min(1),
  integrations: z.array(z.string().min(1)),
  acceptanceCriteria: z.array(z.string().min(1)).min(1),
});

export const BlueprintStatusSchema = z.enum(["draft", "approved", "superseded"]);

export const BlueprintRecordSchema = z.object({
  id: UuidSchema,
  projectId: UuidSchema,
  version: z.number().int().positive(),
  status: BlueprintStatusSchema,
  sourcePrompt: z.string().min(1),
  content: BlueprintSchema,
  createdBy: UuidSchema.nullable(),
  createdAt: IsoTimestampSchema,
  approvedAt: IsoTimestampSchema.nullable(),
});

export const ListBlueprintsParamsSchema = z.object({
  projectId: UuidSchema,
});

export const ListBlueprintsResponseSchema = z.object({
  blueprints: z.array(BlueprintRecordSchema),
});

export const ApproveBlueprintParamsSchema = z.object({
  projectId: UuidSchema,
  blueprintId: UuidSchema,
});

// The thread the build run reports into (the open chat); a new one is made when absent
// Body is optional; older clients send none
export const ApproveBlueprintBodySchema = z
  .object({
    threadId: UuidSchema.optional(),
  })
  .default({});

export const ApproveBlueprintResponseSchema = z.object({
  blueprint: BlueprintRecordSchema,
  provisioning: z.object({
    status: z.enum(["queued", "failed"]),
    message: z.string().min(1),
    runId: UuidSchema.optional(),
    threadId: UuidSchema.optional(),
  }),
});

export type BlueprintStack = z.infer<typeof BlueprintStackSchema>;
export type BlueprintPage = z.infer<typeof BlueprintPageSchema>;
export type BlueprintField = z.infer<typeof BlueprintFieldSchema>;
export type BlueprintDataModel = z.infer<typeof BlueprintDataModelSchema>;
export type BlueprintRole = z.infer<typeof BlueprintRoleSchema>;
export type BlueprintFeaturePriority = z.infer<typeof BlueprintFeaturePrioritySchema>;
export type BlueprintFeature = z.infer<typeof BlueprintFeatureSchema>;
export type Blueprint = z.infer<typeof BlueprintSchema>;
export type BlueprintStatus = z.infer<typeof BlueprintStatusSchema>;
export type BlueprintRecord = z.infer<typeof BlueprintRecordSchema>;
export type ListBlueprintsParams = z.infer<typeof ListBlueprintsParamsSchema>;
export type ListBlueprintsResponse = z.infer<typeof ListBlueprintsResponseSchema>;
export type ApproveBlueprintParams = z.infer<typeof ApproveBlueprintParamsSchema>;
export type ApproveBlueprintBody = z.infer<typeof ApproveBlueprintBodySchema>;
export type ApproveBlueprintResponse = z.infer<typeof ApproveBlueprintResponseSchema>;
