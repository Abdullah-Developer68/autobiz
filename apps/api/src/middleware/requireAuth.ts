// Better Auth session middleware that populates req.auth or returns 401.
import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";
import { auth } from "../lib/auth";
import type { AuthSession, AuthUser } from "../types/express";
import { AppError } from "./errors";

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!result?.user || !result?.session) {
      next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
      return;
    }

    const rawUser = result.user as Record<string, unknown>;
    const rawSession = result.session as Record<string, unknown>;

    const user: AuthUser = {
      id: String(rawUser.id),
      name: String(rawUser.name),
      email: String(rawUser.email),
      emailVerified: Boolean(rawUser.emailVerified),
      image: typeof rawUser.image === "string" ? rawUser.image : null,
      termsAcceptedAt:
        rawUser.termsAcceptedAt instanceof Date
          ? rawUser.termsAcceptedAt
          : typeof rawUser.termsAcceptedAt === "string"
            ? new Date(rawUser.termsAcceptedAt)
            : null,
      termsAcceptedIp: typeof rawUser.termsAcceptedIp === "string" ? rawUser.termsAcceptedIp : null,
      createdAt:
        rawUser.createdAt instanceof Date
          ? rawUser.createdAt
          : new Date(String(rawUser.createdAt)),
      updatedAt:
        rawUser.updatedAt instanceof Date
          ? rawUser.updatedAt
          : new Date(String(rawUser.updatedAt)),
    };

    const activeWorkspaceId =
      typeof rawSession.activeOrganizationId === "string"
        ? rawSession.activeOrganizationId
        : typeof rawSession.activeWorkspaceId === "string"
          ? rawSession.activeWorkspaceId
          : null;

    const session: AuthSession = {
      id: String(rawSession.id),
      userId: String(rawSession.userId),
      token: String(rawSession.token),
      expiresAt:
        rawSession.expiresAt instanceof Date
          ? rawSession.expiresAt
          : new Date(String(rawSession.expiresAt)),
      ipAddress: typeof rawSession.ipAddress === "string" ? rawSession.ipAddress : null,
      userAgent: typeof rawSession.userAgent === "string" ? rawSession.userAgent : null,
      activeWorkspaceId,
    };

    req.auth = { user, session };
    next();
  } catch (err) {
    next(err);
  }
}
