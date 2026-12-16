// Website routes: site state for the Preview/Code tabs and manual rebuilds (SPEC 8 and 13).
import { BuildSiteBodySchema, GetSiteQuerySchema, ProjectIdParamsSchema } from "@autobiz/schemas";
import type { BuildSiteBody, BuildSiteResponse, GetSiteResponse } from "@autobiz/types";
import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { agentService } from "../agent/service";
import { siteService } from "./service";

export const siteRouter: ExpressRouter = Router();

siteRouter.get(
  "/projects/:projectId/site",
  requireAuth,
  validate({ params: ProjectIdParamsSchema, query: GetSiteQuerySchema }),
  requireRole("viewer"),
  async (req, res, next) => {
    try {
      const result: GetSiteResponse = {
        site: await siteService.getSite(String(req.params.projectId), {
          wake: req.query.wake === "1",
        }),
      };
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

siteRouter.post(
  "/projects/:projectId/site/build",
  requireAuth,
  validate({ params: ProjectIdParamsSchema, body: BuildSiteBodySchema }),
  requireRole("editor"),
  async (req, res, next) => {
    try {
      const body = (req.body ?? {}) as BuildSiteBody;
      const run = await agentService.startRun({
        projectId: String(req.params.projectId),
        workspaceId: req.workspaceId!,
        userId: req.auth!.user.id,
        threadId: body.threadId,
        prompt: "Rebuild the website from the approved blueprint",
        forceKind: "build",
      });
      const result: BuildSiteResponse = { runId: run.runId, threadId: run.threadId };
      res.status(202).json(result);
    } catch (err) {
      next(err);
    }
  },
);
