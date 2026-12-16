// Telemetry facade tests: no-op when disabled, PII masking, and LLM callback wiring.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type MockClient = Record<
  "capture" | "captureException" | "groupIdentify" | "shutdown" | "on",
  ReturnType<typeof vi.fn>
>;

const posthogMock = vi.hoisted(() => ({
  instances: [] as MockClient[],
}));

vi.mock("posthog-node", () => ({
  PostHog: vi.fn().mockImplementation(function () {
    const instance: MockClient = {
      capture: vi.fn(),
      captureException: vi.fn(),
      groupIdentify: vi.fn(),
      shutdown: vi.fn().mockResolvedValue(undefined),
      on: vi.fn(),
    };
    posthogMock.instances.push(instance);
    return instance;
  }),
}));

// Mutable env so each test can switch telemetry on or off.
const envMock = vi.hoisted(() => ({
  NODE_ENV: "test" as string,
  POSTHOG_PROJECT_TOKEN: undefined as string | undefined,
  POSTHOG_HOST: "https://eu.i.posthog.com",
}));

vi.mock("../config/env", () => ({ env: envMock }));

const { telemetryService, ANONYMOUS_DISTINCT_ID } = await import("../modules/telemetry/service");

function enable() {
  envMock.NODE_ENV = "development";
  envMock.POSTHOG_PROJECT_TOKEN = "phc_test";
}

function lastClient() {
  const client = posthogMock.instances.at(-1);
  if (!client) throw new Error("PostHog client was not created");
  return client;
}

beforeEach(() => {
  envMock.NODE_ENV = "test";
  envMock.POSTHOG_PROJECT_TOKEN = undefined;
});

afterEach(async () => {
  await telemetryService.shutdown();
  posthogMock.instances.length = 0;
});

describe("telemetryService when disabled", () => {
  it("is a no-op in the test environment even with a token", () => {
    envMock.POSTHOG_PROJECT_TOKEN = "phc_test";

    expect(telemetryService.isEnabled()).toBe(false);
    telemetryService.track("user_signed_up", { distinctId: "u1" });
    telemetryService.captureException(new Error("boom"));
    expect(telemetryService.llmCallbacks({ distinctId: "u1", traceId: "t1" })).toEqual([]);

    const model = { doGenerate: vi.fn() };
    expect(telemetryService.wrapAiSdkModel(model, { distinctId: "u1", traceId: "t1" })).toBe(model);
    expect(posthogMock.instances).toHaveLength(0);
  });

  it("is a no-op without a project token", async () => {
    envMock.NODE_ENV = "development";

    expect(telemetryService.isEnabled()).toBe(false);
    telemetryService.track("project_created", { distinctId: "u1" });
    await expect(telemetryService.shutdown()).resolves.toBeUndefined();
    expect(posthogMock.instances).toHaveLength(0);
  });
});

describe("telemetryService when enabled", () => {
  it("captures business events grouped by workspace", () => {
    enable();

    telemetryService.track("blueprint_approved", {
      distinctId: "u1",
      workspaceId: "w1",
      properties: { projectId: "p1" },
    });

    expect(lastClient().capture).toHaveBeenCalledWith({
      distinctId: "u1",
      event: "blueprint_approved",
      properties: { projectId: "p1", source: "api" },
      groups: { workspace: "w1" },
    });
  });

  it("masks emails in exception messages and properties", () => {
    enable();

    telemetryService.captureException(new Error("Duplicate user jane.doe@example.com"), {
      distinctId: "u1",
      properties: { email: "jane.doe@example.com", nested: { note: "cc bob@test.io" } },
    });

    const [error, options] = lastClient().captureException.mock.calls[0] as [
      Error,
      { distinctId: string; properties: Record<string, unknown> },
    ];
    expect(error.message).toBe("Duplicate user j***@example.com");
    expect(error.stack ?? "").not.toContain("jane.doe@example.com");
    expect(options.distinctId).toBe("u1");
    expect(options.properties).toMatchObject({
      email: "j***@example.com",
      nested: { note: "cc b***@test.io" },
    });
    expect(JSON.stringify(options)).not.toContain("jane.doe@example.com");
  });

  it("returns a PostHog LangChain handler with trace, user and workspace", () => {
    enable();

    const handlers = telemetryService.llmCallbacks({
      distinctId: "u1",
      workspaceId: "w1",
      traceId: "run-1",
    });

    expect(handlers).toHaveLength(1);
    const handler = handlers[0] as Record<string, unknown>;
    expect(handler.distinctId).toBe("u1");
    expect(handler.traceId).toBe("run-1");
    expect(handler.groups).toEqual({ workspace: "w1" });
    expect(handler.privacyMode).toBe(false);
  });

  it("turns on privacy mode for anonymous LLM calls", () => {
    enable();

    const [handler] = telemetryService.llmCallbacks({
      distinctId: ANONYMOUS_DISTINCT_ID,
      traceId: "run-2",
    }) as Record<string, unknown>[];

    expect(handler?.privacyMode).toBe(true);
    expect(handler?.distinctId).toBeUndefined();
  });

  it("passes through AI SDK v7 models instead of failing in PostHog withTracing", () => {
    enable();
    const model = {
      specificationVersion: "v4",
      doGenerate: vi.fn(),
      doStream: vi.fn(),
    };

    expect(
      telemetryService.wrapAiSdkModel(model, { distinctId: "u1", traceId: "t-v7" }),
    ).toBe(model);
  });

  it("flushes the client on shutdown", async () => {
    enable();
    telemetryService.track("user_signed_up", { distinctId: "u1" });
    const client = lastClient();

    await telemetryService.shutdown();

    expect(client.shutdown).toHaveBeenCalledOnce();
  });
});
