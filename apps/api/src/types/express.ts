// Express Request augmentation types shared across API middleware and routes.
import type { WorkspaceRole } from "@autobiz/types";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  termsAcceptedAt: Date | null;
  termsAcceptedIp: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type AuthSession = {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
  activeWorkspaceId: string | null;
};

export type RequestAuthContext = {
  user: AuthUser;
  session: AuthSession;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: RequestAuthContext;
      workspaceId?: string;
      workspaceRole?: WorkspaceRole;
    }
  }
}
