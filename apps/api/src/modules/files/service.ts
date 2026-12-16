// Upload service: validates each file, extracts document text and stores it.
import type { ProjectFile } from "@autobiz/types";
import { FILE_MAX_BYTES } from "@autobiz/schemas";
import { logger } from "../../lib/logger";
import { AppError } from "../../middleware/errors";
import { classifyUpload, extractDocumentText } from "./parse";
import { filesRepository, type StoredProjectFile } from "./repository";

export type IncomingUpload = { originalname: string; buffer: Buffer; size: number };

// Keeps names safe for chips and for the sandbox's public/uploads folder
export function safeFileName(name: string): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return (cleaned || "file").slice(-120);
}

export const filesService = {
  async upload(projectId: string, userId: string, uploads: IncomingUpload[]): Promise<ProjectFile[]> {
    if (uploads.length === 0) {
      throw new AppError(400, "VALIDATION_ERROR", "Attach at least one file");
    }

    const saved: ProjectFile[] = [];
    for (const upload of uploads) {
      const type = classifyUpload(upload.originalname);
      if (!type) {
        throw new AppError(
          415,
          "UNSUPPORTED_FILE",
          `${upload.originalname}: use PDF, DOCX, TXT, MD, CSV, JSON, PNG, JPG, WebP or SVG`,
        );
      }
      if (upload.size > FILE_MAX_BYTES) {
        throw new AppError(413, "FILE_TOO_LARGE", `${upload.originalname} is larger than 10 MB`);
      }

      let text: string | null = null;
      if (type.kind === "document") {
        try {
          text = await extractDocumentText(upload.buffer, type.mime);
        } catch (err) {
          // A broken document is kept but gives the model no text
          logger.warn({ err, name: upload.originalname }, "Could not extract document text");
          text = "";
        }
      }

      saved.push(
        await filesRepository.create({
          projectId,
          uploadedBy: userId,
          name: safeFileName(upload.originalname),
          mime: type.mime,
          kind: type.kind,
          text,
          data: upload.buffer,
        }),
      );
    }
    return saved;
  },

  async list(projectId: string): Promise<ProjectFile[]> {
    return filesRepository.listByProject(projectId);
  },

  async getContent(fileId: string): Promise<StoredProjectFile> {
    const file = await filesRepository.findById(fileId);
    if (!file) throw new AppError(404, "NOT_FOUND", "File not found");
    return file;
  },
};
