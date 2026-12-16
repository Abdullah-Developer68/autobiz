// SSE subscription helper with Last-Event-ID resume and Zod event validation.
import { AgentRunEventSchema } from "@autobiz/schemas";
import type {
  AgentRunEvent,
  BlueprintEventPayload,
  CodeEventPayload,
  DoneEventPayload,
  ErrorEventPayload,
  SiteEventPayload,
  StepEventPayload,
  TokenEventPayload,
} from "@autobiz/types";
import { getApiBaseUrl } from "./client";

export type RunEventHandlers = {
  onEvent?: (event: AgentRunEvent) => void;
  onStep?: (payload: StepEventPayload, eventId?: string) => void;
  onToken?: (payload: TokenEventPayload, eventId?: string) => void;
  onBlueprint?: (payload: BlueprintEventPayload, eventId?: string) => void;
  onCode?: (payload: CodeEventPayload, eventId?: string) => void;
  onSite?: (payload: SiteEventPayload, eventId?: string) => void;
  onError?: (payload: ErrorEventPayload, eventId?: string) => void;
  onDone?: (payload: DoneEventPayload, eventId?: string) => void;
  onConnectionError?: (event: Event) => void;
};

export type SubscribeToRunOptions = {
  baseUrl?: string;
  lastEventId?: string | number;
  maxReconnects?: number;
  reconnectDelayMs?: number;
  eventSourceImpl?: typeof EventSource;
};

export type RunSubscription = {
  close: () => void;
  getLastEventId: () => string | null;
};

const SSE_EVENT_TYPES = ["step", "token", "blueprint", "code", "site", "error", "done"] as const;

export function subscribeToRun(
  runId: string,
  handlers: RunEventHandlers,
  options: SubscribeToRunOptions = {},
): RunSubscription {
  const EventSourceCtor = options.eventSourceImpl ?? EventSource;
  const baseUrl = (options.baseUrl ?? getApiBaseUrl()).replace(/\/+$/, "");
  const maxReconnects = options.maxReconnects ?? 5;
  const reconnectDelayMs = options.reconnectDelayMs ?? 1500;

  let closed = false;
  let lastEventId: string | null =
    options.lastEventId !== undefined ? String(options.lastEventId) : null;
  let reconnectAttempts = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let source: EventSource | null = null;

  const close = () => {
    closed = true;
    if (reconnectTimer !== null) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (source) {
      source.close();
      source = null;
    }
  };

  const handleRawEvent = (fallbackType: string | null, rawEvent: MessageEvent) => {
    if (rawEvent.lastEventId) {
      lastEventId = rawEvent.lastEventId;
    }

    let rawData: unknown;
    try {
      rawData = JSON.parse(String(rawEvent.data));
    } catch {
      return;
    }

    // Support both full event envelopes and named SSE events carrying just payload.
    const candidate =
      typeof rawData === "object" && rawData !== null && "type" in rawData
        ? rawData
        : fallbackType
          ? { id: rawEvent.lastEventId || undefined, type: fallbackType, payload: rawData }
          : rawData;

    const parsed = AgentRunEventSchema.safeParse(candidate);
    if (!parsed.success) {
      return;
    }

    const event = parsed.data;
    if (event.id !== undefined) {
      lastEventId = String(event.id);
    }

    handlers.onEvent?.(event);
    const id = lastEventId ?? undefined;

    switch (event.type) {
      case "step":
        handlers.onStep?.(event.payload, id);
        break;
      case "token":
        handlers.onToken?.(event.payload, id);
        break;
      case "blueprint":
        handlers.onBlueprint?.(event.payload, id);
        break;
      case "code":
        handlers.onCode?.(event.payload, id);
        break;
      case "site":
        handlers.onSite?.(event.payload, id);
        break;
      case "error":
        handlers.onError?.(event.payload, id);
        close();
        break;
      case "done":
        handlers.onDone?.(event.payload, id);
        close();
        break;
    }
  };

  const connect = () => {
    if (closed) return;

    // Pass lastEventId as query param as well so manual reconnects resume cleanly
    // across environments where browsers cannot set custom EventSource headers.
    const params = new URLSearchParams();
    if (lastEventId !== null) {
      params.set("lastEventId", lastEventId);
    }
    const qs = params.toString();
    const url = `${baseUrl}/api/runs/${encodeURIComponent(runId)}/events${qs ? `?${qs}` : ""}`;

    source = new EventSourceCtor(url, { withCredentials: true });

    source.onopen = () => {
      reconnectAttempts = 0;
    };

    source.onmessage = (event) => handleRawEvent(null, event);

    for (const eventType of SSE_EVENT_TYPES) {
      source.addEventListener(eventType, (event) => {
        handleRawEvent(eventType, event as MessageEvent);
      });
    }

    source.onerror = (event) => {
      handlers.onConnectionError?.(event);
      if (closed) return;

      // Close and reconnect manually with lastEventId query param so resume works reliably.
      if (source) {
        source.close();
        source = null;
      }

      if (reconnectAttempts >= maxReconnects) {
        close();
        return;
      }

      reconnectAttempts += 1;
      reconnectTimer = setTimeout(connect, reconnectDelayMs * reconnectAttempts);
    };
  };

  connect();

  return {
    close,
    getLastEventId: () => lastEventId,
  };
}
