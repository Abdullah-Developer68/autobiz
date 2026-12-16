// Agent run orchestration service: dispatch, idempotent execution, and SSE streaming.
import type {
  AgentRunJobBody,
  AgentRunJobResponse,
  AgentRunKind,
  PickedElement,
  StartAgentRunResponse,
} from "@autobiz/types";
import type { Request, Response } from "express";
import { mapAiError } from "../../ai/index";
import { dispatchAgentRunJob } from "../../jobs/index";
import { logger } from "../../lib/logger";
import { AppError } from "../../middleware/errors";
import type { PersistedRunEvent } from "../../types/agent";
import { blueprintRepository } from "../blueprint/repository";
import { chatRepository } from "../chat/repository";
import { filesRepository } from "../files/repository";
import { formatDocuments } from "../site/prompts";
import { runSiteGraph } from "../site/graph";
import { siteRepository } from "../site/repository";
import { withProjectLock } from "../site/service";
import { PAGE_PATH } from "../site/template";
import { DEFAULT_THREAD_TITLE, deriveThreadTitle } from "../chat/service";
import { telemetryService } from "../telemetry/service";
import {
  appendAndEmitRunEvent,
  formatSseFrame,
  isTerminalRunEvent,
  subscribeToRunBus,
} from "./events";
import { runAgentGraph } from "./graph";
import { agentRepository } from "./repository";

const SSE_HEARTBEAT_INTERVAL_MS = 15_000;

function parseLastEventId(req: Request): number {
  const headerVal = req.header("last-event-id");
  const queryVal = typeof req.query.lastEventId === "string" ? req.query.lastEventId : undefined;
  const raw = headerVal ?? queryVal;

  if (!raw) {
    return 0;
  }

  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }

  return parsed;
}

// Picks the run kind (SPEC 7.7): blueprint tab requests and unapproved projects plan the app,
// approved projects edit their site, or build it first when none exists yet.
export async function chooseRunKind(
  projectId: string,
  target: "auto" | "blueprint" | undefined,
): Promise<AgentRunKind> {
  if (target === "blueprint") return "blueprint";
  const approved = await blueprintRepository.findLatestApprovedByProject(projectId);
  if (!approved) return "blueprint";
  const site = await siteRepository.findByProject(projectId);
  return site?.files[PAGE_PATH] ? "edit" : "build";
}

// Approves the new blueprint and starts its build in the same thread; failures only log
async function startAutoBuild(
  job: AgentRunJobBody,
  blueprintId: string,
  version: number,
): Promise<{ runId: string; threadId: string; kind: AgentRunKind } | null> {
  try {
    await blueprintRepository.approveBlueprint({
      projectId: job.projectId,
      blueprintId,
      workspaceId: job.workspaceId,
      actorId: job.userId,
    });
    telemetryService.track("blueprint_approved", {
      distinctId: job.userId,
      workspaceId: job.workspaceId,
      properties: { projectId: job.projectId, blueprintId, version, auto: true },
    });
    const build = await agentService.startRun({
      projectId: job.projectId,
      workspaceId: job.workspaceId,
      userId: job.userId,
      threadId: job.threadId,
      prompt: `Build the website from blueprint v${version}`,
      forceKind: "build",
      attachmentIds: job.attachmentIds ?? [],
      hidePrompt: true,
    });
    return { runId: build.runId, threadId: build.threadId, kind: build.kind };
  } catch (err) {
    logger.error({ err, projectId: job.projectId }, "Could not start the automatic site build");
    return null;
  }
}

export const agentService = {
  async startRun(input: {
    projectId: string;
    workspaceId: string;
    userId: string;
    threadId?: string;
    prompt: string;
    target?: "auto" | "blueprint";
    forceKind?: AgentRunKind;
    attachmentIds?: string[];
    element?: PickedElement;
    // Server-started runs (auto build) keep the chat free of a made-up user message
    hidePrompt?: boolean;
  }): Promise<StartAgentRunResponse> {
    const attachmentIds = [...new Set(input.attachmentIds ?? [])];
    const attachedFiles = await filesRepository.findManyInProject(input.projectId, attachmentIds);
    if (attachedFiles.length !== attachmentIds.length) {
      throw new AppError(400, "VALIDATION_ERROR", "An attached file does not belong to this project");
    }
    const kind = input.forceKind ?? (await chooseRunKind(input.projectId, input.target));
    // A chat prompt on an unbuilt project plans and then builds at once (SPEC 7 item 8)
    const autoBuild = !input.forceKind && kind === "blueprint" && input.target !== "blueprint";

    let threadId = input.threadId;
    if (threadId) {
      const existingThread = await chatRepository.findThreadByIdAndProject(
        threadId,
        input.projectId,
      );
      if (!existingThread) {
        throw new AppError(404, "NOT_FOUND", "Chat thread not found for this project");
      }
      if (existingThread.title === DEFAULT_THREAD_TITLE) {
        await chatRepository.renameThreadIfTitled(
          threadId,
          DEFAULT_THREAD_TITLE,
          deriveThreadTitle(input.prompt),
        );
      }
    } else {
      const thread = await chatRepository.createThread({
        projectId: input.projectId,
        title: deriveThreadTitle(input.prompt),
        createdBy: input.userId,
      });
      threadId = thread.id;
    }

    const run = await agentRepository.createRun({
      projectId: input.projectId,
      threadId,
      kind,
    });

    if (!input.hidePrompt) {
      await chatRepository.createMessage({
        threadId,
        role: "user",
        content: input.prompt,
        runId: run.id,
        attachments: attachedFiles.map((file) => ({
          fileId: file.id,
          name: file.name,
          kind: file.kind,
        })),
        element: input.element ?? null,
      });
    }

    telemetryService.track("prompt_submitted", {
      distinctId: input.userId,
      workspaceId: input.workspaceId,
      properties: {
        projectId: input.projectId,
        threadId,
        runId: run.id,
        runKind: kind,
        promptLength: input.prompt.length,
        attachmentCount: attachmentIds.length,
      },
    });

    const jobPayload: AgentRunJobBody = {
      runId: run.id,
      projectId: input.projectId,
      threadId,
      workspaceId: input.workspaceId,
      userId: input.userId,
      prompt: input.prompt,
      kind,
      attachmentIds,
      element: input.element ?? null,
      autoBuild,
    };

    try {
      await dispatchAgentRunJob(jobPayload, async (job) => {
        await agentService.executeRunJob(job);
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to dispatch agent run job";
      await agentRepository.markRunFailed(run.id, message);
      await appendAndEmitRunEvent(run.id, "error", {
        code: "JOB_DISPATCH_FAILED",
        message,
      });
      throw err;
    }

    return {
      runId: run.id,
      threadId,
      kind,
    };
  },

  // Idempotently claims and runs the LangGraph workflow for a queued agent run.
  async executeRunJob(job: AgentRunJobBody): Promise<AgentRunJobResponse> {
    const claimed = await agentRepository.claimQueuedRun(job.runId);
    if (!claimed) {
      const existing = await agentRepository.findRunById(job.runId);
      if (!existing) {
        throw new AppError(404, "NOT_FOUND", "Agent run not found");
      }
      logger.info(
        { runId: job.runId, status: existing.status },
        "Skipping duplicate agent run job delivery",
      );
      return { ok: true, runId: job.runId };
    }

    const kind = job.kind ?? "blueprint";
    try {
      let blueprintId: string | null = null;
      let messageId: string | null = null;
      let blueprintVersion = 0;

      if (kind === "blueprint") {
        // Attached document text joins the request (cut short, SPEC 4 cost rule)
        const files = await filesRepository.findManyInProject(job.projectId, job.attachmentIds ?? []);
        const fileContext = formatDocuments(
          files.map((file) => ({ name: file.name, kind: file.kind, text: file.text })),
        );
        const result = await runAgentGraph({
          runId: job.runId,
          projectId: job.projectId,
          threadId: job.threadId,
          workspaceId: job.workspaceId,
          userId: job.userId,
          prompt: job.prompt,
          fileContext,
          autoBuild: job.autoBuild ?? false,
        });
        blueprintId = result.blueprintId;
        messageId = result.replyMessageId;
        blueprintVersion = result.blueprintVersion;
      } else {
        // One sandbox per project: build and edit runs of a project never overlap
        const result = await withProjectLock(job.projectId, () =>
          runSiteGraph({
            runId: job.runId,
            projectId: job.projectId,
            threadId: job.threadId,
            workspaceId: job.workspaceId,
            userId: job.userId,
            prompt: job.prompt,
            kind,
            attachmentIds: job.attachmentIds ?? [],
            element: job.element ?? null,
          }),
        );
        messageId = result.replyMessageId;
      }

      await agentRepository.markRunSucceeded(job.runId);
      const nextRun =
        kind === "blueprint" && job.autoBuild && blueprintId
          ? await startAutoBuild(job, blueprintId, blueprintVersion)
          : null;
      await appendAndEmitRunEvent(job.runId, "done", {
        runId: job.runId,
        status: "succeeded",
        blueprintId,
        messageId,
        kind,
        ...(nextRun ? { nextRun } : {}),
      });

      return { ok: true, runId: job.runId };
    } catch (err) {
      const mapped = mapAiError(err);
      logger.error({ err, runId: job.runId, code: mapped.code }, "Agent run failed");

      await agentRepository.markRunFailed(job.runId, mapped.message);
      await appendAndEmitRunEvent(job.runId, "error", {
        code: mapped.code,
        message: mapped.message,
      });

      telemetryService.track("agent_run_failed", {
        distinctId: job.userId,
        workspaceId: job.workspaceId,
        properties: {
          projectId: job.projectId,
          runId: job.runId,
          errorCode: mapped.code,
        },
      });
      telemetryService.captureException(err, {
        distinctId: job.userId,
        workspaceId: job.workspaceId,
        properties: {
          projectId: job.projectId,
          runId: job.runId,
        },
      });

      return { ok: true, runId: job.runId };
    }
  },

  // Streams replayed and live run events over SSE, closing cleanly after done or error.
  async streamRunEvents(req: Request, res: Response, runId: string): Promise<void> {
    const run = await agentRepository.findRunById(runId);
    if (!run) {
      throw new AppError(404, "NOT_FOUND", "Agent run not found");
    }

    const afterEventId = parseLastEventId(req);

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    let closed = false;
    let replaying = true;
    let lastSentId = afterEventId;
    const bufferedEvents: PersistedRunEvent[] = [];

    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let unsubscribe: (() => void) | null = null;

    const cleanup = () => {
      if (closed) return;
      closed = true;
      if (heartbeatTimer !== null) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
    };

    const endStream = () => {
      cleanup();
      if (!res.writableEnded) {
        res.end();
      }
    };

    const writeEvent = (event: PersistedRunEvent): boolean => {
      if (closed || res.writableEnded) {
        return true;
      }
      if (event.id <= lastSentId) {
        return false;
      }
      lastSentId = event.id;
      res.write(formatSseFrame(event));

      if (isTerminalRunEvent(event.type)) {
        endStream();
        return true;
      }
      return false;
    };

    req.on("close", cleanup);
    res.on("close", cleanup);

    // Subscribe before loading replay rows so no live events are dropped during DB read.
    unsubscribe = subscribeToRunBus(runId, (event) => {
      if (closed) return;
      if (replaying) {
        bufferedEvents.push(event);
        return;
      }
      writeEvent(event);
    });

    try {
      const replayed = await agentRepository.listRunEventsAfter(runId, afterEventId);
      for (const event of replayed) {
        if (writeEvent(event)) {
          return;
        }
      }

      replaying = false;

      for (const event of bufferedEvents) {
        if (writeEvent(event)) {
          return;
        }
      }
      bufferedEvents.length = 0;

      // Re-check run status in case the run finished before we subscribed.
      const latestRun = await agentRepository.findRunById(runId);
      if (latestRun && (latestRun.status === "succeeded" || latestRun.status === "failed")) {
        const trailing = await agentRepository.listRunEventsAfter(runId, lastSentId);
        for (const event of trailing) {
          if (writeEvent(event)) {
            return;
          }
        }
        endStream();
        return;
      }

      if (!closed) {
        heartbeatTimer = setInterval(() => {
          if (closed || res.writableEnded) {
            cleanup();
            return;
          }
          res.write(": heartbeat\n\n");
        }, SSE_HEARTBEAT_INTERVAL_MS);
      }
    } catch (err) {
      cleanup();
      logger.error({ err, runId }, "Error while streaming agent run events");
      if (!res.writableEnded) {
        res.end();
      }
    }
  },
};
