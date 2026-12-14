// Agent run dispatch, SSE stream, and internal QStash job route stubs.
import {
  AgentRunJobBodySchema,
  RunIdParamsSchema,
  StartAgentRunBodySchema,
  StartAgentRunParamsSchema,
} from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { notImplementedHandler } from "../../middleware/errors";
import { runsRateLimit } from "../../middleware/rateLimit";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";

export const agentRouter: ExpressRouter = Router();

agentRouter.post(
  "/projects/:projectId/runs",
  requireAuth,
  runsRateLimit,
  validate({ params: StartAgentRunParamsSchema, body: StartAgentRunBodySchema }),
  requireRole("editor"),
  notImplementedHandler("Start agent run"),
);

agentRouter.get(
  "/runs/:runId/events",
  requireAuth,
  validate({ params: RunIdParamsSchema }),
  requireRole("viewer"),
  notImplementedHandler("Stream agent run events"),
);

agentRouter.post(
  "/internal/jobs/agent-run",
  validate({ body: AgentRunJobBodySchema }),
  notImplementedHandler("Execute agent run job"),
);
