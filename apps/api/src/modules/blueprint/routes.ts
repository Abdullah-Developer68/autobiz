// Blueprint version history and approval routes per SPEC Section 8.
import {
  ApproveBlueprintBodySchema,
  ApproveBlueprintParamsSchema,
  ListBlueprintsParamsSchema,
} from "@autobiz/schemas";
import type { ApproveBlueprintBody } from "@autobiz/types";
import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { blueprintService } from "./service";

export const blueprintRouter: ExpressRouter = Router();

blueprintRouter.get(
  "/projects/:projectId/blueprints",
  requireAuth,
  validate({ params: ListBlueprintsParamsSchema }),
  requireRole("viewer"),
  async (req, res, next) => {
    try {
      const result = await blueprintService.listByProject(String(req.params.projectId));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

blueprintRouter.post(
  "/projects/:projectId/blueprints/:blueprintId/approve",
  requireAuth,
  validate({ params: ApproveBlueprintParamsSchema }),
  requireRole("editor"),
  // Body checked after the role so viewers get 403, not 400
  validate({ body: ApproveBlueprintBodySchema }),
  async (req, res, next) => {
    try {
      const result = await blueprintService.approveBlueprint({
        projectId: String(req.params.projectId),
        blueprintId: String(req.params.blueprintId),
        workspaceId: req.workspaceId!,
        userId: req.auth!.user.id,
        threadId: ((req.body ?? {}) as ApproveBlueprintBody).threadId,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
