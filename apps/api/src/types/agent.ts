// Shared internal types for the agent runtime and blueprint retrieval.
import type { AgentRunEventType } from "@autobiz/types";

export type RetrievedExample = {
  sourceId: string;
  sourceType: "example_blueprint" | "blueprint" | "prompt";
  content: string;
  distance: number;
};

export type PersistedRunEvent = {
  id: number;
  runId: string;
  type: AgentRunEventType;
  payload: Record<string, unknown>;
  createdAt: string;
};
