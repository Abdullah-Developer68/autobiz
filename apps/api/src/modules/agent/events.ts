// Persistent + in-process event bus and SSE frame formatting for agent runs.
import { EventEmitter } from "node:events";
import type { AgentRunEventType } from "@autobiz/types";
import type { PersistedRunEvent } from "../../types/agent";
import { agentRepository } from "./repository";

const agentEventBus = new EventEmitter();
agentEventBus.setMaxListeners(0);

function runChannel(runId: string): string {
  return `run:${runId}`;
}

export async function appendAndEmitRunEvent(
  runId: string,
  type: AgentRunEventType,
  payload: Record<string, unknown>,
): Promise<PersistedRunEvent> {
  const event = await agentRepository.appendRunEvent({ runId, type, payload });
  agentEventBus.emit(runChannel(runId), event);
  return event;
}

export function subscribeToRunBus(
  runId: string,
  listener: (event: PersistedRunEvent) => void,
): () => void {
  const channel = runChannel(runId);
  agentEventBus.on(channel, listener);
  return () => {
    agentEventBus.off(channel, listener);
  };
}

export function isTerminalRunEvent(type: AgentRunEventType): boolean {
  return type === "done" || type === "error";
}

// Formats a persisted event as an SSE frame compatible with @autobiz/api-client's subscribeToRun.
export function formatSseFrame(event: PersistedRunEvent): string {
  const data = JSON.stringify({
    id: event.id,
    runId: event.runId,
    type: event.type,
    payload: event.payload,
    createdAt: event.createdAt,
  });

  return `id: ${event.id}\nevent: ${event.type}\ndata: ${data}\n\n`;
}
