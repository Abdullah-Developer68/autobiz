// Better Auth 1.7 configuration mapped to SPEC Section 6 tables and organization roles.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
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
