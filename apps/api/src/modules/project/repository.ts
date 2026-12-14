// Project persistence layer and direct latest-blueprint lookup.
import type { BlueprintRecord, Project } from "@autobiz/types";
import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/client";
import { blueprints, projects } from "../../db/schema/index";

type InsertProjectInput = {
  workspaceId: string;
  name: string;
  description: string | null;
  createdBy: string;
};

function toProject(row: typeof projects.$inferSelect): Project {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    description: row.description,
    status: row.status,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toBlueprintRecord(row: typeof blueprints.$inferSelect): BlueprintRecord {
  return {
    id: row.id,
    projectId: row.projectId,
    version: row.version,
    status: row.status,
    sourcePrompt: row.sourcePrompt,
    content: row.content,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    approvedAt: row.approvedAt ? row.approvedAt.toISOString() : null,
  };
}

export const projectRepository = {
  async listByWorkspace(workspaceId: string): Promise<Project[]> {
    const rows = await db
      .select()
      .from(projects)
      .where(eq(projects.workspaceId, workspaceId))
      .orderBy(desc(projects.updatedAt), desc(projects.createdAt));

    return rows.map(toProject);
  },

  async findByWorkspaceAndName(workspaceId: string, name: string): Promise<Project | null> {
    const [row] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.workspaceId, workspaceId), eq(projects.name, name)))
      .limit(1);

    return row ? toProject(row) : null;
  },

  async create(input: InsertProjectInput): Promise<Project> {
    const [row] = await db
      .insert(projects)
      .values({
        workspaceId: input.workspaceId,
        name: input.name,
        description: input.description,
        createdBy: input.createdBy,
      })
      .returning();

    if (!row) {
      throw new Error("Failed to insert project");
    }

    return toProject(row);
  },

  async findById(projectId: string): Promise<Project | null> {
    const [row] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);

    return row ? toProject(row) : null;
  },

  async findLatestBlueprint(projectId: string): Promise<BlueprintRecord | null> {
    const [row] = await db
      .select()
      .from(blueprints)
      .where(eq(blueprints.projectId, projectId))
      .orderBy(desc(blueprints.version))
      .limit(1);

    return row ? toBlueprintRecord(row) : null;
  },
};
