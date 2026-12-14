// Web-only chat timeline types shared by chat store and builder components.
import type { AgentStep } from "@autobiz/types";

export type RunStepStatus = "pending" | "started" | "retrying" | "completed";

export type RunStepProgress = {
  step: AgentStep;
  label: string;
  status: RunStepStatus;
  message?: string;
  startedAt?: number;
  durationMs?: number;
};

export const AGENT_STEP_ORDER: ReadonlyArray<{ step: AgentStep; label: string }> = [
  { step: "understand_request", label: "Understanding request" },
  { step: "retrieve_examples", label: "Retrieving examples" },
  { step: "generate_blueprint", label: "Generating blueprint" },
  { step: "validate", label: "Validating schema" },
  { step: "persist_blueprint", label: "Saving blueprint" },
  { step: "reply", label: "Replying" },
];
