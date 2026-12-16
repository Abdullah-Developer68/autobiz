// Drizzle repository for the project's generated website row (sandbox id, status, files).
import { eq } from "drizzle-orm";
import { db } from "../../db/client";
import { projectSites } from "../../db/schema/index";

export type SiteRow = typeof projectSites.$inferSelect;
export type StoredSiteStatus = SiteRow["status"];

export const siteRepository = {
  async findByProject(projectId: string): Promise<SiteRow | null> {
    const [row] = await db
      .select()
      .from(projectSites)
      .where(eq(projectSites.projectId, projectId))
      .limit(1);
    return row ?? null;
  },

  async upsert(
    projectId: string,
    values: Partial<Omit<SiteRow, "projectId" | "updatedAt">>,
  ): Promise<SiteRow> {
    const [row] = await db
      .insert(projectSites)
      .values({ projectId, ...values, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: projectSites.projectId,
        set: { ...values, updatedAt: new Date() },
      })
      .returning();
    if (!row) throw new Error("Failed to save project site");
    return row;
  },
};
