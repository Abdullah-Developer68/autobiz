// Auth repository queries user memberships and updates session active workspace.
import type { MeWorkspace } from "@autobiz/types";
import { asc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { sessions, workspaceMembers, workspaces } from "../../db/schema/index";

export async function findWorkspacesForUser(userId: string): Promise<MeWorkspace[]> {
  const rows = await db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      plan: workspaces.plan,
      role: workspaceMembers.role,
      createdAt: workspaces.createdAt,
    })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(eq(workspaceMembers.userId, userId))
    .orderBy(asc(workspaces.createdAt));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    plan: row.plan,
    role: row.role,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function setSessionActiveWorkspace(
  sessionId: string,
  workspaceId: string,
): Promise<void> {
  await db
    .update(sessions)
    .set({ activeWorkspaceId: workspaceId, updatedAt: new Date() })
    .where(eq(sessions.id, sessionId));
}
