// Workspace audit log HTTP routes (SPEC Section 8).
import {
  ListAuditLogsParamsSchema,
  ListAuditLogsQuerySchema,
  type ListAuditLogsQuery,
} from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { auditService } from "./service";

export const auditRouter: ExpressRouter = Router();

auditRouter.get(
  "/workspaces/:id/audit-logs",
  requireAuth,
  validate({ params: ListAuditLogsParamsSchema, query: ListAuditLogsQuerySchema }),
  requireRole("owner"),
  async (req, res, next) => {
    try {
      const query = req.query as unknown as ListAuditLogsQuery;
      const result = await auditService.list(req.workspaceId!, query);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
