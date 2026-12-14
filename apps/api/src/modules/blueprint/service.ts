// Blueprint service for version history and approval with Daytona provisioning stub.
import type { ApproveBlueprintResponse, ListBlueprintsResponse } from "@autobiz/types";
import { logger } from "../../lib/logger";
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

    // No-op stub for Module 3 (Daytona sandbox provisioning).
    logger.info(
      {
        projectId: input.projectId,
        blueprintId: blueprint.id,
        version: blueprint.version,
      },
      "Provisioning queued for approved blueprint (Daytona stub)",
    );

    return {
      blueprint,
      provisioning: {
        status: "queued",
        message: "Provisioning queued for Daytona sandbox (stub)",
      },
    };
  },
};
