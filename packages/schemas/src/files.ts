// Project file uploads (documents parsed for the AI, images used in the generated site).
import { z } from "zod";
import { IsoTimestampSchema, UuidSchema } from "./common";

export const FILE_MAX_BYTES = 10 * 1024 * 1024;
export const FILES_PER_UPLOAD = 5;

// Accepted upload types: documents are parsed to text, images are stored and copied to the site
export const DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
] as const;
export const IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"] as const;
export const UPLOAD_ACCEPT = ".pdf,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.webp,.svg";

export const ProjectFileKindSchema = z.enum(["document", "image"]);

export const ProjectFileSchema = z.object({
  id: UuidSchema,
  projectId: UuidSchema,
  name: z.string().min(1),
  mime: z.string().min(1),
  size: z.number().int().nonnegative(),
  kind: ProjectFileKindSchema,
  // Characters of text extracted from a document (0 for images or unreadable files)
  textLength: z.number().int().nonnegative(),
  createdAt: IsoTimestampSchema,
});

export const FileIdParamsSchema = z.object({
  fileId: UuidSchema,
});

export const ListProjectFilesResponseSchema = z.object({
  files: z.array(ProjectFileSchema),
});

export const UploadProjectFilesResponseSchema = z.object({
  files: z.array(ProjectFileSchema),
});

export type ProjectFileKind = z.infer<typeof ProjectFileKindSchema>;
export type ProjectFile = z.infer<typeof ProjectFileSchema>;
export type FileIdParams = z.infer<typeof FileIdParamsSchema>;
export type ListProjectFilesResponse = z.infer<typeof ListProjectFilesResponseSchema>;
export type UploadProjectFilesResponse = z.infer<typeof UploadProjectFilesResponseSchema>;
