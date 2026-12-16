// Blueprint service for version history and approval; approval starts the website build run.
import type { ApproveBlueprintResponse, ListBlueprintsResponse } from "@autobiz/types";
import { logger } from "../../lib/logger";
import { agentService } from "../agent/service";
import { telemetryService } from "../telemetry/service";
import { blueprintRepository } from "./repository";

export const blueprintService = {
  async listByProject(projectId: string): Promise<ListBlueprintsResponse> {
    const blueprints = await blueprintRepository.listByProject(projectId);
    return { blueprints };
  },

  async approveBlueprint(input: {
    projectId: string;
    blueprintId: string;
    workspaceId: string;
    userId: string;
    threadId?: string;
  }): Promise<ApproveBlueprintResponse> {
    const blueprint = await blueprintRepository.approveBlueprint({
      projectId: input.projectId,
      blueprintId: input.blueprintId,
      workspaceId: input.workspaceId,
      actorId: input.userId,
    });

    telemetryService.track("blueprint_approved", {
      distinctId: input.userId,
      workspaceId: input.workspaceId,
      properties: {
        projectId: input.projectId,
        blueprintId: blueprint.id,
        version: blueprint.version,
      },
    });

    // Build the website in a Daytona sandbox (SPEC 13); the approval itself never fails on this
    try {
      const run = await agentService.startRun({
        projectId: input.projectId,
        workspaceId: input.workspaceId,
        userId: input.userId,
        threadId: input.threadId,
        prompt: `Build the website from blueprint v${blueprint.version}`,
        forceKind: "build",
      });
      return {
        blueprint,
        provisioning: {
          status: "queued",
          message: "Byte is building your site in a Daytona sandbox",
          runId: run.runId,
          threadId: run.threadId,
        },
      };
    } catch (err) {
      logger.error({ err, projectId: input.projectId }, "Could not start the website build");
      return {
        blueprint,
        provisioning: {
          status: "failed",
          message: "Approved, but the build could not start. Use Rebuild in the Preview tab.",
        },
      };
    }
  },
};
