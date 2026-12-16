// Live agent run parts: the six LangGraph steps as a progress card, reading steps as tool lines
// and the "Working for Ns" timer. All read the chat store (SSE events).
"use client";

import { useEffect, useState } from "react";
import {
  useRunFinishedAt,
  useRunKind,
  useRunStartedAt,
  useRunStatus,
  useRunSteps,
} from "@/stores/chat";
import type { ProgressRow, RunStepProgress, ToolStepLine } from "@/types/chat";
import { ProgressCard } from "./progress-card";
import { ToolStepLines } from "./tool-step-lines";

function formatDuration(ms: number): string {
  if (ms < 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.round(ms / 1000)}s`;
}

function toRow(step: RunStepProgress): ProgressRow {
  switch (step.status) {
    case "completed":
      return {
        id: step.step,
        label: step.label,
        state: "done",
        meta: step.durationMs ? formatDuration(step.durationMs) : undefined,
      };
    case "started":
      return { id: step.step, label: step.label, state: "current" };
    case "retrying":
      return { id: step.step, label: step.label, state: "retrying" };
    default:
      return { id: step.step, label: step.label, state: "queued" };
  }
}

// Old blueprint runs still have kind "blueprint" in the DB, so their title stays mapped
const TITLES = {
  blueprint: { running: "Drafting your blueprint", done: "Blueprint drafted" },
  build: { running: "Building your site", done: "Site is live" },
  edit: { running: "Updating your site", done: "Site updated" },
} as const;

export function RunProgressCard() {
  const steps = useRunSteps();
  const status = useRunStatus();
  const kind = useRunKind() ?? "build";
  if (steps.length === 0) return null;
  const title =
    status === "running"
      ? TITLES[kind].running
      : status === "failed"
        ? "Run stopped"
        : TITLES[kind].done;
  return <ProgressCard kind="build" title={title} rows={steps.map(toRow)} currentLabel="Working" />;
}

// Reading the request and finding examples show as activity lines, like file reads in the designs
const TOOL_LINE_STEPS = {
  understand_request: { icon: "search", label: "Read your request" },
  retrieve_examples: { icon: "branch", label: "Matched similar apps" },
  read_context: { icon: "file", label: "Read the blueprint and files" },
} as const;

export function RunToolLines() {
  const steps = useRunSteps();
  const lines: ToolStepLine[] = [];
  for (const step of steps) {
    const meta = TOOL_LINE_STEPS[step.step as keyof typeof TOOL_LINE_STEPS];
    if (!meta || step.status !== "completed") continue;
    lines.push({
      id: step.step,
      icon: meta.icon,
      label: meta.label,
      detail: step.durationMs ? formatDuration(step.durationMs) : undefined,
      more: step.message ? [step.message] : undefined,
    });
  }
  return <ToolStepLines lines={lines} />;
}

// "Working for 3s" while the run streams, "Worked for 3s" once it ends.
export function RunTimer() {
  const startedAt = useRunStartedAt();
  const finishedAt = useRunFinishedAt();
  const status = useRunStatus();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (status !== "running") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  if (!startedAt) return null;
  const end = finishedAt ?? now;
  const seconds = Math.max(0, Math.round((end - startedAt) / 1000));
  return (
    <span className="text-[13px] font-medium text-ab-gray">
      {status === "running" ? "Working" : "Worked"} for {seconds}s
    </span>
  );
}
