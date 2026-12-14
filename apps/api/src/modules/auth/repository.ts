// Auth repository queries user memberships for GET /api/me.
import type { MeWorkspace } from "@autobiz/types";
import { asc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { workspaceMembers, workspaces } from "../../db/schema/index";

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
