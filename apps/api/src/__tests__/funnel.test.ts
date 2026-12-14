// ATC-08: funnel conversion calculation for the platform activation funnel.
import { describe, expect, it } from "vitest";
import { calculateFunnel, PLATFORM_FUNNEL_STEPS } from "../modules/telemetry/funnel";

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 0, minute));

describe("calculateFunnel (ATC-08)", () => {
  it("returns zero counts and zero conversion for empty data", () => {
    const result = calculateFunnel(PLATFORM_FUNNEL_STEPS, []);

    expect(result.map((r) => r.step)).toEqual([...PLATFORM_FUNNEL_STEPS]);
    for (const step of result) {
      expect(step.count).toBe(0);
      expect(step.conversionFromPrevious).toBe(0);
      expect(step.conversionOverall).toBe(0);
    }
  });

  it("counts drop-offs between steps", () => {
    const events = [
      // u1 completes the whole funnel
      { distinctId: "u1", event: "user_signed_up", timestamp: at(0) },
      { distinctId: "u1", event: "prompt_submitted", timestamp: at(1) },
      { distinctId: "u1", event: "blueprint_generated", timestamp: at(2) },
      { distinctId: "u1", event: "blueprint_approved", timestamp: at(3) },
      // u2 stops after generation
      { distinctId: "u2", event: "user_signed_up", timestamp: at(0) },
      { distinctId: "u2", event: "prompt_submitted", timestamp: at(1) },
      { distinctId: "u2", event: "blueprint_generated", timestamp: at(2) },
      // u3 and u4 only sign up
      { distinctId: "u3", event: "user_signed_up", timestamp: at(0) },
      { distinctId: "u4", event: "user_signed_up", timestamp: at(0) },
    ];

    const result = calculateFunnel(PLATFORM_FUNNEL_STEPS, events);

    expect(result.map((r) => r.count)).toEqual([4, 2, 2, 1]);
    expect(result.map((r) => r.conversionFromPrevious)).toEqual([1, 0.5, 1, 0.5]);
    expect(result.map((r) => r.conversionOverall)).toEqual([1, 0.5, 0.5, 0.25]);
  });

  it("orders events by time per user and ignores steps done out of order", () => {
    const events = [
      // u1 events arrive unsorted but happened in the right order
      { distinctId: "u1", event: "blueprint_generated", timestamp: at(5) },
      { distinctId: "u1", event: "user_signed_up", timestamp: at(1) },
      { distinctId: "u1", event: "prompt_submitted", timestamp: at(3) },
      // u2 approved before signing up (impossible order) so only sign-up counts
      { distinctId: "u2", event: "blueprint_approved", timestamp: at(0) },
      { distinctId: "u2", event: "user_signed_up", timestamp: at(2).toISOString() },
    ];

    const result = calculateFunnel(PLATFORM_FUNNEL_STEPS, events);

    expect(result.map((r) => r.count)).toEqual([2, 1, 1, 0]);
  });

  it("counts repeated events once per user", () => {
    const events = [
      { distinctId: "u1", event: "user_signed_up", timestamp: at(0) },
      { distinctId: "u1", event: "prompt_submitted", timestamp: at(1) },
      { distinctId: "u1", event: "prompt_submitted", timestamp: at(2) },
      { distinctId: "u1", event: "prompt_submitted", timestamp: at(3) },
      { distinctId: "u1", event: "blueprint_generated", timestamp: at(4) },
      { distinctId: "u1", event: "blueprint_generated", timestamp: at(5) },
      { distinctId: "u1", event: "$pageview", timestamp: at(6) },
    ];

    const result = calculateFunnel(PLATFORM_FUNNEL_STEPS, events);

    expect(result.map((r) => r.count)).toEqual([1, 1, 1, 0]);
    expect(result[2]?.conversionOverall).toBe(1);
  });

  it("does not count later steps for users who never entered the funnel", () => {
    const events = [{ distinctId: "u9", event: "prompt_submitted", timestamp: at(0) }];

    const result = calculateFunnel(PLATFORM_FUNNEL_STEPS, events);

    expect(result.map((r) => r.count)).toEqual([0, 0, 0, 0]);
  });
});
