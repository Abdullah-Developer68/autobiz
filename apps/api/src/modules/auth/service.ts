// Auth service handles GET /api/me and post-sign-up/sign-in workspace provisioning.
import { randomBytes } from "node:crypto";
import type { MeResponse } from "@autobiz/types";
import { auth } from "../../lib/auth";
import type { RequestAuthContext } from "../../types/express";
import { auditService } from "../audit/service";
import { telemetryService } from "../telemetry/service";
import { findWorkspacesForUser, setSessionActiveWorkspace } from "./repository";

type PostSignUpInput = {
  userId: string;
  userName: string;
  sessionId?: string;
};

type PostSignInInput = {
  userId: string;
  sessionId: string;
  activeWorkspaceId?: string | null;
};

function buildPersonalWorkspaceName(userName: string): string {
  const firstName = userName.trim().split(/\s+/)[0];
  if (!firstName) {
    return "Personal Workspace";
  }
  return `${firstName}'s Workspace`;
}

function buildPersonalWorkspaceSlug(userName: string): string {
  const firstName = userName.trim().split(/\s+/)[0] ?? "personal";
  const base = firstName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const suffix = randomBytes(4).toString("hex");
  return `${base || "personal"}-workspace-${suffix}`;
}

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

// Create the user's default personal workspace and activate it on their initial session.
export async function handlePostSignUp(input: PostSignUpInput): Promise<void> {
  const workspaceName = buildPersonalWorkspaceName(input.userName);

  let createdOrg: { id: string; name: string; slug: string } | null = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = buildPersonalWorkspaceSlug(input.userName);
    try {
      const org = await auth.api.createOrganization({
        body: {
          name: workspaceName,
          slug,
          userId: input.userId,
        },
      });
      if (org) {
        createdOrg = { id: org.id, name: org.name, slug: org.slug };
        break;
      }
    } catch (err) {
      if (attempt === 4) {
        throw err;
      }
    }
  }

  if (!createdOrg) {
    throw new Error("Failed to provision personal workspace after sign-up");
  }

  if (input.sessionId) {
    await setSessionActiveWorkspace(input.sessionId, createdOrg.id);
  }

  await auditService.record({
    workspaceId: createdOrg.id,
    actorId: input.userId,
    action: "workspace.created",
    targetType: "workspace",
    targetId: createdOrg.id,
    metadata: {
      name: createdOrg.name,
      slug: createdOrg.slug,
      personal: true,
    },
  });

  // FR1.6: consent is also kept in the audit trail (time and IP are stored on the user row).
  await auditService.record({
    workspaceId: createdOrg.id,
    actorId: input.userId,
    action: "consent.accepted",
    targetType: "user",
    targetId: input.userId,
    metadata: { document: "terms_of_service_and_privacy_policy" },
  });

  telemetryService.track("user_signed_up", {
    distinctId: input.userId,
    workspaceId: createdOrg.id,
    properties: { method: "email" },
  });

  telemetryService.track("workspace_created", {
    distinctId: input.userId,
    workspaceId: createdOrg.id,
    properties: { personal: true, slug: createdOrg.slug },
  });
}

// Ensure a newly created sign-in session starts with an active workspace when available.
export async function handlePostSignIn(input: PostSignInInput): Promise<void> {
  if (input.activeWorkspaceId) {
    return;
  }

  const workspaces = await findWorkspacesForUser(input.userId);
  const firstWorkspace = workspaces[0];
  if (firstWorkspace) {
    await setSessionActiveWorkspace(input.sessionId, firstWorkspace.id);
  }
}
