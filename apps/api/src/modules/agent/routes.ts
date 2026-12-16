// Agent run dispatch, SSE stream, and QStash-verified internal job routes.
import {
  AgentRunJobBodySchema,
  RunIdParamsSchema,
  StartAgentRunBodySchema,
  StartAgentRunParamsSchema,
} from "@autobiz/schemas";
import type { StartAgentRunBody } from "@autobiz/types";
import { Router, type Router as ExpressRouter } from "express";
import { verifyQStashJobRequest } from "../../jobs/index";
import { AppError } from "../../middleware/errors";
import { runsRateLimit } from "../../middleware/rateLimit";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { agentService } from "./service";

export const agentRouter: ExpressRouter = Router();

agentRouter.post(
  "/projects/:projectId/runs",
  requireAuth,
  runsRateLimit,
  validate({ params: StartAgentRunParamsSchema, body: StartAgentRunBodySchema }),
  requireRole("editor"),
  async (req, res, next) => {
    try {
      const body = req.body as StartAgentRunBody;
      const result = await agentService.startRun({
        projectId: String(req.params.projectId),
        workspaceId: req.workspaceId!,
        userId: req.auth!.user.id,
        threadId: body.threadId,
        prompt: body.prompt,
        target: body.target,
        attachmentIds: body.attachmentIds,
        element: body.element,
      });
      res.status(202).json(result);
    } catch (err) {
      next(err);
    }
  },
);

agentRouter.get(
  "/runs/:runId/events",
  requireAuth,
  validate({ params: RunIdParamsSchema }),
  requireRole("viewer"),
  async (req, res, next) => {
    try {
      await agentService.streamRunEvents(req, res, String(req.params.runId));
    } catch (err) {
      next(err);
    }
  },
);

// Verified QStash job callback; raw body is mounted in app.ts before express.json().
agentRouter.post("/internal/jobs/agent-run", async (req, res, next) => {
  try {
    const rawJson = await verifyQStashJobRequest(req);
    const parsed = AgentRunJobBodySchema.safeParse(rawJson);
    if (!parsed.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "Invalid agent run job payload",
        parsed.error.flatten(),
      );
    }

    const result = await agentService.executeRunJob(parsed.data);
    res.json(result);
  } catch (err) {
    next(err);
  }
});
