// Blueprint version history and approval route stubs per SPEC Section 8.
import { ApproveBlueprintParamsSchema, ListBlueprintsParamsSchema } from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { notImplementedHandler } from "../../middleware/errors";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";

export const blueprintRouter: ExpressRouter = Router();

blueprintRouter.get(
  "/projects/:projectId/blueprints",
  requireAuth,
  validate({ params: ListBlueprintsParamsSchema }),
  requireRole("viewer"),
  notImplementedHandler("List blueprints"),
);

blueprintRouter.post(
  "/projects/:projectId/blueprints/:blueprintId/approve",
  requireAuth,
  validate({ params: ApproveBlueprintParamsSchema }),
  requireRole("editor"),
  notImplementedHandler("Approve blueprint"),
);
