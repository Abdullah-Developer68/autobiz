// Project schemas and HTTP contracts.
import { z } from "zod";
import { BlueprintRecordSchema } from "./blueprint";
import { IsoTimestampSchema, UuidSchema } from "./common";

export const ProjectStatusSchema = z.enum(["draft", "blueprint_ready", "approved"]);

export const ProjectSchema = z.object({
  id: UuidSchema,
  workspaceId: UuidSchema,
  name: z.string().min(1),
  description: z.string().nullable(),
  status: ProjectStatusSchema,
  createdBy: UuidSchema.nullable(),
  createdAt: IsoTimestampSchema,
  updatedAt: IsoTimestampSchema,
});

export const ListProjectsParamsSchema = z.object({
  id: UuidSchema,
});

export const ListProjectsResponseSchema = z.object({
  projects: z.array(ProjectSchema),
});

// FR3.1: project names are 3-60 characters and unique within a workspace.
export const CreateProjectBodySchema = z.object({
  name: z.string().trim().min(3).max(60),
  description: z.string().max(1000).optional(),
});

export const CreateProjectResponseSchema = z.object({
  project: ProjectSchema,
});

export const ProjectIdParamsSchema = z.object({
  projectId: UuidSchema,
});

export const ProjectDetailResponseSchema = z.object({
  project: ProjectSchema,
  latestBlueprint: BlueprintRecordSchema.nullable(),
});

export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type ListProjectsParams = z.infer<typeof ListProjectsParamsSchema>;
export type ListProjectsResponse = z.infer<typeof ListProjectsResponseSchema>;
export type CreateProjectBody = z.infer<typeof CreateProjectBodySchema>;
export type CreateProjectResponse = z.infer<typeof CreateProjectResponseSchema>;
export type ProjectIdParams = z.infer<typeof ProjectIdParamsSchema>;
export type ProjectDetailResponse = z.infer<typeof ProjectDetailResponseSchema>;
