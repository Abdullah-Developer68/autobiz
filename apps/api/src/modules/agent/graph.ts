// LangGraph StateGraph orchestrating Byte's blueprint generation workflow (SPEC Section 7).
import { randomUUID } from "node:crypto";
import type { Blueprint } from "@autobiz/types";
import type { Callbacks } from "@langchain/core/callbacks/manager";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { streamText } from "ai";
import {
  MAX_BLUEPRINT_REPAIR_ATTEMPTS,
  buildGenerateBlueprintMessages,
  buildRepairBlueprintMessages,
  buildReplySystemPrompt,
  buildReplyUserPrompt,
  buildUnderstandRequestMessages,
  createChatModel,
  createEmbeddingModel,
  createStreamingReplyModel,
  createStructuredBlueprintModel,
  extractJsonFromText,
  extractModelName,
  withAiRetry,
  validateAndRepairBlueprint,
} from "../../ai/index";
import { logger } from "../../lib/logger";
import type { RetrievedExample } from "../../types/agent";
import { blueprintRepository } from "../blueprint/repository";
import { chatRepository } from "../chat/repository";
import { telemetryService, type LlmTraceContext } from "../telemetry/service";
import { appendAndEmitRunEvent } from "./events";
import { agentRepository } from "./repository";

const AgentGraphState = Annotation.Root({
  runId: Annotation<string>(),
  projectId: Annotation<string>(),
  threadId: Annotation<string>(),
  workspaceId: Annotation<string>(),
  userId: Annotation<string>(),
  prompt: Annotation<string>(),
  // Text of documents attached to the message (already cut short)
  fileContext: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => "",
  }),
  // The site build starts right after this run (SPEC 7 item 8)
  autoBuild: Annotation<boolean>({
    reducer: (_prev, next) => next,
    default: () => false,
  }),

  existingBlueprint: Annotation<Blueprint | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  understoodSummary: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => "",
  }),
  examples: Annotation<RetrievedExample[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),
  rawCandidate: Annotation<unknown>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  validatedBlueprint: Annotation<Blueprint | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  blueprintId: Annotation<string | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  blueprintVersion: Annotation<number>({
    reducer: (_prev, next) => next,
    default: () => 0,
  }),
  replyMessageId: Annotation<string | null>({
    reducer: (_prev, next) => next,
    default: () => null,
  }),
  replyText: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => "",
  }),
  modelUsed: Annotation<string | null>({
    reducer: (_prev, next) => next ?? _prev,
    default: () => null,
  }),
});

type GraphState = typeof AgentGraphState.State;

// The request as the model sees it: the prompt plus any attached document text
function promptWithFiles(state: GraphState): string {
  return state.fileContext ? `${state.prompt}\n\nFrom attached files:\n${state.fileContext}` : state.prompt;
}

function makeTraceContext(state: GraphState): LlmTraceContext {
  return {
    distinctId: state.userId,
    workspaceId: state.workspaceId,
    traceId: state.runId,
    properties: {
      projectId: state.projectId,
      threadId: state.threadId,
      runId: state.runId,
    },
  };
}

function toTextContent(content: unknown): string {
  if (typeof content === "string") {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          return String((part as { text?: unknown }).text ?? "");
        }
        return "";
      })
      .join("");
  }
  return String(content ?? "");
}

function extractStructuredCandidate(result: { parsed?: unknown; raw?: unknown }): unknown {
  if (result.parsed && typeof result.parsed === "object") {
    return result.parsed;
  }
  const rawObj = result.raw as { content?: unknown } | undefined;
  const rawText = toTextContent(rawObj?.content);
  return extractJsonFromText(rawText) ?? rawText;
}

async function emitStep(
  runId: string,
  step: string,
  status: "started" | "completed" | "retrying",
  message?: string,
): Promise<void> {
  if (status === "started") {
    await agentRepository.updateCurrentStep(runId, step);
  }
  await appendAndEmitRunEvent(runId, "step", {
    step,
    status,
    ...(message ? { message } : {}),
  });
}

async function understandRequestNode(state: GraphState): Promise<Partial<GraphState>> {
  await emitStep(state.runId, "understand_request", "started", "Analyzing your request");

  const latest = await blueprintRepository.findLatestByProject(state.projectId);
  const existingBlueprint = latest?.content ?? null;

  const traceCtx = makeTraceContext(state);
  const callbacks = telemetryService.llmCallbacks(traceCtx) as Callbacks;
  const model = createChatModel({ temperature: 0.2 });

  const response = await withAiRetry(
    () =>
      model.invoke(buildUnderstandRequestMessages(promptWithFiles(state), existingBlueprint), {
        callbacks,
      }),
    { label: "understand_request" },
  );

  const summary = toTextContent(response.content).trim() || state.prompt;
  const modelUsed = extractModelName(response) ?? null;

  await emitStep(
    state.runId,
    "understand_request",
    "completed",
    existingBlueprint
      ? `Prepared revision plan for ${existingBlueprint.appName}`
      : "Understood app requirements",
  );

  return {
    existingBlueprint,
    understoodSummary: summary,
    modelUsed,
  };
}

async function retrieveExamplesNode(state: GraphState): Promise<Partial<GraphState>> {
  await emitStep(state.runId, "retrieve_examples", "started", "Searching similar blueprints");

  let examples: RetrievedExample[] = [];
  try {
    const embedder = createEmbeddingModel();
    const queryText = `${state.prompt}\n\n${state.understoodSummary}`;
    const vector = await withAiRetry(() => embedder.embedQuery(queryText), {
      label: "retrieve_examples_embed",
    });

    if (vector.length > 0) {
      examples = await blueprintRepository.findSimilarExamples({
        workspaceId: state.workspaceId,
        vector,
        limit: 3,
      });
    }
  } catch (err) {
    logger.warn({ err, runId: state.runId }, "Example retrieval failed; continuing without examples");
  }

  await emitStep(
    state.runId,
    "retrieve_examples",
    "completed",
    `Found ${examples.length} reference example${examples.length === 1 ? "" : "s"}`,
  );

  return { examples };
}

async function generateBlueprintNode(state: GraphState): Promise<Partial<GraphState>> {
  await emitStep(
    state.runId,
    "generate_blueprint",
    "started",
    state.existingBlueprint ? "Revising app blueprint" : "Generating app blueprint",
  );

  const traceCtx = makeTraceContext(state);
  const callbacks = telemetryService.llmCallbacks(traceCtx) as Callbacks;
  const structuredModel = createStructuredBlueprintModel({ temperature: 0.2 });

  const messages = buildGenerateBlueprintMessages({
    prompt: promptWithFiles(state),
    understoodSummary: state.understoodSummary,
    examples: state.examples,
    existingBlueprint: state.existingBlueprint,
  });

  const result = await withAiRetry(
    () => structuredModel.invoke(messages, { callbacks }),
    { label: "generate_blueprint" },
  );

  const candidate = extractStructuredCandidate(result);
  const modelUsed = extractModelName(result.raw) ?? null;

  await emitStep(state.runId, "generate_blueprint", "completed", "Draft blueprint generated");

  return {
    rawCandidate: candidate,
    modelUsed,
  };
}

async function validateBlueprintNode(state: GraphState): Promise<Partial<GraphState>> {
  await emitStep(state.runId, "validate", "started", "Validating blueprint schema");

  const traceCtx = makeTraceContext(state);
  const callbacks = telemetryService.llmCallbacks(traceCtx) as Callbacks;
  let lastModelUsed: string | null = null;

  const { blueprint, repairAttempts } = await validateAndRepairBlueprint({
    candidate: state.rawCandidate,
    maxRepairs: MAX_BLUEPRINT_REPAIR_ATTEMPTS,
    onRetry: async (attempt) => {
      await emitStep(
        state.runId,
        "validate",
        "retrying",
        `Repairing blueprint schema (attempt ${attempt}/${MAX_BLUEPRINT_REPAIR_ATTEMPTS})`,
      );
    },
    repairFn: async (malformedCandidate, validationErrors) => {
      const structuredModel = createStructuredBlueprintModel({ temperature: 0.1 });
      const repairMessages = buildRepairBlueprintMessages({
        prompt: state.prompt,
        malformedCandidate,
        validationErrors,
      });

      const repaired = await withAiRetry(
        () => structuredModel.invoke(repairMessages, { callbacks }),
        { label: "repair_blueprint" },
      );

      lastModelUsed = extractModelName(repaired.raw) ?? lastModelUsed;
      return extractStructuredCandidate(repaired);
    },
  });

  await emitStep(
    state.runId,
    "validate",
    "completed",
    repairAttempts > 0
      ? `Blueprint validated after ${repairAttempts} repair attempt${repairAttempts === 1 ? "" : "s"}`
      : "Blueprint passed schema validation",
  );

  return {
    validatedBlueprint: blueprint,
    modelUsed: lastModelUsed,
  };
}

async function persistBlueprintNode(state: GraphState): Promise<Partial<GraphState>> {
  await emitStep(state.runId, "persist_blueprint", "started", "Saving blueprint version");

  if (!state.validatedBlueprint) {
    throw new Error("Validated blueprint missing before persistence");
  }

  const saved = await blueprintRepository.createNewVersion({
    projectId: state.projectId,
    sourcePrompt: state.prompt,
    content: state.validatedBlueprint,
    createdBy: state.userId,
  });

  // Store an embedding of prompt + summary so future runs in this workspace can retrieve it.
  try {
    const embedder = createEmbeddingModel();
    const embeddingText = `${state.prompt}\n\n${saved.content.appName}: ${saved.content.summary}`;
    const vector = await withAiRetry(() => embedder.embedQuery(embeddingText), {
      label: "persist_blueprint_embed",
    });

    if (vector.length > 0) {
      await blueprintRepository.storeEmbedding({
        workspaceId: state.workspaceId,
        projectId: state.projectId,
        sourceType: "blueprint",
        sourceId: saved.id,
        content: embeddingText,
        vector,
      });
    }
  } catch (err) {
    logger.warn({ err, runId: state.runId, blueprintId: saved.id }, "Failed to store blueprint embedding");
  }

  await appendAndEmitRunEvent(state.runId, "blueprint", {
    blueprintId: saved.id,
    version: saved.version,
    content: saved.content,
  });

  telemetryService.track("blueprint_generated", {
    distinctId: state.userId,
    workspaceId: state.workspaceId,
    properties: {
      projectId: state.projectId,
      runId: state.runId,
      blueprintId: saved.id,
      version: saved.version,
      isRevision: Boolean(state.existingBlueprint),
    },
  });

  await emitStep(
    state.runId,
    "persist_blueprint",
    "completed",
    `Saved blueprint version ${saved.version}`,
  );

  return {
    blueprintId: saved.id,
    blueprintVersion: saved.version,
  };
}

async function replyNode(state: GraphState): Promise<Partial<GraphState>> {
  await emitStep(state.runId, "reply", "started", "Writing summary response");

  if (!state.validatedBlueprint) {
    throw new Error("Validated blueprint missing before reply");
  }

  const messageId = randomUUID();
  const traceCtx = makeTraceContext(state);
  const model = createStreamingReplyModel(traceCtx);

  let fullReply = "";
  let modelUsed: string | null = null;

  const streamResult = streamText({
    model,
    system: buildReplySystemPrompt(),
    prompt: buildReplyUserPrompt({
      prompt: state.prompt,
      blueprint: state.validatedBlueprint,
      version: state.blueprintVersion,
      isRevision: Boolean(state.existingBlueprint),
    }),
    maxRetries: 2,
    abortSignal: AbortSignal.timeout(45_000),
  });

  for await (const chunk of streamResult.textStream) {
    if (chunk.length > 0) {
      fullReply += chunk;
      await appendAndEmitRunEvent(state.runId, "token", {
        token: chunk,
        messageId,
      });
    }
  }

  try {
    const responseMeta = await streamResult.response;
    if (responseMeta.modelId) {
      modelUsed = responseMeta.modelId;
    }
  } catch {
    // Ignore optional metadata lookup errors after text stream completes.
  }

  const trimmedReply = fullReply.trim();
  let finalContent: string;

  if (trimmedReply.length === 0) {
    // Templated fallback when the model returned no text
    finalContent = state.autoBuild
      ? `Planned ${state.validatedBlueprint.appName}. Building the live site now. It will appear in the Preview tab.`
      : `Created blueprint v${state.blueprintVersion} for ${state.validatedBlueprint.appName}.`;
    await appendAndEmitRunEvent(state.runId, "token", {
      token: finalContent,
      messageId,
    });
  } else if (state.autoBuild) {
    // Fixed sentence after the model reply, streamed as one more token
    const buildSentence = "\n\nBuilding the live site now. It will appear in the Preview tab.";
    finalContent = `${trimmedReply}${buildSentence}`;
    await appendAndEmitRunEvent(state.runId, "token", {
      token: buildSentence,
      messageId,
    });
  } else {
    finalContent = trimmedReply;
  }

  await chatRepository.createMessage({
    id: messageId,
    threadId: state.threadId,
    role: "assistant",
    content: finalContent,
    runId: state.runId,
  });

  await emitStep(state.runId, "reply", "completed", "Reply complete");

  return {
    replyMessageId: messageId,
    replyText: finalContent,
    modelUsed,
  };
}

const compiledAgentGraph = new StateGraph(AgentGraphState)
  .addNode("understand_request", understandRequestNode)
  .addNode("retrieve_examples", retrieveExamplesNode)
  .addNode("generate_blueprint", generateBlueprintNode)
  .addNode("validate", validateBlueprintNode)
  .addNode("persist_blueprint", persistBlueprintNode)
  .addNode("reply", replyNode)
  .addEdge(START, "understand_request")
  .addEdge("understand_request", "retrieve_examples")
  .addEdge("retrieve_examples", "generate_blueprint")
  .addEdge("generate_blueprint", "validate")
  .addEdge("validate", "persist_blueprint")
  .addEdge("persist_blueprint", "reply")
  .addEdge("reply", END)
  .compile();

export type AgentGraphInput = {
  runId: string;
  projectId: string;
  threadId: string;
  workspaceId: string;
  userId: string;
  prompt: string;
  fileContext?: string;
  autoBuild?: boolean;
};

export type AgentGraphResult = {
  blueprintId: string | null;
  blueprintVersion: number;
  replyMessageId: string | null;
  replyText: string;
  modelUsed: string | null;
};

export async function runAgentGraph(input: AgentGraphInput): Promise<AgentGraphResult> {
  const finalState = await compiledAgentGraph.invoke(input);
  return {
    blueprintId: finalState.blueprintId,
    blueprintVersion: finalState.blueprintVersion,
    replyMessageId: finalState.replyMessageId,
    replyText: finalState.replyText,
    modelUsed: finalState.modelUsed,
  };
}
