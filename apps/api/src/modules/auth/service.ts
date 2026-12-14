// Auth service builds the GET /api/me response payload.
import type { MeResponse } from "@autobiz/types";
import type { RequestAuthContext } from "../../types/express";
import { findWorkspacesForUser } from "./repository";

export async function getCurrentUserProfile(authCtx: RequestAuthContext): Promise<MeResponse> {
  const workspaces = await findWorkspacesForUser(authCtx.user.id);

  return {
    user: {
      id: authCtx.user.id,
      name: authCtx.user.name,
      email: authCtx.user.email,
      emailVerified: authCtx.user.emailVerified,
      image: authCtx.user.image,
      termsAcceptedAt: authCtx.user.termsAcceptedAt
        ? authCtx.user.termsAcceptedAt.toISOString()
        : null,
      termsAcceptedIp: authCtx.user.termsAcceptedIp,
      createdAt: authCtx.user.createdAt.toISOString(),
      updatedAt: authCtx.user.updatedAt.toISOString(),
    },
    activeWorkspaceId: authCtx.session.activeWorkspaceId,
    workspaces,
  };
}
