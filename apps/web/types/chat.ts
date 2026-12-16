// Web-only chat types shared by the chat store, the sample transcript and the chat components.
import type { AgentRunKind, AgentStep, ProjectFile, ProjectFileKind } from "@autobiz/types";

export type RunStepStatus = "pending" | "started" | "retrying" | "completed";

export type RunStepProgress = {
  step: AgentStep;
  label: string;
  status: RunStepStatus;
  message?: string;
  startedAt?: number;
  durationMs?: number;
};

// Human titles for the LangGraph steps, in run order (rows of the progress card)
export const AGENT_STEP_ORDER: ReadonlyArray<{ step: AgentStep; label: string }> = [
  { step: "understand_request", label: "Understand your request" },
  { step: "retrieve_examples", label: "Find similar apps" },
  { step: "generate_blueprint", label: "Draft pages, data and roles" },
  { step: "validate", label: "Check the blueprint" },
  { step: "persist_blueprint", label: "Save a new version" },
  { step: "reply", label: "Write a summary" },
];

// Website build / edit steps (SPEC 13); sandbox and code steps run at the same time
export const SITE_STEP_ORDER: ReadonlyArray<{ step: AgentStep; label: string }> = [
  { step: "read_context", label: "Read the blueprint and files" },
  { step: "generate_code", label: "Write the page code" },
  { step: "prepare_sandbox", label: "Prepare the Daytona sandbox" },
  { step: "write_files", label: "Save files to the sandbox" },
  { step: "start_preview", label: "Load the live preview" },
  { step: "reply", label: "Write a summary" },
];

export function stepOrderFor(kind: AgentRunKind) {
  return kind === "blueprint" ? AGENT_STEP_ORDER : SITE_STEP_ORDER;
}

// File chip in the composer while it uploads and after
export type ComposerAttachment = {
  localId: string;
  name: string;
  kind: ProjectFileKind;
  status: "uploading" | "ready" | "failed";
  file: ProjectFile | null;
};

// Icons the chat can show on tool-step lines and suggestion chips
export type ChatIconName =
  | "search"
  | "branch"
  | "file"
  | "check"
  | "alarm"
  | "bell"
  | "store"
  | "calendar"
  | "megaphone"
  | "sparkles";

// One collapsible activity line under the assistant header ("Read menu-prices.csv  24 items")
export type ToolStepLine = {
  id: string;
  icon: ChatIconName;
  label: string;
  // Short mono detail next to the label
  detail?: string;
  // Lines shown when the row is expanded
  more?: ReadonlyArray<string>;
};

// One row of a progress card ("Building your app", "First, a little about what you want")
export type ProgressRow = {
  id: string;
  label: string;
  state: "done" | "current" | "retrying" | "queued";
  // Done: duration ("4s") or answer ("Taking orders by phone")
  meta?: string;
};

export type ProgressCardKind = "build" | "questions";

export type SuggestionChip = { label: string; icon: ChatIconName; prompt: string };

export type FixLine = { label: string; state: "done" | "running" };

// Extra blocks the sample transcript adds to fixture messages (mock mode only)
export type SampleMessageExtras = {
  attachments?: ReadonlyArray<string>;
  workingSeconds?: number;
  toolSteps?: ReadonlyArray<ToolStepLine>;
  progress?: { kind: ProgressCardKind; title: string; rows: ReadonlyArray<ProgressRow> };
  fix?: { title: string; attempt: number; maxAttempts: number; lines: ReadonlyArray<FixLine> };
  suggestions?: ReadonlyArray<SuggestionChip>;
};
