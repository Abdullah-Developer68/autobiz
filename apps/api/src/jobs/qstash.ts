// Upstash QStash job publisher, inline test dispatcher, and raw-body signature verification.
import type { AgentRunJobBody } from "@autobiz/types";
import { Client, Receiver } from "@upstash/qstash";
import type { Request } from "express";
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { AppError } from "../middleware/errors";

const inlineRunPromises = new Map<string, Promise<void>>();

export function getJobDispatchMode(): "qstash" | "inline" {
  const mode = process.env.JOB_DISPATCH ?? env.JOB_DISPATCH;
  return mode === "inline" ? "inline" : "qstash";
}

export function getAgentRunJobUrl(): string {
  const baseUrl = (process.env.API_PUBLIC_URL ?? env.API_PUBLIC_URL).replace(/\/+$/, "");
  return `${baseUrl}/api/internal/jobs/agent-run`;
}

// Dispatches an agent run either via Upstash QStash or asynchronously in-process for tests.
export async function dispatchAgentRunJob(
  payload: AgentRunJobBody,
  inlineExecutor: (job: AgentRunJobBody) => Promise<void>,
): Promise<void> {
  if (getJobDispatchMode() === "inline") {
    const execution = new Promise<void>((resolve) => {
      setImmediate(() => {
        void inlineExecutor(payload)
          .catch((err) => {
            logger.error({ err, runId: payload.runId }, "Inline agent run execution failed");
          })
          .finally(() => {
            inlineRunPromises.delete(payload.runId);
            resolve();
          });
      });
    });

    inlineRunPromises.set(payload.runId, execution);
    return;
  }

  const token = process.env.QSTASH_TOKEN ?? env.QSTASH_TOKEN;
  if (!token) {
    throw new AppError(
      500,
      "QSTASH_NOT_CONFIGURED",
      "QSTASH_TOKEN is required when JOB_DISPATCH=qstash",
    );
  }

  const baseUrl = process.env.QSTASH_URL ?? env.QSTASH_URL;
  const client = new Client({
    token,
    ...(baseUrl ? { baseUrl } : {}),
  });

  const destinationUrl = getAgentRunJobUrl();
  await client.publishJSON({
    url: destinationUrl,
    body: payload,
    retries: 2,
  });
}

// Lets tests await completion of an inline-dispatched run without polling.
export async function waitForInlineRun(runId: string): Promise<void> {
  const promise = inlineRunPromises.get(runId);
  if (promise) {
    await promise;
  }
}

// Verifies Upstash QStash HMAC signature using the raw request body and returns parsed JSON.
export async function verifyQStashJobRequest(req: Request): Promise<unknown> {
  const signature = req.header("upstash-signature");
  if (!signature) {
    throw new AppError(401, "INVALID_SIGNATURE", "Missing Upstash-Signature header");
  }

  const currentSigningKey =
    process.env.QSTASH_CURRENT_SIGNING_KEY ?? env.QSTASH_CURRENT_SIGNING_KEY;
  const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY ?? env.QSTASH_NEXT_SIGNING_KEY;

  if (!currentSigningKey || !nextSigningKey) {
    throw new AppError(500, "QSTASH_NOT_CONFIGURED", "QStash signing keys are not configured");
  }

  let rawBody: string;
  if (Buffer.isBuffer(req.body)) {
    rawBody = req.body.toString("utf8");
  } else if (typeof req.body === "string") {
    rawBody = req.body;
  } else {
    throw new AppError(400, "INVALID_BODY", "Raw request body is required for signature verification");
  }

  const receiver = new Receiver({
    currentSigningKey,
    nextSigningKey,
  });

  let valid = false;
  try {
    valid = await receiver.verify({
      signature,
      body: rawBody,
      url: getAgentRunJobUrl(),
    });
  } catch (err) {
    logger.warn({ err }, "QStash signature verification threw");
  }

  if (!valid) {
    throw new AppError(401, "INVALID_SIGNATURE", "Invalid Upstash-Signature");
  }

  try {
    return JSON.parse(rawBody);
  } catch {
    throw new AppError(400, "INVALID_JSON", "Malformed JSON job payload");
  }
}
