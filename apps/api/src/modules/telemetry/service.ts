// Telemetry facade used by every module. Feature code only calls these functions.
// Backed by PostHog EU cloud: product events, error tracking and LLM analytics (SPEC Section 9).
// Everything is a no-op in tests or when POSTHOG_PROJECT_TOKEN is missing.
import { LangChainCallbackHandler } from "@posthog/ai/langchain";
import { withTracing } from "@posthog/ai/vercel";
import { PostHog } from "posthog-node";
import { env } from "../../config/env";
import { logger } from "../../lib/logger";
import { maskError, maskPii } from "./pii";

export type TelemetryEvent =
  | "user_signed_up"
  | "workspace_created"
  | "project_created"
  | "prompt_submitted"
  | "blueprint_generated"
  | "blueprint_approved"
  | "agent_run_failed"
  | "site_built"
  | "site_edited";

export type TelemetryContext = {
  distinctId: string;
  workspaceId?: string;
  properties?: Record<string, unknown>;
};

export type LlmTraceContext = TelemetryContext & {
  traceId: string;
};

// Pass this as distinctId when there is no signed-in user; prompt text is then never sent.
export const ANONYMOUS_DISTINCT_ID = "anonymous";

// PostHog group type used for workspace-level analytics.
export const WORKSPACE_GROUP_TYPE = "workspace";

const SHUTDOWN_TIMEOUT_MS = 5_000;

let client: PostHog | null = null;

// Lazily creates one PostHog client for the process lifetime.
function getClient(): PostHog | null {
  if (!telemetryService.isEnabled()) return null;
  if (!client) {
    client = new PostHog(env.POSTHOG_PROJECT_TOKEN as string, {
      host: env.POSTHOG_HOST,
      flushAt: 20,
      flushInterval: 10_000,
    });
    client.on("error", (err: unknown) => logger.warn({ err }, "PostHog client error"));
  }
  return client;
}

function groupsFor(workspaceId?: string): Record<string, string> | undefined {
  return workspaceId ? { [WORKSPACE_GROUP_TYPE]: workspaceId } : undefined;
}

function isAnonymous(distinctId: string | undefined): boolean {
  return !distinctId || distinctId === ANONYMOUS_DISTINCT_ID;
}

// Shape @posthog/ai needs to wrap an AI SDK model (LanguageModel V2/V3).
type TraceableModel = Parameters<typeof withTracing>[0];

// @posthog/ai/vercel withTracing only supports AI SDK v5/v6 models (specificationVersion v2/v3).
// AI SDK v7 models use specificationVersion "v4" and would make withTracing throw.
const TRACEABLE_SPEC_VERSIONS = new Set(["v2", "v3"]);

function isTraceableModel(model: unknown): model is TraceableModel {
  if (typeof model !== "object" || model === null) return false;
  const candidate = model as Record<string, unknown>;
  return (
    typeof candidate.doGenerate === "function" &&
    typeof candidate.doStream === "function" &&
    typeof candidate.specificationVersion === "string" &&
    TRACEABLE_SPEC_VERSIONS.has(candidate.specificationVersion)
  );
}

export const telemetryService = {
  isEnabled(): boolean {
    return Boolean(env.POSTHOG_PROJECT_TOKEN) && env.NODE_ENV !== "test";
  },

  // Business event (see SPEC Section 9). Grouped by workspace when one is known.
  track(event: TelemetryEvent, ctx: TelemetryContext): void {
    const posthog = getClient();
    if (!posthog) return;
    try {
      const groups = groupsFor(ctx.workspaceId);
      posthog.capture({
        distinctId: ctx.distinctId,
        event,
        properties: { ...ctx.properties, source: "api" },
        ...(groups ? { groups } : {}),
      });
      // Register the workspace group once it exists so group analytics has a record.
      if (event === "workspace_created" && ctx.workspaceId) {
        posthog.groupIdentify({
          groupType: WORKSPACE_GROUP_TYPE,
          groupKey: ctx.workspaceId,
          distinctId: ctx.distinctId,
          properties: maskPii(ctx.properties ?? {}) as Record<string, unknown>,
        });
      }
    } catch (err) {
      logger.warn({ err, event }, "Telemetry track failed");
    }
  },

  // Error tracking; called by the Express error middleware and job handlers. Emails are masked.
  captureException(error: unknown, ctx?: Partial<TelemetryContext>): void {
    const posthog = getClient();
    if (!posthog) return;
    try {
      const groups = groupsFor(ctx?.workspaceId);
      posthog.captureException(maskError(error), {
        ...(ctx?.distinctId ? { distinctId: ctx.distinctId } : {}),
        properties: {
          ...(maskPii(ctx?.properties ?? {}) as Record<string, unknown>),
          source: "api",
          ...(groups ? { $groups: groups } : {}),
        },
      });
    } catch (err) {
      logger.warn({ err }, "Telemetry captureException failed");
    }
  },

  // LangChain callback handlers for PostHog LLM analytics ($ai_generation events).
  // Pass as `callbacks` on LangChain calls. Prompt text is hidden for anonymous users.
  llmCallbacks(ctx: LlmTraceContext): unknown[] {
    const posthog = getClient();
    if (!posthog) return [];
    return [
      new LangChainCallbackHandler({
        client: posthog,
        distinctId: isAnonymous(ctx.distinctId) ? undefined : ctx.distinctId,
        traceId: ctx.traceId,
        properties: { ...ctx.properties, source: "api" },
        groups: groupsFor(ctx.workspaceId),
        privacyMode: isAnonymous(ctx.distinctId),
      }),
    ];
  },

  // Wraps a Vercel AI SDK model so its calls are traced in PostHog LLM analytics.
  // Models from unsupported SDK majors are passed through unwrapped so AI calls still work.
  wrapAiSdkModel<T>(model: T, ctx: LlmTraceContext): T {
    const posthog = getClient();
    if (!posthog || !isTraceableModel(model)) return model;
    const groups = groupsFor(ctx.workspaceId);
    try {
      return withTracing(model, posthog, {
        ...(isAnonymous(ctx.distinctId) ? {} : { posthogDistinctId: ctx.distinctId }),
        posthogTraceId: ctx.traceId,
        posthogProperties: { ...ctx.properties, source: "api" },
        posthogPrivacyMode: isAnonymous(ctx.distinctId),
        ...(groups ? { posthogGroups: groups } : {}),
      }) as T;
    } catch (err) {
      logger.warn({ err }, "PostHog model tracing unavailable; using unwrapped model");
      return model;
    }
  },

  // Flush queued events before the process exits.
  async shutdown(): Promise<void> {
    if (!client) return;
    const current = client;
    client = null;
    try {
      await current.shutdown(SHUTDOWN_TIMEOUT_MS);
    } catch (err) {
      logger.warn({ err }, "Telemetry shutdown failed");
    }
  },
};
