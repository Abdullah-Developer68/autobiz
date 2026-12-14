// Workspace audit log route stub per SPEC Section 8.
import { ListAuditLogsParamsSchema, ListAuditLogsQuerySchema } from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { notImplementedHandler } from "../../middleware/errors";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";

export const auditRouter: ExpressRouter = Router();

auditRouter.get(
  "/workspaces/:id/audit-logs",
  requireAuth,
  validate({ params: ListAuditLogsParamsSchema, query: ListAuditLogsQuerySchema }),
  requireRole("owner"),
  notImplementedHandler("List audit logs"),
);
