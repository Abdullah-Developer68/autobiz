// Chat and live agent run domain store (thread selection, composer, SSE progress steps, tokens).
import type { StepEventPayload } from "@autobiz/types";
import { create } from "zustand";
import { AGENT_STEP_ORDER, type RunStepProgress } from "@/types/chat";

type OptimisticMessage = {
  id: string;
  content: string;
  createdAt: string;
};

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
  runStarted: (runId: string, threadId: string, prompt: string) => void;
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

function createInitialSteps(): RunStepProgress[] {
  return AGENT_STEP_ORDER.map((item) => ({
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
        activeRunId: null,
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
    promptSuggestionPicked: (prompt) => set({ composerValue: prompt }),
    draftRestored: (value) =>
      set((state) => (state.composerValue ? state : { composerValue: value })),
    initialPromptQueued: (projectId, prompt) =>
      set({ pendingInitialPrompt: { projectId, prompt } }),
    initialPromptConsumed: () => set({ pendingInitialPrompt: null }),
    runStarted: (runId, threadId, prompt) =>
      set({
        activeRunId: runId,
        activeThreadId: threadId,
        runStatus: "running",
        composerValue: "",
        steps: createInitialSteps(),
        streamingReply: "",
        optimisticUserMessage: {
          id: `optimistic-${Date.now()}`,
          content: prompt,
          createdAt: new Date().toISOString(),
        },
        runError: null,
        lastPrompt: prompt,
        lastRunId: runId,
        runStartedAt: Date.now(),
        runFinishedAt: null,
      }),
    stepEventReceived: (payload) =>
      set((state) => {
        const now = Date.now();
        const existingIndex = state.steps.findIndex((item) => item.step === payload.step);
        if (existingIndex === -1) {
          return state;
        }
        const nextSteps = state.steps.map((item, idx) => {
          if (idx !== existingIndex) {
            // Mark prior steps completed if the server skipped an explicit completion event.
            if (idx < existingIndex && item.status !== "completed") {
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
export const useRunSteps = () => useChatStore((s) => s.steps);
export const useStreamingReply = () => useChatStore((s) => s.streamingReply);
export const useOptimisticUserMessage = () => useChatStore((s) => s.optimisticUserMessage);
export const useRunError = () => useChatStore((s) => s.runError);
export const useLastPrompt = () => useChatStore((s) => s.lastPrompt);
export const useLastRunId = () => useChatStore((s) => s.lastRunId);
export const useRunStartedAt = () => useChatStore((s) => s.runStartedAt);
export const useRunFinishedAt = () => useChatStore((s) => s.runFinishedAt);
export const useChatActions = () => useChatStore((s) => s.actions);
