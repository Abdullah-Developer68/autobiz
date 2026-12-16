// Website builder schemas: the project's live site, its generated files and picked preview elements.
import { z } from "zod";
import { IsoTimestampSchema, UuidSchema } from "./common";

// "none" = never built, "starting" = a stopped sandbox is waking up
export const SiteStatusSchema = z.enum(["none", "building", "ready", "error", "stopped", "starting"]);

export const SiteFileSchema = z.object({
  path: z.string().min(1),
  content: z.string(),
});

export const ProjectSiteSchema = z.object({
  projectId: UuidSchema,
  status: SiteStatusSchema,
  // Same-origin-free path on the API host, e.g. /preview/<projectId>/
  previewPath: z.string().nullable(),
  files: z.array(SiteFileSchema),
  error: z.string().nullable(),
  builtAt: IsoTimestampSchema.nullable(),
  updatedAt: IsoTimestampSchema.nullable(),
});

// Element the user picked in the preview iframe (sent with the next prompt)
export const PickedElementSchema = z.object({
  selector: z.string().min(1).max(300),
  tag: z.string().min(1).max(40),
  text: z.string().max(160),
  html: z.string().max(600),
});

export const GetSiteQuerySchema = z.object({
  wake: z.enum(["0", "1"]).optional(),
});

export const GetSiteResponseSchema = z.object({
  site: ProjectSiteSchema,
});

export const BuildSiteBodySchema = z.object({
  threadId: UuidSchema.optional(),
  prompt: z.string().trim().min(1).max(4000).optional(),
});

export const BuildSiteResponseSchema = z.object({
  runId: UuidSchema,
  threadId: UuidSchema,
});

export type SiteStatus = z.infer<typeof SiteStatusSchema>;
export type SiteFile = z.infer<typeof SiteFileSchema>;
export type ProjectSite = z.infer<typeof ProjectSiteSchema>;
export type PickedElement = z.infer<typeof PickedElementSchema>;
export type GetSiteQuery = z.infer<typeof GetSiteQuerySchema>;
export type GetSiteResponse = z.infer<typeof GetSiteResponseSchema>;
export type BuildSiteBody = z.infer<typeof BuildSiteBodySchema>;
export type BuildSiteResponse = z.infer<typeof BuildSiteResponseSchema>;
