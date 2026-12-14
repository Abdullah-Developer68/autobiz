// Chat thread and message routes per SPEC Section 8.
import {
  CreateThreadBodySchema,
  ListThreadsParamsSchema,
  ThreadIdParamsSchema,
} from "@autobiz/schemas";
import type { CreateThreadBody } from "@autobiz/types";
import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { chatService } from "./service";

export const chatRouter: ExpressRouter = Router();

chatRouter.get(
  "/projects/:projectId/threads",
  requireAuth,
  validate({ params: ListThreadsParamsSchema }),
  requireRole("viewer"),
  async (req, res, next) => {
    try {
      const result = await chatService.listThreads(String(req.params.projectId));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

chatRouter.post(
  "/projects/:projectId/threads",
  requireAuth,
  validate({ params: ListThreadsParamsSchema, body: CreateThreadBodySchema }),
  requireRole("editor"),
  async (req, res, next) => {
    try {
      const result = await chatService.createThread(
        String(req.params.projectId),
        req.auth!.user.id,
        (req.body ?? {}) as CreateThreadBody,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);

chatRouter.get(
  "/threads/:threadId/messages",
  requireAuth,
  validate({ params: ThreadIdParamsSchema }),
  requireRole("viewer"),
  async (req, res, next) => {
    try {
      const result = await chatService.listMessages(String(req.params.threadId));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
