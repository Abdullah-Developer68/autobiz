// Chat and live agent run domain store (thread selection, composer, SSE progress steps, tokens).
import type {
  AgentRunKind,
  MessageAttachment,
  PickedElement,
  ProjectFile,
  StepEventPayload,
} from "@autobiz/types";
import { create } from "zustand";
import { stepOrderFor, type ComposerAttachment, type RunStepProgress } from "@/types/chat";

type OptimisticMessage = {
  id: string;
  content: string;
  attachments: MessageAttachment[];
  element: PickedElement | null;
  createdAt: string;
};

const MAX_ATTACHMENTS = 5;

type RunErrorState = {
  code: string;
  message: string;
  prompt: string;
};

type PendingInitialPrompt = {
  projectId: string;
  prompt: string;
};

type ChatActions = {
  projectChatReset: () => void;
  threadSelected: (threadId: string | null) => void;
  newThreadStarted: () => void;
  composerInputChanged: (value: string) => void;
  promptSuggestionPicked: (prompt: string) => void;
  // Puts a saved draft back in an empty composer (sample thread draft in mock mode)
  draftRestored: (value: string) => void;
  initialPromptQueued: (projectId: string, prompt: string) => void;
  initialPromptConsumed: () => void;
  runStarted: (
    runId: string,
    threadId: string,
    prompt: string,
    kind: AgentRunKind,
    sent?: { attachments: MessageAttachment[]; element: PickedElement | null },
  ) => void;
  attachmentsUploadStarted: (
    items: ReadonlyArray<Omit<ComposerAttachment, "status" | "file">>,
  ) => void;
  attachmentUploaded: (localId: string, file: ProjectFile) => void;
  attachmentUploadFailed: (localId: string) => void;
  attachmentRemoved: (localId: string) => void;
  elementPicked: (element: PickedElement) => void;
  elementCleared: () => void;
  stepEventReceived: (payload: StepEventPayload) => void;
  tokenEventReceived: (token: string) => void;
  runSucceeded: () => void;
  runFailed: (code: string, message: string) => void;
  runErrorDismissed: () => void;
};

type ChatState = {
  activeThreadId: string | null;
  composerValue: string;
  pendingInitialPrompt: PendingInitialPrompt | null;
  activeRunId: string | null;
  runKind: AgentRunKind | null;
  composerAttachments: ComposerAttachment[];
  pickedElement: PickedElement | null;
  runStatus: "idle" | "running" | "succeeded" | "failed";
  steps: RunStepProgress[];
  streamingReply: string;
  optimisticUserMessage: OptimisticMessage | null;
  runError: RunErrorState | null;
  lastPrompt: string | null;
  // Last run of this thread: its progress card stays on the reply that carries its runId
  lastRunId: string | null;
  runStartedAt: number | null;
  runFinishedAt: number | null;
  actions: ChatActions;
};

function createInitialSteps(kind: AgentRunKind): RunStepProgress[] {
  return stepOrderFor(kind).map((item) => ({
    step: item.step,
    label: item.label,
    status: "pending",
  }));
}

const useChatStore = create<ChatState>((set) => ({
  activeThreadId: null,
  composerValue: "",
  pendingInitialPrompt: null,
  activeRunId: null,
  runKind: null,
  composerAttachments: [],
  pickedElement: null,
  runStatus: "idle",
  steps: [],
  streamingReply: "",
  optimisticUserMessage: null,
  runError: null,
  lastPrompt: null,
  lastRunId: null,
  runStartedAt: null,
  runFinishedAt: null,
  actions: {
    projectChatReset: () =>
      set({
        activeThreadId: null,
        composerValue: "",
        composerAttachments: [],
        pickedElement: null,
        activeRunId: null,
        runKind: null,
        runStatus: "idle",
        steps: [],
        streamingReply: "",
        optimisticUserMessage: null,
        runError: null,
        lastPrompt: null,
        lastRunId: null,
        runStartedAt: null,
        runFinishedAt: null,
      }),
    threadSelected: (threadId) =>
      set((state) =>
        state.activeThreadId === threadId
          ? state
          : {
              activeThreadId: threadId,
              activeRunId: null,
              runKind: null,
              runStatus: "idle",
              steps: [],
              streamingReply: "",
              optimisticUserMessage: null,
              runError: null,
              lastRunId: null,
              runStartedAt: null,
              runFinishedAt: null,
            },
      ),
    newThreadStarted: () =>
      set({
        activeThreadId: null,
        composerValue: "",
        activeRunId: null,
        runKind: null,
        runStatus: "idle",
        steps: [],
        streamingReply: "",
        optimisticUserMessage: null,
        runError: null,
        lastRunId: null,
        runStartedAt: null,
        runFinishedAt: null,
      }),
    composerInputChanged: (value) => set({ composerValue: value }),
    attachmentsUploadStarted: (items) =>
      set((state) => ({
        composerAttachments: [
          ...state.composerAttachments,
          ...items.map((item) => ({ ...item, status: "uploading" as const, file: null })),
        ].slice(0, MAX_ATTACHMENTS),
      })),
    attachmentUploaded: (localId, file) =>
      set((state) => ({
        composerAttachments: state.composerAttachments.map((item) =>
          item.localId === localId ? { ...item, status: "ready", file, name: file.name } : item,
        ),
      })),
    attachmentUploadFailed: (localId) =>
      set((state) => ({
        composerAttachments: state.composerAttachments.filter((item) => item.localId !== localId),
      })),
    attachmentRemoved: (localId) =>
      set((state) => ({
        composerAttachments: state.composerAttachments.filter((item) => item.localId !== localId),
      })),
    elementPicked: (element) => set({ pickedElement: element }),
    elementCleared: () => set({ pickedElement: null }),
    promptSuggestionPicked: (prompt) => set({ composerValue: prompt }),
    draftRestored: (value) =>
      set((state) => (state.composerValue ? state : { composerValue: value })),
    initialPromptQueued: (projectId, prompt) =>
      set({ pendingInitialPrompt: { projectId, prompt } }),
    initialPromptConsumed: () => set({ pendingInitialPrompt: null }),
    // An empty prompt (server-started build) adds no user bubble and keeps the last prompt
    runStarted: (runId, threadId, prompt, kind, sent) =>
      set((state) => ({
        activeRunId: runId,
        activeThreadId: threadId,
        runKind: kind,
        runStatus: "running",
        composerValue: "",
        composerAttachments: [],
        pickedElement: null,
        steps: createInitialSteps(kind),
        streamingReply: "",
        optimisticUserMessage: prompt
          ? {
              id: `optimistic-${Date.now()}`,
              content: prompt,
              attachments: sent?.attachments ?? [],
              element: sent?.element ?? null,
              createdAt: new Date().toISOString(),
            }
          : null,
        runError: null,
        lastPrompt: prompt || state.lastPrompt,
        lastRunId: runId,
        runStartedAt: Date.now(),
        runFinishedAt: null,
      })),
    stepEventReceived: (payload) =>
      set((state) => {
        const now = Date.now();
        const existingIndex = state.steps.findIndex((item) => item.step === payload.step);
        if (existingIndex === -1) {
          return state;
        }
        // Site runs prepare the sandbox while code is written, so steps overlap
        const sequential = state.runKind === "blueprint";
        const nextSteps = state.steps.map((item, idx) => {
          if (idx !== existingIndex) {
            // Mark prior steps completed if the server skipped an explicit completion event.
            if (sequential && idx < existingIndex && item.status !== "completed") {
              return { ...item, status: "completed" as const };
            }
            return item;
          }
          const startedAt = item.startedAt ?? now;
          const durationMs =
            payload.status === "completed" ? Math.max(200, now - startedAt) : item.durationMs;
          return {
            ...item,
            status: payload.status,
            message: payload.message ?? item.message,
            startedAt,
            durationMs,
          };
        });
        return { steps: nextSteps };
      }),
    tokenEventReceived: (token) =>
      set((state) => ({
        streamingReply: `${state.streamingReply}${token}`,
      })),
    runSucceeded: () =>
      set((state) => ({
        runStatus: "succeeded",
        activeRunId: null,
        optimisticUserMessage: null,
        runFinishedAt: Date.now(),
        steps: state.steps.map((item) =>
          item.status === "completed" ? item : { ...item, status: "completed" },
        ),
      })),
    runFailed: (code, message) =>
      set((state) => ({
        runStatus: "failed",
        activeRunId: null,
        runFinishedAt: Date.now(),
        runError: {
          code,
          message,
          prompt: state.lastPrompt ?? "",
        },
      })),
    runErrorDismissed: () => set({ runError: null }),
  },
}));

export const useActiveThreadId = () => useChatStore((s) => s.activeThreadId);
export const useComposerValue = () => useChatStore((s) => s.composerValue);
export const usePendingInitialPrompt = () => useChatStore((s) => s.pendingInitialPrompt);
export const useActiveRunId = () => useChatStore((s) => s.activeRunId);
export const useRunStatus = () => useChatStore((s) => s.runStatus);
export const useRunKind = () => useChatStore((s) => s.runKind);
export const useComposerAttachments = () => useChatStore((s) => s.composerAttachments);
export const usePickedElement = () => useChatStore((s) => s.pickedElement);
export const useRunSteps = () => useChatStore((s) => s.steps);
export const useStreamingReply = () => useChatStore((s) => s.streamingReply);
export const useOptimisticUserMessage = () => useChatStore((s) => s.optimisticUserMessage);
export const useRunError = () => useChatStore((s) => s.runError);
export const useLastPrompt = () => useChatStore((s) => s.lastPrompt);
export const useLastRunId = () => useChatStore((s) => s.lastRunId);
export const useRunStartedAt = () => useChatStore((s) => s.runStartedAt);
export const useRunFinishedAt = () => useChatStore((s) => s.runFinishedAt);
export const useChatActions = () => useChatStore((s) => s.actions);
