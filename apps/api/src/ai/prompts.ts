// Prompt builders for Byte's LangGraph workflow and conversational reply.
import type { Blueprint } from "@autobiz/types";
import type { RetrievedExample } from "../types/agent";

export type PromptMessageTuple = ["system" | "human", string];

export function buildUnderstandRequestMessages(
  prompt: string,
  existingBlueprint: Blueprint | null,
): PromptMessageTuple[] {
  const modeNote = existingBlueprint
    ? `This is a revision request for an existing blueprint named "${existingBlueprint.appName}". Summarize what the founder wants changed or added.`
    : "This is a new app request. Summarize the business domain, target users, core workflows, and key entities.";

  return [
    [
      "system",
      "You are Byte, AutoBiz's AI software architect. Distill the founder's request into a clear, concise 3-5 sentence specification brief. Do not output JSON or code.",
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
  const examplesBlock =
    input.examples.length > 0
      ? input.examples
          .map(
            (ex, idx) =>
              `Example ${idx + 1} (${ex.sourceType}, id=${ex.sourceId}):\n${ex.content}`,
          )
          .join("\n\n")
      : "No reference examples available.";

  const revisionBlock = input.existingBlueprint
    ? `\n\nExisting blueprint to revise (preserve unaffected parts unless the founder asks to change them):\n${JSON.stringify(input.existingBlueprint, null, 2)}`
    : "";

  return [
    [
      "system",
      [
        "You are Byte, AutoBiz's AI software architect.",
        "Return a complete, realistic JSON blueprint matching the required schema.",
        'CRITICAL: stack MUST always be exact literals: { "frontend": "Next.js", "backend": "Convex", "auth": "Clerk" }.',
        "Include practical pages (with routes like / and /dashboard), Convex dataModel tables with typed fields and relations, roles with permissions, prioritized features (must/should/could), integrations, and concrete acceptanceCriteria.",
        "Every string field must be non-empty and required arrays (targetUsers, pages, dataModel, fields, roles, features, acceptanceCriteria) must have at least 1 item.",
      ].join(" "),
    ],
    [
      "human",
      [
        `Founder prompt:\n${input.prompt}`,
        `\nAnalyzed brief:\n${input.understoodSummary}`,
        `\nReference examples for inspiration:\n${examplesBlock}`,
        revisionBlock,
      ].join("\n"),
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
      : JSON.stringify(input.malformedCandidate ?? null, null, 2);

  return [
    [
      "system",
      [
        "You are Byte, AutoBiz's AI software architect.",
        "Fix the malformed JSON blueprint so it strictly passes every schema rule.",
        'CRITICAL: stack MUST be { "frontend": "Next.js", "backend": "Convex", "auth": "Clerk" }.',
        "Keep the founder's original intent intact while fixing every listed validation error.",
      ].join(" "),
    ],
    [
      "human",
      [
        `Original founder prompt:\n${input.prompt}`,
        `\nValidation errors to fix:\n${input.validationErrors}`,
        `\nPrevious malformed blueprint:\n${candidateJson}`,
      ].join("\n"),
    ],
  ];
}

export function buildReplySystemPrompt(): string {
  return [
    "You are Byte, AutoBiz's friendly and sharp AI product builder.",
    "Write a concise, clear response (3-6 sentences or short bullet points) summarizing the blueprint you just generated or updated.",
    "Highlight the app name, main pages, core data tables, and key features.",
    "End by inviting the founder to review the blueprint panel and either request revisions or click Approve to continue.",
    "Never output raw JSON.",
  ].join(" ");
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
