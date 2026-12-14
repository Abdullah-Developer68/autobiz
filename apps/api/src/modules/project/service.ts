// Project service for workspace-scoped project CRUD and detail lookup.
import type {
  CreateProjectBody,
  CreateProjectResponse,
  ListProjectsResponse,
  ProjectDetailResponse,
} from "@autobiz/types";
import { AppError } from "../../middleware/errors";
import { auditService } from "../audit/service";
import { telemetryService } from "../telemetry/service";
import { projectRepository } from "./repository";

function isUniqueViolation(err: unknown): boolean {
  if (typeof err !== "object" || err === null) {
    return false;
  }
  const pgErr = err as { code?: string; cause?: { code?: string } };
  return pgErr.code === "23505" || pgErr.cause?.code === "23505";
}

export const projectService = {
  async list(workspaceId: string): Promise<ListProjectsResponse> {
    const projects = await projectRepository.listByWorkspace(workspaceId);
    return { projects };
  },

  async create(
    workspaceId: string,
    actorId: string,
    body: CreateProjectBody,
  ): Promise<CreateProjectResponse> {
    const name = body.name.trim();
    if (name.length === 0) {
      throw new AppError(400, "VALIDATION_ERROR", "Project name cannot be empty");
    }

    const existing = await projectRepository.findByWorkspaceAndName(workspaceId, name);
    if (existing) {
      throw new AppError(
        409,
        "CONFLICT",
        "A project with this name already exists in this workspace",
      );
    }

    let project;
    try {
      project = await projectRepository.create({
        workspaceId,
        name,
        description: body.description?.trim() ? body.description.trim() : null,
        createdBy: actorId,
      });
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new AppError(
          409,
          "CONFLICT",
          "A project with this name already exists in this workspace",
        );
      }
      throw err;
    }

    await auditService.record({
      workspaceId,
      actorId,
      action: "project.created",
      targetType: "project",
      targetId: project.id,
      metadata: { name: project.name },
    });

    telemetryService.track("project_created", {
      distinctId: actorId,
      workspaceId,
      properties: {
        projectId: project.id,
        name: project.name,
      },
    });

    return { project };
  },

  async getDetail(projectId: string): Promise<ProjectDetailResponse> {
    const [project, latestBlueprint] = await Promise.all([
      projectRepository.findById(projectId),
      projectRepository.findLatestBlueprint(projectId),
    ]);

    if (!project) {
      throw new AppError(404, "NOT_FOUND", "Project not found");
    }

    return { project, latestBlueprint };
  },
};
