// Workspace and member management route stubs per SPEC Section 8.
import {
  CreateWorkspaceBodySchema,
  InviteMemberBodySchema,
  UpdateMemberRoleBodySchema,
  WorkspaceIdParamsSchema,
  WorkspaceMemberParamsSchema,
} from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { notImplementedHandler } from "../../middleware/errors";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";

export const workspaceRouter: ExpressRouter = Router();

workspaceRouter.get("/workspaces", requireAuth, notImplementedHandler("List workspaces"));

workspaceRouter.post(
  "/workspaces",
  requireAuth,
  validate({ body: CreateWorkspaceBodySchema }),
  notImplementedHandler("Create workspace"),
);

workspaceRouter.post(
  "/workspaces/:id/activate",
  requireAuth,
  validate({ params: WorkspaceIdParamsSchema }),
  requireRole("viewer"),
  notImplementedHandler("Activate workspace"),
);

workspaceRouter.get(
  "/workspaces/:id/members",
  requireAuth,
  validate({ params: WorkspaceIdParamsSchema }),
  requireRole("owner"),
  notImplementedHandler("List workspace members"),
);

workspaceRouter.post(
  "/workspaces/:id/members",
  requireAuth,
  validate({ params: WorkspaceIdParamsSchema, body: InviteMemberBodySchema }),
  requireRole("owner"),
  notImplementedHandler("Invite workspace member"),
);

workspaceRouter.patch(
  "/workspaces/:id/members/:memberId",
  requireAuth,
  validate({ params: WorkspaceMemberParamsSchema, body: UpdateMemberRoleBodySchema }),
  requireRole("owner"),
  notImplementedHandler("Update workspace member role"),
);

workspaceRouter.delete(
  "/workspaces/:id/members/:memberId",
  requireAuth,
  validate({ params: WorkspaceMemberParamsSchema }),
  requireRole("owner"),
  notImplementedHandler("Remove workspace member"),
);
