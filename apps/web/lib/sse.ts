// Web SSE helper bound to NEXT_PUBLIC_API_URL.
import {
  subscribeToRun as baseSubscribeToRun,
  type RunEventHandlers,
  type RunSubscription,
  type SubscribeToRunOptions,
} from "@autobiz/api-client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function subscribeToRun(
  runId: string,
  handlers: RunEventHandlers,
  options?: SubscribeToRunOptions,
): RunSubscription {
  return baseSubscribeToRun(runId, handlers, {
    baseUrl: apiUrl,
    ...options,
  });
}
