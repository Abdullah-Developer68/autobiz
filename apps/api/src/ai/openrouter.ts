// OpenRouter clients for LangChain chat/embeddings and Vercel AI SDK streaming.
import { BlueprintSchema } from "@autobiz/schemas";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { z } from "zod";
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { AppError } from "../middleware/errors";
import { telemetryService, type LlmTraceContext } from "../modules/telemetry/service";

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

const DEFAULT_CHAT_TIMEOUT_MS = 60_000;
const DEFAULT_EMBED_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_RETRIES = 2;

const BlueprintJsonSchema = z.toJSONSchema(BlueprintSchema) as Record<string, unknown>;

export function getChatModels(): string[] {
  const primary = (process.env.OPENROUTER_CHAT_MODEL ?? env.OPENROUTER_CHAT_MODEL).trim();
  const rawFallbacks = process.env.OPENROUTER_FALLBACK_MODELS ?? env.OPENROUTER_FALLBACK_MODELS;
  const fallbacks = rawFallbacks
    .split(",")
    .map((model) => model.trim())
    .filter((model) => model.length > 0 && model !== primary);

  return [primary, ...fallbacks];
}

function getApiKey(): string {
  const key = process.env.OPENROUTER_API_KEY ?? env.OPENROUTER_API_KEY;
  if (!key) {
    throw new AppError(500, "AI_NOT_CONFIGURED", "OPENROUTER_API_KEY is not configured");
  }
  return key;
}

function getDefaultHeaders(): Record<string, string> {
  return {
    "HTTP-Referer": env.WEB_ORIGIN,
    "X-Title": "AutoBiz",
  };
}

export type CreateChatModelOptions = {
  temperature?: number;
  timeoutMs?: number;
  maxRetries?: number;
};

// LangChain chat model pointed at OpenRouter with automatic model fallback array.
export function createChatModel(options: CreateChatModelOptions = {}): ChatOpenAI {
  const models = getChatModels();
  const primary = models[0] ?? env.OPENROUTER_CHAT_MODEL;

  return new ChatOpenAI({
    apiKey: getApiKey(),
    model: primary,
    temperature: options.temperature ?? 0.2,
    timeout: options.timeoutMs ?? DEFAULT_CHAT_TIMEOUT_MS,
    maxRetries: options.maxRetries ?? DEFAULT_MAX_RETRIES,
    configuration: {
      baseURL: OPENROUTER_BASE_URL,
      defaultHeaders: getDefaultHeaders(),
    },
    modelKwargs: {
      models,
    },
  });
}

// Structured output runnable using Zod 4's JSON Schema export so we can validate and repair in LangGraph.
export function createStructuredBlueprintModel(options: CreateChatModelOptions = {}) {
  const chat = createChatModel(options);
  return chat.withStructuredOutput(BlueprintJsonSchema, {
    name: "app_blueprint",
    method: "jsonSchema",
    strict: false,
    includeRaw: true,
  });
}

export type CreateEmbeddingModelOptions = {
  timeoutMs?: number;
  maxRetries?: number;
};

// LangChain embeddings client pointed at OpenRouter requesting 1024-dim vectors.
export function createEmbeddingModel(options: CreateEmbeddingModelOptions = {}): OpenAIEmbeddings {
  const embedModel = (process.env.OPENROUTER_EMBED_MODEL ?? env.OPENROUTER_EMBED_MODEL).trim();
  const dimensions = env.EMBEDDING_DIMENSIONS;

  return new OpenAIEmbeddings({
    apiKey: getApiKey(),
    model: embedModel,
    dimensions,
    timeout: options.timeoutMs ?? DEFAULT_EMBED_TIMEOUT_MS,
    maxRetries: options.maxRetries ?? DEFAULT_MAX_RETRIES,
    configuration: {
      baseURL: OPENROUTER_BASE_URL,
      defaultHeaders: getDefaultHeaders(),
    },
  });
}

// Vercel AI SDK model for streaming Byte's conversational reply tokens, wrapped for PostHog LLM analytics.
export function createStreamingReplyModel(traceCtx: LlmTraceContext) {
  const models = getChatModels();
  const primary = models[0] ?? env.OPENROUTER_CHAT_MODEL;
  const openrouter = createOpenRouter({
    apiKey: getApiKey(),
    baseURL: OPENROUTER_BASE_URL,
    headers: getDefaultHeaders(),
  });

  const model = openrouter.chat(primary, {
    models,
  });

  return telemetryService.wrapAiSdkModel(model, traceCtx);
}

// Vercel AI SDK model that writes website code: site model first, then the chat fallbacks.
// Reasoning effort stays low so tokens go to the code, not to thinking (cost rule, SPEC 4).
export function createSiteCodeModel(traceCtx: LlmTraceContext) {
  const primary = (process.env.OPENROUTER_SITE_MODEL ?? env.OPENROUTER_SITE_MODEL).trim();
  const fallbacks = (process.env.OPENROUTER_SITE_FALLBACK_MODELS ?? env.OPENROUTER_SITE_FALLBACK_MODELS)
    .split(",")
    .map((model) => model.trim())
    .filter((model) => model.length > 0 && model !== primary);
  const models = [primary, ...fallbacks].slice(0, 3);
  const openrouter = createOpenRouter({
    apiKey: getApiKey(),
    baseURL: OPENROUTER_BASE_URL,
    headers: getDefaultHeaders(),
  });

  const model = openrouter.chat(primary, {
    models,
    reasoning: { effort: "low", exclude: true },
  });

  return telemetryService.wrapAiSdkModel(model, traceCtx);
}

// Pulls a JSON object out of raw model text when a fallback model wraps JSON in markdown fences.
export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    // Fall through to fenced or braced extraction.
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch {
      // Fall through to first-brace extraction.
    }
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    } catch {
      return null;
    }
  }

  return null;
}

export function extractModelName(rawMessage: unknown): string | undefined {
  if (!rawMessage || typeof rawMessage !== "object") {
    return undefined;
  }
  const meta = (rawMessage as { response_metadata?: Record<string, unknown> }).response_metadata;
  if (!meta) {
    return undefined;
  }
  if (typeof meta.model_name === "string" && meta.model_name.length > 0) {
    return meta.model_name;
  }
  if (typeof meta.model === "string" && meta.model.length > 0) {
    return meta.model;
  }
  return undefined;
}

function getErrorStatus(err: unknown): number | undefined {
  if (!err || typeof err !== "object") {
    return undefined;
  }
  const record = err as Record<string, unknown>;
  if (typeof record.status === "number") return record.status;
  if (typeof record.statusCode === "number") return record.statusCode;
  if (record.response && typeof record.response === "object") {
    const respStatus = (record.response as Record<string, unknown>).status;
    if (typeof respStatus === "number") return respStatus;
  }
  return undefined;
}

function isRetryableAiError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 408 || status === 429 || (status !== undefined && status >= 500)) {
    return true;
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (
      msg.includes("timeout") ||
      msg.includes("timed out") ||
      msg.includes("econnreset") ||
      msg.includes("fetch failed") ||
      msg.includes("network")
    ) {
      return true;
    }
  }
  return false;
}

// Retries transient OpenRouter failures with exponential backoff (up to 2 retries by default).
export async function withAiRetry<T>(
  operation: () => Promise<T>,
  options: { maxRetries?: number; baseDelayMs?: number; label?: string } = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const baseDelayMs = options.baseDelayMs ?? (env.NODE_ENV === "test" ? 20 : 500);
  const label = options.label ?? "ai_call";

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (attempt >= maxRetries || !isRetryableAiError(err)) {
        throw mapAiError(err);
      }
      const delayMs = baseDelayMs * 2 ** attempt;
      logger.warn(
        { attempt: attempt + 1, maxRetries, delayMs, label, err },
        "Transient AI provider error; retrying with backoff",
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw mapAiError(lastError);
}

// Maps provider/SDK errors into stable AppError codes for API responses and SSE error events.
export function mapAiError(err: unknown): AppError {
  if (err instanceof AppError) {
    return err;
  }

  const status = getErrorStatus(err);
  const message = err instanceof Error ? err.message : "AI provider request failed";
  const lower = message.toLowerCase();

  if (status === 401 || status === 403) {
    return new AppError(502, "AI_AUTH_ERROR", "AI provider authentication or access denied");
  }
  if (status === 429 || lower.includes("rate limit")) {
    return new AppError(429, "AI_RATE_LIMITED", "AI provider rate limit exceeded; please retry");
  }
  if (status === 408 || lower.includes("timeout") || lower.includes("timed out")) {
    return new AppError(504, "AI_TIMEOUT", "AI provider request timed out");
  }
  if (status !== undefined && status >= 500) {
    return new AppError(502, "AI_UPSTREAM_ERROR", "AI provider is temporarily unavailable");
  }

  return new AppError(502, "AI_PROVIDER_ERROR", message);
}
