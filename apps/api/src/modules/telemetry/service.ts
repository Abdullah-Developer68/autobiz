// Telemetry facade used by every module. Feature code only calls these functions.
// Module 8 replaces the no-op bodies with PostHog (product events, errors, LLM analytics).
import { env } from "../../config/env";

export type TelemetryEvent =
  | "user_signed_up"
  | "workspace_created"
  | "project_created"
  | "prompt_submitted"
  | "blueprint_generated"
  | "blueprint_approved"
  | "agent_run_failed";

export type TelemetryContext = {
  distinctId: string;
  workspaceId?: string;
  properties?: Record<string, unknown>;
};

export type LlmTraceContext = TelemetryContext & {
  traceId: string;
};

export const telemetryService = {
  isEnabled(): boolean {
    return Boolean(env.POSTHOG_PROJECT_TOKEN) && env.NODE_ENV !== "test";
  },

  // Business event (see SPEC Section 9).
  track(_event: TelemetryEvent, _ctx: TelemetryContext): void {},

  // Error tracking; called by the Express error middleware and job handlers.
  captureException(_error: unknown, _ctx?: Partial<TelemetryContext>): void {},

  // LangChain callback handlers for PostHog LLM analytics. Pass as `callbacks` on LangChain calls.
  llmCallbacks(_ctx: LlmTraceContext): unknown[] {
    return [];
  },

  // Wraps a Vercel AI SDK model so its calls are traced in PostHog LLM analytics.
  wrapAiSdkModel<T>(model: T, _ctx: LlmTraceContext): T {
    return model;
  },

  // Flush queued events before the process exits.
  async shutdown(): Promise<void> {},
};
