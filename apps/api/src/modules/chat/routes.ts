// Chat thread and message route stubs per SPEC Section 8.
import {
  CreateThreadBodySchema,
  ListThreadsParamsSchema,
  ThreadIdParamsSchema,
} from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { notImplementedHandler } from "../../middleware/errors";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";

export const chatRouter: ExpressRouter = Router();

chatRouter.get(
  "/projects/:projectId/threads",
  requireAuth,
  validate({ params: ListThreadsParamsSchema }),
  requireRole("viewer"),
  notImplementedHandler("List chat threads"),
);

chatRouter.post(
  "/projects/:projectId/threads",
  requireAuth,
  validate({ params: ListThreadsParamsSchema, body: CreateThreadBodySchema }),
  requireRole("editor"),
  notImplementedHandler("Create chat thread"),
);

chatRouter.get(
  "/threads/:threadId/messages",
  requireAuth,
  validate({ params: ThreadIdParamsSchema }),
  requireRole("viewer"),
  notImplementedHandler("List chat messages"),
);
