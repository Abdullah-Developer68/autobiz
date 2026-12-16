// Project file upload routes (multipart, 10 MB per file, 5 files per request).
import {
  FILES_PER_UPLOAD,
  FILE_MAX_BYTES,
  FileIdParamsSchema,
  ProjectIdParamsSchema,
} from "@autobiz/schemas";
import type { ListProjectFilesResponse, UploadProjectFilesResponse } from "@autobiz/types";
import { Router, type RequestHandler, type Router as ExpressRouter } from "express";
import multer from "multer";
import { AppError } from "../../middleware/errors";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { filesRepository } from "./repository";
import { filesService } from "./service";

export const filesRouter: ExpressRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: FILE_MAX_BYTES, files: FILES_PER_UPLOAD },
});

// Multer limit errors become the standard API error envelope
const receiveFiles: RequestHandler = (req, res, next) => {
  upload.array("files", FILES_PER_UPLOAD)(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      const tooBig = err.code === "LIMIT_FILE_SIZE";
      next(
        new AppError(
          tooBig ? 413 : 400,
          tooBig ? "FILE_TOO_LARGE" : "UPLOAD_ERROR",
          tooBig ? "Each file must be 10 MB or smaller" : `Upload rejected: ${err.message}`,
        ),
      );
      return;
    }
    next(err);
  });
};

filesRouter.get(
  "/projects/:projectId/files",
  requireAuth,
  validate({ params: ProjectIdParamsSchema }),
  requireRole("viewer"),
  async (req, res, next) => {
    try {
      const result: ListProjectFilesResponse = {
        files: await filesService.list(String(req.params.projectId)),
      };
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

filesRouter.post(
  "/projects/:projectId/files",
  requireAuth,
  validate({ params: ProjectIdParamsSchema }),
  requireRole("editor"),
  receiveFiles,
  async (req, res, next) => {
    try {
      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      const result: UploadProjectFilesResponse = {
        files: await filesService.upload(String(req.params.projectId), req.auth!.user.id, files),
      };
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);

filesRouter.get(
  "/files/:fileId/content",
  requireAuth,
  validate({ params: FileIdParamsSchema }),
  requireRole("viewer", (req) => filesRepository.findWorkspaceIdOfFile(String(req.params.fileId))),
  async (req, res, next) => {
    try {
      const file = await filesService.getContent(String(req.params.fileId));
      // Images are shown by the web app on another port of the same site
      res.setHeader("Cross-Origin-Resource-Policy", "same-site");
      res.setHeader("Content-Type", file.mime);
      res.setHeader("Content-Disposition", `inline; filename="${file.name}"`);
      res.setHeader("X-Content-Type-Options", "nosniff");
      if (file.mime === "image/svg+xml") {
        res.setHeader("Content-Security-Policy", "script-src 'none'; sandbox");
      }
      res.send(file.data);
    } catch (err) {
      next(err);
    }
  },
);
