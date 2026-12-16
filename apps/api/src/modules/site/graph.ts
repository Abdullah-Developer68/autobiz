// LangGraph workflow for website build and edit runs (SPEC 13). Sandbox preparation and code
// generation run in parallel, then the page is written, loaded and repaired once if it fails.
import { randomUUID } from "node:crypto";
import type { AgentRunKind, Blueprint, PickedElement } from "@autobiz/types";
import type { Sandbox } from "@daytonaio/sdk";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { streamText } from "ai";
import { createSiteCodeModel } from "../../ai/index";
import { env } from "../../config/env";
import { logger } from "../../lib/logger";
import { AppError } from "../../middleware/errors";
import { appendAndEmitRunEvent } from "../agent/events";
import { agentRepository } from "../agent/repository";
import { blueprintRepository } from "../blueprint/repository";
import { chatRepository } from "../chat/repository";
import { filesRepository, type StoredProjectFile } from "../files/repository";
import { telemetryService, type LlmTraceContext } from "../telemetry/service";
import { cleanPage } from "./guards";
import {
  buildEditPrompt,
  buildRepairPrompt,
  buildSitePrompt,
  siteSystemPrompt,
  type PromptFile,
} from "./prompts";
import { siteRepository } from "./repository";
import { sandboxClient } from "./sandbox";
import { siteCache } from "./cache";
import { PAGE_PATH, sitePreviewPath, templateFiles } from "./template";

const MAX_REPAIRS = 1;
const CODE_MAX_TOKENS = 10_000;
const CODE_TIMEOUT_MS = 240_000;
// Streamed code is sent in small batches so the Code tab fills in live without a DB row per token
const CODE_FLUSH_CHARS = 400;
const CODE_FLUSH_MS = 600;
const MAX_IMAGES_IN_SANDBOX = 20;

const last = <T>(fallback: () => T) => ({
  reducer: (_prev: T, next: T) => next,
  default: fallback,
});

const SiteGraphState = Annotation.Root({
  runId: Annotation<string>(),
  projectId: Annotation<string>(),
  threadId: Annotation<string>(),
  workspaceId: Annotation<string>(),
  userId: Annotation<string>(),
  prompt: Annotation<string>(),
  kind: Annotation<Exclude<AgentRunKind, "blueprint">>(),
  attachmentIds: Annotation<string[]>(),
  element: Annotation<PickedElement | null>(),

  projectName: Annotation<string>(last(() => "")),
  blueprint: Annotation<Blueprint | null>(last<Blueprint | null>(() => null)),
  promptFiles: Annotation<PromptFile[]>(last<PromptFile[]>(() => [])),
  images: Annotation<StoredProjectFile[]>(last<StoredProjectFile[]>(() => [])),
  currentCode: Annotation<string | null>(last<string | null>(() => null)),
  sandbox: Annotation<Sandbox | null>(last<Sandbox | null>(() => null)),
  iconNames: Annotation<Set<string> | null>(last<Set<string> | null>(() => null)),
  rawCode: Annotation<string>(last(() => "")),
  pageCode: Annotation<string>(last(() => "")),
  summary: Annotation<string | null>(last<string | null>(() => null)),
  compileError: Annotation<string | null>(last<string | null>(() => null)),
  repairs: Annotation<number>(last(() => 0)),
  replyMessageId: Annotation<string | null>(last<string | null>(() => null)),
});

type SiteState = typeof SiteGraphState.State;

async function emitStep(
  runId: string,
  step: string,
  status: "started" | "completed" | "retrying",
  message?: string,
): Promise<void> {
  if (status === "started") await agentRepository.updateCurrentStep(runId, step);
  await appendAndEmitRunEvent(runId, "step", { step, status, ...(message ? { message } : {}) });
}

function imagePaths(state: SiteState): string[] {
  return state.images.map((file) => `${sitePreviewPath(state.projectId)}/uploads/${file.name}`);
}

function traceContext(state: SiteState): LlmTraceContext {
  return {
    distinctId: state.userId,
    workspaceId: state.workspaceId,
    traceId: state.runId,
    properties: { projectId: state.projectId, runId: state.runId, runKind: state.kind },
  };
}

// Streams one code generation call, forwarding batches to the Code tab as `code` events
async function streamCode(state: SiteState, prompt: string): Promise<string> {
  let full = "";
  let pending = "";
  let lastFlush = Date.now();
  let first = true;

  const flush = async () => {
    if (!pending && !first) return;
    await appendAndEmitRunEvent(state.runId, "code", {
      path: PAGE_PATH,
      delta: pending,
      ...(first ? { reset: true } : {}),
    });
    first = false;
    pending = "";
    lastFlush = Date.now();
  };

  const result = streamText({
    model: createSiteCodeModel(traceContext(state)),
    system: siteSystemPrompt(),
    prompt,
    maxOutputTokens: CODE_MAX_TOKENS,
    temperature: 0.3,
    maxRetries: 1,
    abortSignal: AbortSignal.timeout(CODE_TIMEOUT_MS),
  });

  for await (const chunk of result.textStream) {
    full += chunk;
    pending += chunk;
    if (pending.length >= CODE_FLUSH_CHARS || Date.now() - lastFlush >= CODE_FLUSH_MS) {
      await flush();
    }
  }
  await flush();

  if (!full.trim()) {
    throw new AppError(502, "AI_EMPTY_RESPONSE", "The AI returned no code; please try again");
  }
  return full;
}

async function readContextNode(state: SiteState): Promise<Partial<SiteState>> {
  await emitStep(state.runId, "read_context", "started", "Reading the blueprint and your files");

  const blueprintRecord = await blueprintRepository.findLatestApprovedByProject(state.projectId);
  if (!blueprintRecord) {
    throw new AppError(409, "BLUEPRINT_NOT_APPROVED", "Approve a blueprint before building the site");
  }

  // Builds read every project document; edits only the files sent with this message
  const projectFiles = await filesRepository.listByProject(state.projectId);
  const documentIds =
    state.kind === "build"
      ? projectFiles.filter((f) => f.kind === "document").map((f) => f.id)
      : state.attachmentIds;
  const documents = await filesRepository.findManyInProject(state.projectId, documentIds);
  const images = (await filesRepository.listImagesInProject(state.projectId)).slice(
    0,
    MAX_IMAGES_IN_SANDBOX,
  );

  const site = await siteRepository.findByProject(state.projectId);
  const currentCode = site?.files[PAGE_PATH] ?? null;

  await siteRepository.upsert(state.projectId, { status: "building", error: null });
  await appendAndEmitRunEvent(state.runId, "site", { status: "building" });

  const docCount = documents.filter((d) => d.kind === "document").length;
  await emitStep(
    state.runId,
    "read_context",
    "completed",
    `Blueprint v${blueprintRecord.version}${docCount ? `, ${docCount} file${docCount === 1 ? "" : "s"}` : ""}`,
  );

  return {
    blueprint: blueprintRecord.content,
    projectName: blueprintRecord.content.appName,
    promptFiles: documents
      .filter((d) => d.kind === "document")
      .map((d) => ({ name: d.name, kind: d.kind, text: d.text })),
    images,
    currentCode,
  };
}

async function generateCodeNode(state: SiteState): Promise<Partial<SiteState>> {
  const editing = state.kind === "edit" && Boolean(state.currentCode);
  await emitStep(
    state.runId,
    "generate_code",
    "started",
    editing ? "Updating app/page.tsx" : "Writing app/page.tsx",
  );

  const prompt = editing
    ? buildEditPrompt({
        request: state.prompt,
        element: state.element,
        currentCode: state.currentCode!,
        files: state.promptFiles,
        imagePaths: imagePaths(state),
      })
    : buildSitePrompt({
        blueprint: state.blueprint!,
        request: state.kind === "build" ? null : state.prompt,
        files: state.promptFiles,
        imagePaths: imagePaths(state),
      });

  const rawCode = await streamCode(state, prompt);
  await emitStep(state.runId, "generate_code", "completed", `${rawCode.split("\n").length} lines`);
  return { rawCode };
}

async function prepareSandboxNode(state: SiteState): Promise<Partial<SiteState>> {
  await emitStep(state.runId, "prepare_sandbox", "started", "Connecting to the sandbox");

  const site = await siteRepository.findByProject(state.projectId);
  let sandbox = site?.sandboxId ? await sandboxClient.get(site.sandboxId) : null;
  const fresh = !sandbox;

  if (!sandbox) {
    await emitStep(state.runId, "prepare_sandbox", "started", "Creating a Daytona sandbox");
    sandbox = await sandboxClient.create(state.projectId);
    await siteRepository.upsert(state.projectId, { sandboxId: sandbox.id });
  } else if (!sandboxClient.isRunning(sandbox)) {
    await emitStep(state.runId, "prepare_sandbox", "started", "Waking the sandbox");
    await sandboxClient.start(sandbox);
  }
  siteCache.forget(state.projectId);

  if (fresh) {
    const apiHost = new URL(env.PREVIEW_PUBLIC_URL).hostname;
    await sandboxClient.writeFiles(
      sandbox,
      templateFiles({
        projectId: state.projectId,
        siteName: state.projectName || "Preview",
        webOrigin: env.WEB_ORIGIN,
        apiHost,
      }),
    );
  }

  if (!(await sandboxClient.hasDependencies(sandbox))) {
    await emitStep(state.runId, "prepare_sandbox", "started", "Installing Next.js and React");
    await sandboxClient.install(sandbox);
  }

  if (state.images.length > 0) {
    await sandboxClient.writeFiles(
      sandbox,
      Object.fromEntries(state.images.map((img) => [`public/uploads/${img.name}`, img.data])),
    );
  }

  if (!(await sandboxClient.isServerUp(sandbox, state.projectId))) {
    await emitStep(state.runId, "prepare_sandbox", "started", "Starting the preview server");
    await sandboxClient.startServer(sandbox);
  }

  const iconNames = await sandboxClient.lucideIconNames(sandbox);
  await emitStep(state.runId, "prepare_sandbox", "completed", fresh ? "New sandbox ready" : "Sandbox ready");
  return { sandbox, iconNames };
}

async function writeFilesNode(state: SiteState): Promise<Partial<SiteState>> {
  await emitStep(state.runId, "write_files", "started", "Saving app/page.tsx");
  const { code, summary } = cleanPage(state.rawCode, state.iconNames, imagePaths(state));

  await sandboxClient.writeFiles(state.sandbox!, { [PAGE_PATH]: code });
  await siteRepository.upsert(state.projectId, { files: { [PAGE_PATH]: code } });
  // Final cleaned file replaces the streamed draft in the Code tab
  await appendAndEmitRunEvent(state.runId, "code", { path: PAGE_PATH, delta: code, reset: true });

  await emitStep(state.runId, "write_files", "completed", "app/page.tsx saved");
  return { pageCode: code, summary: summary ?? state.summary };
}

async function startPreviewNode(state: SiteState): Promise<Partial<SiteState>> {
  await emitStep(state.runId, "start_preview", "started", "Loading the page");
  const sandbox = state.sandbox!;
  if (!(await sandboxClient.isServerUp(sandbox, state.projectId))) {
    await sandboxClient.startServer(sandbox);
  }

  const check = await sandboxClient.checkPage(sandbox, state.projectId);
  if (!check.ok) {
    logger.warn({ runId: state.runId, error: check.error }, "Generated page failed to load");
    return { compileError: check.error };
  }

  await emitStep(state.runId, "start_preview", "completed", "Preview is live");
  return { compileError: null };
}

async function repairCodeNode(state: SiteState): Promise<Partial<SiteState>> {
  await emitStep(state.runId, "generate_code", "retrying", "Fixing a compile error");
  const rawCode = await streamCode(state, buildRepairPrompt(state.pageCode, state.compileError ?? ""));
  await emitStep(state.runId, "generate_code", "completed", "Fix written");
  return { rawCode, repairs: state.repairs + 1, compileError: null };
}

async function replyNode(state: SiteState): Promise<Partial<SiteState>> {
  await emitStep(state.runId, "reply", "started", "Writing a summary");

  await siteRepository.upsert(state.projectId, {
    status: "ready",
    error: null,
    builtAt: new Date(),
  });
  await appendAndEmitRunEvent(state.runId, "site", { status: "ready" });

  // Templated reply: no extra model call (cost rule)
  const what = state.summary ? `${state.summary.replace(/\.$/, "")}.` : null;
  const content =
    state.kind === "build"
      ? `${what ?? `Built the first version of ${state.projectName}.`} It is running live in the Preview tab. Pick an element with the select tool or just tell me what to change.`
      : `${what ?? "Updated the page."} The preview has reloaded with the change.`;

  const messageId = randomUUID();
  await appendAndEmitRunEvent(state.runId, "token", { token: content, messageId });
  await chatRepository.createMessage({
    id: messageId,
    threadId: state.threadId,
    role: "assistant",
    content,
    runId: state.runId,
  });

  telemetryService.track(state.kind === "build" ? "site_built" : "site_edited", {
    distinctId: state.userId,
    workspaceId: state.workspaceId,
    properties: { projectId: state.projectId, runId: state.runId, repairs: state.repairs },
  });

  await emitStep(state.runId, "reply", "completed", "Reply complete");
  return { replyMessageId: messageId };
}

function afterPreview(state: SiteState): "repair_code" | "reply" {
  if (!state.compileError) return "reply";
  if (state.repairs < MAX_REPAIRS) return "repair_code";
  throw new AppError(
    422,
    "SITE_COMPILE_FAILED",
    `The generated page still fails after a fix: ${state.compileError.slice(0, 300)}`,
  );
}

const compiledSiteGraph = new StateGraph(SiteGraphState)
  .addNode("read_context", readContextNode)
  .addNode("generate_code", generateCodeNode)
  .addNode("prepare_sandbox", prepareSandboxNode)
  .addNode("write_files", writeFilesNode)
  .addNode("start_preview", startPreviewNode)
  .addNode("repair_code", repairCodeNode)
  .addNode("reply", replyNode)
  .addEdge(START, "read_context")
  .addEdge("read_context", "generate_code")
  .addEdge("read_context", "prepare_sandbox")
  .addEdge(["generate_code", "prepare_sandbox"], "write_files")
  .addEdge("write_files", "start_preview")
  .addConditionalEdges("start_preview", afterPreview, ["repair_code", "reply"])
  .addEdge("repair_code", "write_files")
  .addEdge("reply", END)
  .compile();

export type SiteGraphInput = {
  runId: string;
  projectId: string;
  threadId: string;
  workspaceId: string;
  userId: string;
  prompt: string;
  kind: "build" | "edit";
  attachmentIds: string[];
  element: PickedElement | null;
};

// A failed edit puts the last working page back so the preview keeps running
async function restorePage(projectId: string, sandboxId: string | null, code: string): Promise<boolean> {
  try {
    const sandbox = sandboxId ? await sandboxClient.get(sandboxId) : null;
    if (sandbox && sandboxClient.isRunning(sandbox)) {
      await sandboxClient.writeFiles(sandbox, { [PAGE_PATH]: code });
    }
    await siteRepository.upsert(projectId, { files: { [PAGE_PATH]: code }, status: "ready", error: null });
    return true;
  } catch (err) {
    logger.warn({ err, projectId }, "Could not restore the previous page");
    return false;
  }
}

export async function runSiteGraph(input: SiteGraphInput): Promise<{ replyMessageId: string | null }> {
  const before = await siteRepository.findByProject(input.projectId);
  const previousCode = before?.status === "ready" ? (before.files[PAGE_PATH] ?? null) : null;

  try {
    const finalState = await compiledSiteGraph.invoke(input);
    return { replyMessageId: finalState.replyMessageId };
  } catch (err) {
    const message = (err instanceof Error ? err.message : "Website build failed").slice(0, 300);
    const after = await siteRepository.findByProject(input.projectId);
    if (input.kind === "edit" && previousCode && (await restorePage(input.projectId, after?.sandboxId ?? null, previousCode))) {
      await appendAndEmitRunEvent(input.runId, "code", { path: PAGE_PATH, delta: previousCode, reset: true });
      await appendAndEmitRunEvent(input.runId, "site", { status: "ready", message: "Kept the previous version" });
    } else {
      await siteRepository.upsert(input.projectId, { status: "error", error: message });
      await appendAndEmitRunEvent(input.runId, "site", { status: "error", message });
    }
    throw err;
  }
}
