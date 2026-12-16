// Drizzle repository for uploaded project files (bytes stay in the table, lists skip them).
import type { ProjectFile, ProjectFileKind } from "@autobiz/types";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "../../db/client";
import { projectFiles, projects } from "../../db/schema/index";

const metaColumns = {
  id: projectFiles.id,
  projectId: projectFiles.projectId,
  name: projectFiles.name,
  mime: projectFiles.mime,
  size: projectFiles.size,
  kind: projectFiles.kind,
  textLength: sql<number>`coalesce(length(${projectFiles.text}), 0)`.mapWith(Number),
  createdAt: projectFiles.createdAt,
};

type MetaRow = {
  id: string;
  projectId: string;
  name: string;
  mime: string;
  size: number;
  kind: ProjectFileKind;
  textLength: number;
  createdAt: Date;
};

function toProjectFile(row: MetaRow): ProjectFile {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

// A file with its content, used when building prompts and copying images into the sandbox
export type StoredProjectFile = ProjectFile & { text: string | null; data: Buffer };

export const filesRepository = {
  async create(input: {
    projectId: string;
    uploadedBy: string;
    name: string;
    mime: string;
    kind: ProjectFileKind;
    text: string | null;
    data: Buffer;
  }): Promise<ProjectFile> {
    const [row] = await db
      .insert(projectFiles)
      .values({ ...input, size: input.data.length })
      .returning(metaColumns);
    if (!row) throw new Error("Failed to save uploaded file");
    return toProjectFile(row);
  },

  async listByProject(projectId: string): Promise<ProjectFile[]> {
    const rows = await db
      .select(metaColumns)
      .from(projectFiles)
      .where(eq(projectFiles.projectId, projectId))
      .orderBy(desc(projectFiles.createdAt));
    return rows.map(toProjectFile);
  },

  async findById(fileId: string): Promise<StoredProjectFile | null> {
    const [row] = await db
      .select({ ...metaColumns, text: projectFiles.text, data: projectFiles.data })
      .from(projectFiles)
      .where(eq(projectFiles.id, fileId))
      .limit(1);
    return row ? { ...toProjectFile(row), text: row.text, data: row.data } : null;
  },

  async findManyInProject(projectId: string, fileIds: string[]): Promise<StoredProjectFile[]> {
    if (fileIds.length === 0) return [];
    const rows = await db
      .select({ ...metaColumns, text: projectFiles.text, data: projectFiles.data })
      .from(projectFiles)
      .where(and(eq(projectFiles.projectId, projectId), inArray(projectFiles.id, fileIds)));
    return rows.map((row) => ({ ...toProjectFile(row), text: row.text, data: row.data }));
  },

  async listImagesInProject(projectId: string): Promise<StoredProjectFile[]> {
    const rows = await db
      .select({ ...metaColumns, text: projectFiles.text, data: projectFiles.data })
      .from(projectFiles)
      .where(and(eq(projectFiles.projectId, projectId), eq(projectFiles.kind, "image")));
    return rows.map((row) => ({ ...toProjectFile(row), text: row.text, data: row.data }));
  },

  // Workspace that owns a file, for the role check on GET /files/:fileId/content
  async findWorkspaceIdOfFile(fileId: string): Promise<string | null> {
    const [row] = await db
      .select({ workspaceId: projects.workspaceId })
      .from(projectFiles)
      .innerJoin(projects, eq(projectFiles.projectId, projects.id))
      .where(eq(projectFiles.id, fileId))
      .limit(1);
    return row?.workspaceId ?? null;
  },
};
