// Funnel conversion maths (FR13.2, ATC-08). Pure: no PostHog or database access.
import type { TelemetryEvent } from "./service";

export type FunnelEvent = {
  distinctId: string;
  event: string;
  timestamp: Date | string | number;
};

export type FunnelStepResult = {
  step: string;
  count: number;
  // Share of users from the previous step who reached this step (1 for the first step).
  conversionFromPrevious: number;
  // Share of users from the first step who reached this step.
  conversionOverall: number;
};

// The platform's activation funnel, from sign-up to an approved blueprint.
export const PLATFORM_FUNNEL_STEPS = [
  "user_signed_up",
  "prompt_submitted",
  "blueprint_generated",
  "blueprint_approved",
] as const satisfies readonly TelemetryEvent[];

function toTime(value: FunnelEvent["timestamp"]): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}

// For each user, sorts their events by time and walks the steps in order.
// A step only counts when it happens at or after the previous step for that user.
// Repeated events count once per user. Events outside the funnel are ignored.
export function calculateFunnel(
  steps: readonly string[],
  events: readonly FunnelEvent[],
): FunnelStepResult[] {
  const stepSet = new Set(steps);
  const eventsByUser = new Map<string, { event: string; time: number }[]>();

  for (const item of events) {
    const time = toTime(item.timestamp);
    if (!stepSet.has(item.event) || Number.isNaN(time)) continue;
    const list = eventsByUser.get(item.distinctId) ?? [];
    list.push({ event: item.event, time });
    eventsByUser.set(item.distinctId, list);
  }

  const counts = steps.map(() => 0);

  for (const userEvents of eventsByUser.values()) {
    userEvents.sort((a, b) => a.time - b.time);
    let reached = 0;
    for (const { event } of userEvents) {
      if (reached < steps.length && event === steps[reached]) reached += 1;
    }
    for (let i = 0; i < reached; i += 1) counts[i] = (counts[i] ?? 0) + 1;
  }

  const first = counts[0] ?? 0;
  return steps.map((step, i) => {
    const count = counts[i] ?? 0;
    const previous = i === 0 ? count : (counts[i - 1] ?? 0);
    return {
      step,
      count,
      conversionFromPrevious: i === 0 ? (count > 0 ? 1 : 0) : ratio(count, previous),
      conversionOverall: ratio(count, first),
    };
  });
}
