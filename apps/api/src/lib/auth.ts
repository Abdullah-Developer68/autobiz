// Better Auth 1.7 configuration mapped to SPEC Section 6 tables and organization roles.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, getIP, isAPIError } from "better-auth/api";
import { createAccessControl } from "better-auth/plugins/access";
import { organization } from "better-auth/plugins/organization";
import { defaultStatements } from "better-auth/plugins/organization/access";
import { env } from "../config/env";
import { db } from "../db/client";
import {
  accounts,
  sessions,
  users,
  verifications,
  workspaceInvitations,
  workspaceMembers,
  workspaces,
} from "../db/schema/index";
import { handlePostSignIn, handlePostSignUp } from "../modules/auth/service";
import { signInLockout } from "./lockout";

const statements = {
  ...defaultStatements,
  project: ["read", "create", "update", "delete"],
  blueprint: ["read", "generate", "approve"],
  vault: ["read", "manage"],
  audit: ["read"],
} as const;

export const workspaceAc = createAccessControl(statements);

export const workspaceRoles = {
  owner: workspaceAc.newRole({
    organization: ["update", "delete"],
    member: ["create", "update", "delete"],
    invitation: ["create", "cancel"],
    project: ["read", "create", "update", "delete"],
    blueprint: ["read", "generate", "approve"],
    vault: ["read", "manage"],
    audit: ["read"],
  }),
  editor: workspaceAc.newRole({
    project: ["read", "create", "update"],
    blueprint: ["read", "generate", "approve"],
  }),
  viewer: workspaceAc.newRole({
    project: ["read"],
    blueprint: ["read"],
  }),
};

function extractClientIp(
  headers: Headers | undefined,
  request: Request | undefined,
  options: Parameters<typeof getIP>[1],
): string {
  const forwarded = headers?.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }

  const realIp = headers?.get("x-real-ip") ?? headers?.get("cf-connecting-ip");
  if (realIp?.trim()) {
    return realIp.trim();
  }

  const source = request ?? headers;
  if (source) {
    const detected = getIP(source, options);
    if (detected) {
      return detected;
    }
  }

  return "127.0.0.1";
}

const isProduction = env.NODE_ENV === "production";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  basePath: "/api/auth",
  trustedOrigins: [env.WEB_ORIGIN],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      users,
      sessions,
      accounts,
      verifications,
      workspaces,
      workspace_members: workspaceMembers,
      workspace_invitations: workspaceInvitations,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: false,
  },
  user: {
    modelName: "users",
    additionalFields: {
      termsAcceptedAt: {
        type: "date",
        required: false,
        input: true,
        fieldName: "termsAcceptedAt",
      },
      termsAcceptedIp: {
        type: "string",
        required: false,
        input: true,
        fieldName: "termsAcceptedIp",
      },
    },
  },
  session: {
    modelName: "sessions",
    cookieCache: {
      enabled: false,
    },
  },
  account: {
    modelName: "accounts",
  },
  verification: {
    modelName: "verifications",
  },
  advanced: {
    database: {
      generateId: "uuid",
    },
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: isProduction ? "none" : "lax",
      secure: isProduction,
      path: "/",
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const body = (ctx.body ?? {}) as Record<string, unknown>;

      // FR1.2: refuse sign-in while the account is locked after repeated failures.
      if (ctx.path === "/sign-in/email") {
        const email = typeof body.email === "string" ? body.email : "";
        if (email && (await signInLockout.isLocked(email))) {
          throw new APIError("TOO_MANY_REQUESTS", {
            code: "ACCOUNT_LOCKED",
            message: "Too many failed sign-in attempts. Try again in 15 minutes.",
          });
        }
        return;
      }

      if (ctx.path !== "/sign-up/email") {
        return;
      }

      if (body.termsAccepted !== true) {
        throw new APIError("BAD_REQUEST", {
          code: "TERMS_NOT_ACCEPTED",
          message: "You must accept the Terms of Service to sign up",
        });
      }

      const clientIp = extractClientIp(ctx.headers, ctx.request, ctx.context.options);
      return {
        context: {
          body: {
            ...body,
            termsAcceptedAt: new Date(),
            termsAcceptedIp: clientIp,
          },
        },
      };
    }),
    after: createAuthMiddleware(async (ctx) => {
      // Count wrong-credential sign-ins per email; a successful sign-in clears the counter.
      if (ctx.path === "/sign-in/email") {
        const body = (ctx.body ?? {}) as Record<string, unknown>;
        const email = typeof body.email === "string" ? body.email : "";
        const returned = ctx.context.returned;
        if (email && isAPIError(returned) && returned.statusCode === 401) {
          await signInLockout.recordFailure(email);
        } else if (email && !isAPIError(returned)) {
          await signInLockout.reset(email);
        }
      }

      if (isAPIError(ctx.context.returned)) {
        return;
      }

      const newSession = ctx.context.newSession;
      if (!newSession?.user) {
        return;
      }

      if (ctx.path === "/sign-up/email") {
        await handlePostSignUp({
          userId: newSession.user.id,
          userName: newSession.user.name,
          sessionId: newSession.session?.id,
        });
        return;
      }

      if (ctx.path === "/sign-in/email" && newSession.session?.id) {
        const rawSession = newSession.session as Record<string, unknown>;
        const activeWorkspaceId =
          typeof rawSession.activeOrganizationId === "string"
            ? rawSession.activeOrganizationId
            : typeof rawSession.activeWorkspaceId === "string"
              ? rawSession.activeWorkspaceId
              : null;

        await handlePostSignIn({
          userId: newSession.user.id,
          sessionId: newSession.session.id,
          activeWorkspaceId,
        });
      }
    }),
  },
  plugins: [
    organization({
      ac: workspaceAc,
      roles: workspaceRoles,
      creatorRole: "owner",
      schema: {
        session: {
          fields: {
            activeOrganizationId: "activeWorkspaceId",
          },
        },
        organization: {
          modelName: "workspaces",
          additionalFields: {
            plan: {
              type: "string",
              required: false,
              defaultValue: "free",
              input: false,
            },
          },
        },
        member: {
          modelName: "workspace_members",
          fields: {
            organizationId: "workspaceId",
            createdAt: "joinedAt",
          },
        },
        invitation: {
          modelName: "workspace_invitations",
          fields: {
            organizationId: "workspaceId",
          },
        },
      },
    }),
  ],
});

export type AuthInstance = typeof auth;
