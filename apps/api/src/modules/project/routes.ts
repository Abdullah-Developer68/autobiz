// Project route stubs per SPEC Section 8.
import {
  CreateProjectBodySchema,
  ListProjectsParamsSchema,
  ProjectIdParamsSchema,
} from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { notImplementedHandler } from "../../middleware/errors";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";

export const projectRouter: ExpressRouter = Router();

projectRouter.get(
  "/workspaces/:id/projects",
  requireAuth,
  validate({ params: ListProjectsParamsSchema }),
  requireRole("viewer"),
  notImplementedHandler("List projects"),
);

projectRouter.post(
  "/workspaces/:id/projects",
  requireAuth,
  validate({ params: ListProjectsParamsSchema, body: CreateProjectBodySchema }),
  requireRole("editor"),
  notImplementedHandler("Create project"),
);

projectRouter.get(
  "/projects/:projectId",
  requireAuth,
  validate({ params: ProjectIdParamsSchema }),
  requireRole("viewer"),
  notImplementedHandler("Get project detail"),
);
