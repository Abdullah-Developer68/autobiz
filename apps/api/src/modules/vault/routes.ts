// Workspace API-key vault HTTP routes (SPEC Section 8).
import {
  CreateCredentialBodySchema,
  DeleteCredentialParamsSchema,
  ListCredentialsParamsSchema,
  type CreateCredentialBody,
} from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { vaultService } from "./service";

export const vaultRouter: ExpressRouter = Router();

vaultRouter.get(
  "/workspaces/:id/credentials",
  requireAuth,
  validate({ params: ListCredentialsParamsSchema }),
  requireRole("owner"),
  async (req, res, next) => {
    try {
      const result = await vaultService.list(req.workspaceId!);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

vaultRouter.post(
  "/workspaces/:id/credentials",
  requireAuth,
  validate({ params: ListCredentialsParamsSchema, body: CreateCredentialBodySchema }),
  requireRole("owner"),
  async (req, res, next) => {
    try {
      const body = req.body as CreateCredentialBody;
      const result = await vaultService.create(req.workspaceId!, req.auth!.user.id, body);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
);

vaultRouter.delete(
  "/workspaces/:id/credentials/:credentialId",
  requireAuth,
  validate({ params: DeleteCredentialParamsSchema }),
  requireRole("owner"),
  async (req, res, next) => {
    try {
      const credentialId = String(req.params.credentialId);
      const result = await vaultService.remove(req.workspaceId!, req.auth!.user.id, credentialId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
