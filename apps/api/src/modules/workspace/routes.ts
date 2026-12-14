// Workspace and member management HTTP routes (SPEC Section 8).
import {
  CreateWorkspaceBodySchema,
  InviteMemberBodySchema,
  UpdateMemberRoleBodySchema,
  WorkspaceIdParamsSchema,
  WorkspaceMemberParamsSchema,
  type CreateWorkspaceBody,
  type InviteMemberBody,
  type UpdateMemberRoleBody,
} from "@autobiz/schemas";
import { fromNodeHeaders } from "better-auth/node";
import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { workspaceService } from "./service";

export const workspaceRouter: ExpressRouter = Router();

workspaceRouter.get("/workspaces", requireAuth, async (req, res, next) => {
  try {
    const result = await workspaceService.list(
      fromNodeHeaders(req.headers),
      req.auth!.user.id,
      req.auth!.session.activeWorkspaceId,
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

workspaceRouter.post(
  "/workspaces",
  requireAuth,
  validate({ body: CreateWorkspaceBodySchema }),
  async (req, res, next) => {
    try {
      const body = req.body as CreateWorkspaceBody;
      const result = await workspaceService.create(
        fromNodeHeaders(req.headers),
        req.auth!.user.id,
        body,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);

workspaceRouter.post(
  "/workspaces/:id/activate",
  requireAuth,
  validate({ params: WorkspaceIdParamsSchema }),
  requireRole("viewer"),
  async (req, res, next) => {
    try {
      const result = await workspaceService.activate(
        fromNodeHeaders(req.headers),
        req.workspaceId!,
        req.workspaceRole!,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

workspaceRouter.get(
  "/workspaces/:id/members",
  requireAuth,
  validate({ params: WorkspaceIdParamsSchema }),
  requireRole("owner"),
  async (req, res, next) => {
    try {
      const result = await workspaceService.listMembers(
        fromNodeHeaders(req.headers),
        req.workspaceId!,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

workspaceRouter.post(
  "/workspaces/:id/members",
  requireAuth,
  validate({ params: WorkspaceIdParamsSchema, body: InviteMemberBodySchema }),
  requireRole("owner"),
  async (req, res, next) => {
    try {
      const body = req.body as InviteMemberBody;
      const result = await workspaceService.inviteMember(
        fromNodeHeaders(req.headers),
        req.workspaceId!,
        req.auth!.user.id,
        body,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);

workspaceRouter.patch(
  "/workspaces/:id/members/:memberId",
  requireAuth,
  validate({ params: WorkspaceMemberParamsSchema, body: UpdateMemberRoleBodySchema }),
  requireRole("owner"),
  async (req, res, next) => {
    try {
      const memberId = String(req.params.memberId);
      const body = req.body as UpdateMemberRoleBody;
      const result = await workspaceService.updateMemberRole(
        fromNodeHeaders(req.headers),
        req.workspaceId!,
        req.auth!.user.id,
        memberId,
        body,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

workspaceRouter.delete(
  "/workspaces/:id/members/:memberId",
  requireAuth,
  validate({ params: WorkspaceMemberParamsSchema }),
  requireRole("owner"),
  async (req, res, next) => {
    try {
      const memberId = String(req.params.memberId);
      const result = await workspaceService.removeMember(
        fromNodeHeaders(req.headers),
        req.workspaceId!,
        req.auth!.user.id,
        memberId,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
