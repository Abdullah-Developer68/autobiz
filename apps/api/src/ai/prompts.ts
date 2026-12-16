// Prompt builders for Byte's LangGraph workflow and conversational reply.
import type { Blueprint } from "@autobiz/types";
import type { RetrievedExample } from "../types/agent";

export type PromptMessageTuple = ["system" | "human", string];

// Prompts stay short to save credits (SPEC 4 cost rule)
const EXAMPLE_MAX_CHARS = 1_500;
const MAX_EXAMPLES = 2;
const STACK_RULE = 'stack must be exactly { "frontend": "Next.js", "backend": "Convex", "auth": "Clerk" }.';

export function buildUnderstandRequestMessages(
  prompt: string,
  existingBlueprint: Blueprint | null,
): PromptMessageTuple[] {
  const modeNote = existingBlueprint
    ? `Revision of "${existingBlueprint.appName}": what should change?`
    : "New app: domain, users, main workflows, key data.";

  return [
    [
      "system",
      "You are Byte, an app architect. Sum up the request in 3 short sentences. No JSON, no code.",
    ],
    [
      "human",
      `${modeNote}\n\nFounder prompt:\n${prompt}${
        existingBlueprint
          ? `\n\nCurrent blueprint summary:\n${existingBlueprint.summary}`
          : ""
      }`,
    ],
  ];
}

export function buildGenerateBlueprintMessages(input: {
  prompt: string;
  understoodSummary: string;
  examples: RetrievedExample[];
  existingBlueprint: Blueprint | null;
}): PromptMessageTuple[] {
  const examplesBlock = input.examples
    .slice(0, MAX_EXAMPLES)
    .map((ex, idx) => `Example ${idx + 1}:\n${ex.content.slice(0, EXAMPLE_MAX_CHARS)}`)
    .join("\n\n");

  const revisionBlock = input.existingBlueprint
    ? `\nBlueprint to revise (keep what is not asked to change):\n${JSON.stringify(input.existingBlueprint)}`
    : "";

  return [
    [
      "system",
      [
        "You are Byte, an app architect. Return a realistic JSON blueprint for the schema.",
        STACK_RULE,
        "Keep it small: 3-6 pages, 2-5 tables, 2-3 roles, 4-8 features. No empty strings or arrays.",
      ].join(" "),
    ],
    [
      "human",
      [
        `Request:\n${input.prompt}`,
        `\nBrief:\n${input.understoodSummary}`,
        examplesBlock ? `\nExamples:\n${examplesBlock}` : "",
        revisionBlock,
      ]
        .filter(Boolean)
        .join("\n"),
    ],
  ];
}

export function buildRepairBlueprintMessages(input: {
  prompt: string;
  malformedCandidate: unknown;
  validationErrors: string;
}): PromptMessageTuple[] {
  const candidateJson =
    typeof input.malformedCandidate === "string"
      ? input.malformedCandidate
      : JSON.stringify(input.malformedCandidate ?? null);

  return [
    [
      "system",
      ["Fix this JSON blueprint so it passes the schema. Keep its intent.", STACK_RULE].join(" "),
    ],
    [
      "human",
      [
        `Request: ${input.prompt}`,
        `\nErrors:\n${input.validationErrors}`,
        `\nBlueprint:\n${candidateJson}`,
      ].join("\n"),
    ],
  ];
}

export function buildReplySystemPrompt(): string {
  return "You are Byte, a friendly app builder. In 2-4 short sentences, sum up the blueprint (name, main pages, data, key features), then invite the founder to review it and approve or ask for changes. No JSON.";
}

export function buildReplyUserPrompt(input: {
  prompt: string;
  blueprint: Blueprint;
  version: number;
  isRevision: boolean;
}): string {
  const pageNames = input.blueprint.pages.map((p) => `${p.name} (${p.route})`).join(", ");
  const tableNames = input.blueprint.dataModel.map((m) => m.table).join(", ");
  const mustFeatures = input.blueprint.features
    .filter((f) => f.priority === "must")
    .map((f) => f.name)
    .join(", ");

  return [
    input.isRevision
      ? `The founder revised their blueprint to version ${input.version}.`
      : `The founder created blueprint version ${input.version}.`,
    `Founder prompt: ${input.prompt}`,
    `App name: ${input.blueprint.appName}`,
    `Summary: ${input.blueprint.summary}`,
    `Stack: ${input.blueprint.stack.frontend} + ${input.blueprint.stack.backend} + ${input.blueprint.stack.auth}`,
    `Pages: ${pageNames}`,
    `Data tables: ${tableNames}`,
    `Must-have features: ${mustFeatures || input.blueprint.features.map((f) => f.name).join(", ")}`,
  ].join("\n");
}
