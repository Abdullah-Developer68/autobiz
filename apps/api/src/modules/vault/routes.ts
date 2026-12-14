// Workspace API-key vault route stubs per SPEC Section 8.
import {
  CreateCredentialBodySchema,
  DeleteCredentialParamsSchema,
  ListCredentialsParamsSchema,
} from "@autobiz/schemas";
import { Router, type Router as ExpressRouter } from "express";
import { notImplementedHandler } from "../../middleware/errors";
import { requireAuth } from "../../middleware/requireAuth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";

export const vaultRouter: ExpressRouter = Router();

vaultRouter.get(
  "/workspaces/:id/credentials",
  requireAuth,
  validate({ params: ListCredentialsParamsSchema }),
  requireRole("owner"),
  notImplementedHandler("List API credentials"),
);

vaultRouter.post(
  "/workspaces/:id/credentials",
  requireAuth,
  validate({ params: ListCredentialsParamsSchema, body: CreateCredentialBodySchema }),
  requireRole("owner"),
  notImplementedHandler("Create API credential"),
);

vaultRouter.delete(
  "/workspaces/:id/credentials/:credentialId",
  requireAuth,
  validate({ params: DeleteCredentialParamsSchema }),
  requireRole("owner"),
  notImplementedHandler("Delete API credential"),
);
