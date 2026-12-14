// Project HTTP routes (SPEC Section 8).
import {
  CreateProjectBodySchema,
  ListProjectsParamsSchema,
  ProjectIdParamsSchema,
  type CreateProjectBody,
} from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { projectService } from "./service";

export const projectRouter: ExpressRouter = Router();

projectRouter.get(
  "/workspaces/:id/projects",
  requireAuth,
  validate({ params: ListProjectsParamsSchema }),
  requireRole("viewer"),
  async (req, res, next) => {
    try {
      const result = await projectService.list(req.workspaceId!);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

projectRouter.post(
  "/workspaces/:id/projects",
  requireAuth,
  validate({ params: ListProjectsParamsSchema, body: CreateProjectBodySchema }),
  requireRole("editor"),
  async (req, res, next) => {
    try {
      const body = req.body as CreateProjectBody;
      const result = await projectService.create(req.workspaceId!, req.auth!.user.id, body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);

projectRouter.get(
  "/projects/:projectId",
  requireAuth,
  validate({ params: ProjectIdParamsSchema }),
  requireRole("viewer"),
  async (req, res, next) => {
    try {
      const projectId = String(req.params.projectId);
      const result = await projectService.getDetail(projectId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
