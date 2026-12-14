// Workspace RBAC middleware enforcing owner > editor > viewer hierarchy.
import type { WorkspaceRole } from "@autobiz/types";
import { and, eq } from "drizzle-orm";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { db } from "../db/client";
import { agentRuns, chatThreads, projects, workspaceMembers } from "../db/schema/index";
import { auditService } from "../modules/audit/service";
import { logger } from "../lib/logger";
import { AppError } from "./errors";

const ROLE_RANK: Record<WorkspaceRole, number> = {
  viewer: 1,
  editor: 2,
  owner: 3,
};

type WorkspaceResolver = (req: Request) => Promise<string | null>;

async function resolveWorkspaceId(req: Request): Promise<string | null> {
  if (typeof req.params.id === "string" && req.params.id.length > 0) {
    return req.params.id;
  }

  if (typeof req.params.workspaceId === "string" && req.params.workspaceId.length > 0) {
    return req.params.workspaceId;
  }

  if (typeof req.params.projectId === "string" && req.params.projectId.length > 0) {
    const [project] = await db
      .select({ workspaceId: projects.workspaceId })
      .from(projects)
      .where(eq(projects.id, req.params.projectId))
      .limit(1);
    return project?.workspaceId ?? null;
  }

  if (typeof req.params.threadId === "string" && req.params.threadId.length > 0) {
    const [row] = await db
      .select({ workspaceId: projects.workspaceId })
      .from(chatThreads)
      .innerJoin(projects, eq(chatThreads.projectId, projects.id))
      .where(eq(chatThreads.id, req.params.threadId))
      .limit(1);
    return row?.workspaceId ?? null;
  }

  if (typeof req.params.runId === "string" && req.params.runId.length > 0) {
    const [row] = await db
      .select({ workspaceId: projects.workspaceId })
      .from(agentRuns)
      .innerJoin(projects, eq(agentRuns.projectId, projects.id))
      .where(eq(agentRuns.id, req.params.runId))
      .limit(1);
    return row?.workspaceId ?? null;
  }

  return req.auth?.session.activeWorkspaceId ?? null;
}

export function requireRole(
  minRole: WorkspaceRole,
  customResolver?: WorkspaceResolver,
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.auth) {
        next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
        return;
      }

      const workspaceId = customResolver
        ? await customResolver(req)
        : await resolveWorkspaceId(req);

      if (!workspaceId) {
        next(new AppError(404, "NOT_FOUND", "Workspace or resource not found"));
        return;
      }

      const [membership] = await db
        .select({ role: workspaceMembers.role })
        .from(workspaceMembers)
        .where(
          and(
            eq(workspaceMembers.workspaceId, workspaceId),
            eq(workspaceMembers.userId, req.auth.user.id),
          ),
        )
        .limit(1);

      if (!membership) {
        await recordAccessDenied(req, workspaceId, minRole, null);
        next(new AppError(403, "FORBIDDEN", "You are not a member of this workspace"));
        return;
      }

      const actualRole = membership.role;
      if (ROLE_RANK[actualRole] < ROLE_RANK[minRole]) {
        await recordAccessDenied(req, workspaceId, minRole, actualRole);
        next(new AppError(403, "FORBIDDEN", `This action requires at least the '${minRole}' role`));
        return;
      }

      req.workspaceId = workspaceId;
      req.workspaceRole = actualRole;
      next();
    } catch (err) {
      next(err);
    }
  };
}

// FR14.1: every denied attempt is written to the workspace audit log. Never blocks the response.
async function recordAccessDenied(
  req: Request,
  workspaceId: string,
  requiredRole: WorkspaceRole,
  actualRole: WorkspaceRole | null,
): Promise<void> {
  try {
    await auditService.record({
      workspaceId,
      actorId: req.auth?.user.id ?? null,
      action: "access.denied",
      targetType: "route",
      targetId: req.route?.path ? String(req.route.path) : req.path,
      metadata: { method: req.method, requiredRole, actualRole },
    });
  } catch (err) {
    logger.warn({ err }, "Failed to record access.denied audit entry");
  }
}
