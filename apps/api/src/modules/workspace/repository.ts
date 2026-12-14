// Workspace repository for membership lookups and owner counts.
import type { WorkspaceMember, WorkspaceRole } from "@autobiz/types";
import { and, count, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { users, workspaceMembers, workspaces } from "../../db/schema/index";

export const workspaceRepository = {
  async findRolesByUser(userId: string): Promise<Map<string, WorkspaceRole>> {
    const rows = await db
      .select({
        workspaceId: workspaceMembers.workspaceId,
        role: workspaceMembers.role,
      })
      .from(workspaceMembers)
      .where(eq(workspaceMembers.userId, userId));

    return new Map(rows.map((row) => [row.workspaceId, row.role]));
  },

  async findBySlug(slug: string): Promise<{ id: string } | null> {
    const [row] = await db
      .select({ id: workspaces.id })
      .from(workspaces)
      .where(eq(workspaces.slug, slug))
      .limit(1);

    return row ?? null;
  },

  async findMemberById(workspaceId: string, memberId: string): Promise<WorkspaceMember | null> {
    const [row] = await db
      .select({
        id: workspaceMembers.id,
        workspaceId: workspaceMembers.workspaceId,
        userId: workspaceMembers.userId,
        role: workspaceMembers.role,
        joinedAt: workspaceMembers.joinedAt,
        userName: users.name,
        userEmail: users.email,
        userImage: users.image,
      })
      .from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, memberId)))
      .limit(1);

    if (!row) {
      return null;
    }

    return {
      id: row.id,
      workspaceId: row.workspaceId,
      userId: row.userId,
      role: row.role,
      joinedAt: row.joinedAt.toISOString(),
      user: {
        id: row.userId,
        name: row.userName,
        email: row.userEmail,
        image: row.userImage,
      },
    };
  },

  async countOwners(workspaceId: string): Promise<number> {
    const [row] = await db
      .select({ total: count() })
      .from(workspaceMembers)
      .where(
        and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.role, "owner")),
      );

    return Number(row?.total ?? 0);
  },
};
