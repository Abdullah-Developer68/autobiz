// Website routes: site state for the Preview/Code tabs and manual rebuilds (SPEC 8 and 13).
import { BuildSiteBodySchema, GetSiteQuerySchema, ProjectIdParamsSchema } from "@autobiz/schemas";
import type { BuildSiteBody, BuildSiteResponse, GetSiteResponse } from "@autobiz/types";
import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { agentService } from "../agent/service";
import { chatRepository } from "../chat/repository";
import { projectRepository } from "../project/repository";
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
      const projectId = String(req.params.projectId);
      const body = (req.body ?? {}) as BuildSiteBody;
      let prompt = body.prompt?.trim() ?? "";

      // Prefer the build prompt, then the thread's last user message, then the project's
      if (!prompt && body.threadId) {
        const thread = await chatRepository.findThreadByIdAndProject(body.threadId, projectId);
        if (thread) {
          prompt =
            (await chatRepository.findLatestUserMessageByThread(body.threadId))?.content.trim() ??
            "";
        }
      }
      if (!prompt) {
        prompt =
          (await chatRepository.findLatestUserMessageByProject(projectId))?.content.trim() ?? "";
      }
      if (!prompt) {
        const project = await projectRepository.findById(projectId);
        prompt = `Build a website for ${project?.name ?? "this project"}`;
      }

      const run = await agentService.startRun({
        projectId,
        workspaceId: req.workspaceId!,
        userId: req.auth!.user.id,
        threadId: body.threadId,
        prompt,
        forceKind: "build",
      });
      const result: BuildSiteResponse = { runId: run.runId, threadId: run.threadId };
      res.status(202).json(result);
    } catch (err) {
      next(err);
    }
  },
);
