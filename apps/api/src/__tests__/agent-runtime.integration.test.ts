// Integration tests for agent pipeline (MSW + inline), re-prompting, SSE replay, RBAC, and QStash signature.
import { createHash, createHmac, randomUUID } from "node:crypto";
import {
  ApproveBlueprintResponseSchema,
  ListBlueprintsResponseSchema,
  ListMessagesResponseSchema,
  ListThreadsResponseSchema,
  StartAgentRunResponseSchema,
} from "@autobiz/schemas";
import type { Blueprint } from "@autobiz/types";
import { and, eq, inArray } from "drizzle-orm";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { OPENROUTER_BASE_URL } from "../ai/index";
import { createApp } from "../app";
import { env } from "../config/env";
import { db, queryClient } from "../db/client";
import { auditLogs, projects, users, workspaceMembers, workspaces } from "../db/schema/index";
import { getAgentRunJobUrl, waitForInlineRun } from "../jobs/index";

// Approval queues a site build; keep Daytona out of this test
vi.mock("../modules/site/graph", () => ({
  runSiteGraph: vi.fn(async () => ({ replyMessageId: null })),
}));

const hasDatabase = Boolean(env.DATABASE_URL);
const describeWithDb = hasDatabase ? describe : describe.skip;

const BLUEPRINT_V1: Blueprint = {
  appName: "SweetRise Bakery",
  summary: "Online bakery storefront with daily pastry catalog and scheduled pickup slots.",
  targetUsers: ["Local pastry shoppers", "Bakery staff"],
  stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
  pages: [
    {
      name: "Storefront",
      route: "/",
      purpose: "Browse daily pastries and pickup availability",
      protected: false,
      components: ["PastryGrid", "PickupSlotBadge"],
    },
    {
      name: "Order Queue",
      route: "/admin/orders",
      purpose: "Manage incoming bakery orders",
      protected: true,
      components: ["OrderQueueTable"],
    },
  ],
  dataModel: [
    {
      table: "products",
      fields: [
        { name: "name", type: "string", required: true },
        { name: "priceCents", type: "number", required: true },
      ],
      relations: ["hasMany orders"],
    },
  ],
  roles: [
    { name: "customer", permissions: ["browse_catalog", "place_order"] },
    { name: "baker", permissions: ["manage_orders"] },
  ],
  features: [
    {
      name: "Scheduled Pickup Slots",
      description: "Capacity-limited pickup windows.",
      priority: "must",
    },
  ],
  integrations: ["Stripe Checkout"],
  acceptanceCriteria: ["Customers can order pastries for a chosen pickup slot."],
};

const BLUEPRINT_V2: Blueprint = {
  ...BLUEPRINT_V1,
  summary:
    "Online bakery storefront with daily pastry catalog, scheduled pickup slots, and a loyalty points program.",
  features: [
    ...BLUEPRINT_V1.features,
    {
      name: "Loyalty Points Program",
      description: "Customers earn points on each pickup order and redeem rewards.",
      priority: "must",
    },
  ],
  acceptanceCriteria: [
    ...BLUEPRINT_V1.acceptanceCriteria,
    "Customers earn loyalty points after completing an order.",
  ],
};

function parseSseFrames(
  body: string,
): Array<{ id: number; event: string; data: Record<string, unknown> }> {
  const frames: Array<{ id: number; event: string; data: Record<string, unknown> }> = [];
  const blocks = body.split("\n\n").filter((block) => block.trim().length > 0);
  for (const block of blocks) {
    if (block.trim().startsWith(":")) {
      continue;
    }
    let id = 0;
    let event = "";
    let dataStr = "";
    for (const line of block.split("\n")) {
      if (line.startsWith("id:")) {
        id = Number.parseInt(line.slice(3).trim(), 10);
      } else if (line.startsWith("event:")) {
        event = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataStr += line.slice(5).trim();
      }
    }
    if (dataStr) {
      frames.push({
        id,
        event,
        data: JSON.parse(dataStr) as Record<string, unknown>,
      });
    }
  }
  return frames;
}

// Creates a valid Upstash QStash HS256 JWT signature for testing Receiver.verify.
function signQStashBody(rawBody: string, url: string, signingKey: string): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const bodyHash = createHash("sha256").update(rawBody).digest("base64url");
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: "Upstash",
      sub: url,
      exp: nowSec + 300,
      nbf: nowSec - 10,
      iat: nowSec,
      jti: `msg_${randomUUID()}`,
      body: bodyHash,
    }),
  ).toString("base64url");

  const signature = createHmac("sha256", signingKey)
    .update(`${header}.${payload}`)
    .digest("base64url");

  return `${header}.${payload}.${signature}`;
}

describeWithDb("Module 1 & 2 agent runtime, blueprint, chat, SSE, and RBAC integration", () => {
  const app = createApp();

  const previousJobDispatch = process.env.JOB_DISPATCH;
  const previousApiKey = process.env.OPENROUTER_API_KEY;
  const previousCurrentKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const previousNextKey = process.env.QSTASH_NEXT_SIGNING_KEY;

  const testSigningKey = "sig_test_current_key_1234567890";
  const testNextSigningKey = "sig_test_next_key_0987654321";

  let structuredCallCount = 0;
  const observedChatPayloads: Array<Record<string, unknown>> = [];

  const mswServer = setupServer(
    http.post(`${OPENROUTER_BASE_URL}/embeddings`, () => {
      const vector = Array.from({ length: env.EMBEDDING_DIMENSIONS }, (_, i) =>
        i === 0 ? 0.5 : 0.001,
      );
      return HttpResponse.json({
        object: "list",
        data: [{ object: "embedding", index: 0, embedding: vector }],
        model: env.OPENROUTER_EMBED_MODEL,
        usage: { prompt_tokens: 12, total_tokens: 12 },
      });
    }),
    http.post(`${OPENROUTER_BASE_URL}/chat/completions`, async ({ request: req }) => {
      const body = (await req.json()) as Record<string, unknown>;
      observedChatPayloads.push(body);

      // Streaming conversational reply from Vercel AI SDK.
      if (body.stream === true) {
        const encoder = new TextEncoder();
        const tokens = ["I created ", "your bakery ", "blueprint! ", "Review and approve it."];
        const stream = new ReadableStream({
          start(controller) {
            for (const token of tokens) {
              const chunk = {
                id: `chatcmpl_${randomUUID()}`,
                object: "chat.completion.chunk",
                created: Math.floor(Date.now() / 1000),
                model: "nvidia/nemotron-3.5-super-vl:free",
                choices: [
                  { index: 0, delta: { role: "assistant", content: token }, finish_reason: null },
                ],
              };
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
            }
            const finishChunk = {
              id: `chatcmpl_${randomUUID()}`,
              object: "chat.completion.chunk",
              created: Math.floor(Date.now() / 1000),
              model: "nvidia/nemotron-3.5-super-vl:free",
              choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
              usage: { prompt_tokens: 30, completion_tokens: 12, total_tokens: 42 },
            };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(finishChunk)}\n\n`));
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
            controller.close();
          },
        });

        return new HttpResponse(stream, {
          status: 200,
          headers: { "Content-Type": "text/event-stream" },
        });
      }

      // Structured blueprint generation call.
      if (body.response_format) {
        structuredCallCount += 1;
        const blueprint = structuredCallCount === 1 ? BLUEPRINT_V1 : BLUEPRINT_V2;
        return HttpResponse.json({
          id: `chatcmpl_${randomUUID()}`,
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model: "nvidia/nemotron-3.5-super-vl:free",
          choices: [
            {
              index: 0,
              message: {
                role: "assistant",
                content: JSON.stringify(blueprint),
              },
              finish_reason: "stop",
            },
          ],
          usage: { prompt_tokens: 100, completion_tokens: 200, total_tokens: 300 },
        });
      }

      // Understand request call.
      return HttpResponse.json({
        id: `chatcmpl_${randomUUID()}`,
        object: "chat.completion",
        created: Math.floor(Date.now() / 1000),
        model: "nvidia/nemotron-3.5-super-vl:free",
        choices: [
          {
            index: 0,
            message: {
              role: "assistant",
              content:
                "Founder wants a bakery storefront app with pickup slots and order management.",
            },
            finish_reason: "stop",
          },
        ],
        usage: { prompt_tokens: 40, completion_tokens: 20, total_tokens: 60 },
      });
    }),
  );

  const editorEmail = `editor-${randomUUID()}@autobiz.local`;
  const viewerEmail = `viewer-${randomUUID()}@autobiz.local`;
  const password = "TestPassword123!";

  let editorUserId = "";
  let viewerUserId = "";
  let editorCookies: string[] = [];
  let viewerCookies: string[] = [];
  let workspaceId = "";
  let projectId = "";

  let firstRunId = "";
  let firstThreadId = "";
  let secondBlueprintId = "";

  async function signUpAndGetCookies(
    name: string,
    email: string,
  ): Promise<{
    userId: string;
    cookies: string[];
  }> {
    const res = await request(app).post("/api/auth/sign-up/email").send({
      name,
      email,
      password,
      termsAccepted: true,
    });
    expect(res.status).toBe(200);
    const rawCookies = res.headers["set-cookie"];
    const cookies = Array.isArray(rawCookies)
      ? rawCookies
      : typeof rawCookies === "string"
        ? [rawCookies]
        : [];
    return { userId: String(res.body.user.id), cookies };
  }

  beforeAll(async () => {
    process.env.JOB_DISPATCH = "inline";
    process.env.OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "test-openrouter-key";
    process.env.QSTASH_CURRENT_SIGNING_KEY = testSigningKey;
    process.env.QSTASH_NEXT_SIGNING_KEY = testNextSigningKey;

    mswServer.listen({ onUnhandledFrame: "bypass" });

    const editor = await signUpAndGetCookies("Editor User", editorEmail);
    editorUserId = editor.userId;
    editorCookies = editor.cookies;

    const viewer = await signUpAndGetCookies("Viewer User", viewerEmail);
    viewerUserId = viewer.userId;
    viewerCookies = viewer.cookies;

    const [ws] = await db
      .insert(workspaces)
      .values({
        name: "Agent Runtime Test WS",
        slug: `agent-test-${randomUUID().slice(0, 8)}`,
      })
      .returning();
    workspaceId = ws!.id;

    await db.insert(workspaceMembers).values([
      { workspaceId, userId: editorUserId, role: "editor" },
      { workspaceId, userId: viewerUserId, role: "viewer" },
    ]);

    const [proj] = await db
      .insert(projects)
      .values({
        workspaceId,
        name: `Bakery Project ${randomUUID().slice(0, 8)}`,
        description: "Integration test project",
        createdBy: editorUserId,
      })
      .returning();
    projectId = proj!.id;
  }, 60_000);

  afterAll(async () => {
    mswServer.close();

    if (previousJobDispatch === undefined) delete process.env.JOB_DISPATCH;
    else process.env.JOB_DISPATCH = previousJobDispatch;

    if (previousApiKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = previousApiKey;

    if (previousCurrentKey === undefined) delete process.env.QSTASH_CURRENT_SIGNING_KEY;
    else process.env.QSTASH_CURRENT_SIGNING_KEY = previousCurrentKey;

    if (previousNextKey === undefined) delete process.env.QSTASH_NEXT_SIGNING_KEY;
    else process.env.QSTASH_NEXT_SIGNING_KEY = previousNextKey;

    if (workspaceId) {
      await db.delete(workspaces).where(eq(workspaces.id, workspaceId));
    }
    // Sign-up also creates a personal workspace per user; remove those too.
    const testUserIds = [editorUserId, viewerUserId].filter(Boolean);
    if (testUserIds.length) {
      const owned = await db
        .select({ id: workspaceMembers.workspaceId })
        .from(workspaceMembers)
        .where(
          and(inArray(workspaceMembers.userId, testUserIds), eq(workspaceMembers.role, "owner")),
        );
      if (owned.length) {
        await db.delete(workspaces).where(
          inArray(
            workspaces.id,
            owned.map((o) => o.id),
          ),
        );
      }
    }
    if (editorUserId) {
      await db.delete(users).where(eq(users.id, editorUserId));
    }
    if (viewerUserId) {
      await db.delete(users).where(eq(users.id, viewerUserId));
    }
    await queryClient.end({ timeout: 5 });
  }, 30_000);

  it("runs the full inline pipeline, auto-approves v1 and starts the build, then revises to v2", async () => {
    const startRes = await request(app)
      .post(`/api/projects/${projectId}/runs`)
      .set("Cookie", editorCookies)
      .send({ prompt: "Build a neighborhood bakery storefront with pickup time slots" });

    expect(startRes.status).toBe(202);
    expect(StartAgentRunResponseSchema.safeParse(startRes.body).success).toBe(true);
    firstRunId = startRes.body.runId;
    firstThreadId = startRes.body.threadId;

    await waitForInlineRun(firstRunId);

    // Verify OpenRouter fallback models array was sent on chat requests.
    expect(observedChatPayloads.length).toBeGreaterThan(0);
    const firstChatPayload = observedChatPayloads[0];
    expect(Array.isArray(firstChatPayload?.models)).toBe(true);
    expect((firstChatPayload?.models as string[]).length).toBeGreaterThanOrEqual(2);

    // Verify SSE stream returns events in expected order: step..., blueprint, token..., done.
    const sseRes = await request(app)
      .get(`/api/runs/${firstRunId}/events`)
      .set("Cookie", editorCookies);

    expect(sseRes.status).toBe(200);
    expect(sseRes.headers["content-type"]).toContain("text/event-stream");

    const frames = parseSseFrames(sseRes.text);
    const types = frames.map((f) => f.event);
    expect(types[0]).toBe("step");
    expect(types).toContain("blueprint");
    expect(types).toContain("token");
    expect(types[types.length - 1]).toBe("done");

    const blueprintIdx = types.indexOf("blueprint");
    const firstTokenIdx = types.indexOf("token");
    const doneIdx = types.indexOf("done");
    expect(blueprintIdx).toBeGreaterThan(0);
    expect(firstTokenIdx).toBeGreaterThan(blueprintIdx);
    expect(doneIdx).toBeGreaterThan(firstTokenIdx);

    // Build at once (SPEC 7 item 8): done hands over to an auto-started build run.
    const donePayload = frames[doneIdx]!.data.payload as {
      nextRun?: { runId: string; kind: string };
    };
    const nextRun = donePayload.nextRun;
    expect(nextRun?.kind).toBe("build");
    await waitForInlineRun(nextRun!.runId);

    // Verify version 1 blueprint persisted and approved automatically.
    const bpList1 = await request(app)
      .get(`/api/projects/${projectId}/blueprints`)
      .set("Cookie", editorCookies);

    expect(bpList1.status).toBe(200);
    expect(ListBlueprintsResponseSchema.safeParse(bpList1.body).success).toBe(true);
    expect(bpList1.body.blueprints).toHaveLength(1);
    expect(bpList1.body.blueprints[0].version).toBe(1);
    expect(bpList1.body.blueprints[0].status).toBe("approved");

    // Verify chat threads and messages endpoints.
    const threadsRes = await request(app)
      .get(`/api/projects/${projectId}/threads`)
      .set("Cookie", editorCookies);
    expect(threadsRes.status).toBe(200);
    expect(ListThreadsResponseSchema.safeParse(threadsRes.body).success).toBe(true);
    expect(threadsRes.body.threads.some((t: { id: string }) => t.id === firstThreadId)).toBe(true);

    const messagesRes = await request(app)
      .get(`/api/threads/${firstThreadId}/messages`)
      .set("Cookie", editorCookies);
    expect(messagesRes.status).toBe(200);
    expect(ListMessagesResponseSchema.safeParse(messagesRes.body).success).toBe(true);
    expect(messagesRes.body.messages.map((m: { role: string }) => m.role)).toEqual([
      "user",
      "assistant",
    ]);

    // Blueprint revision (FR4.4): generates a version 2 draft; approved v1 stays until v2 is approved.
    const repromptRes = await request(app)
      .post(`/api/projects/${projectId}/runs`)
      .set("Cookie", editorCookies)
      .send({
        threadId: firstThreadId,
        prompt: "Add a loyalty points program to the bakery storefront",
        target: "blueprint",
      });

    expect(repromptRes.status).toBe(202);
    expect(repromptRes.body.threadId).toBe(firstThreadId);
    await waitForInlineRun(repromptRes.body.runId);

    // Verify the existing v1 blueprint was passed to the LLM during revision.
    const structuredPayloads = observedChatPayloads.filter((p) => Boolean(p.response_format));
    expect(structuredPayloads.length).toBeGreaterThanOrEqual(2);
    const secondStructuredStr = JSON.stringify(structuredPayloads[1]);
    expect(secondStructuredStr).toContain("SweetRise Bakery");

    const bpList2 = await request(app)
      .get(`/api/projects/${projectId}/blueprints`)
      .set("Cookie", editorCookies);

    expect(bpList2.status).toBe(200);
    expect(bpList2.body.blueprints).toHaveLength(2);
    const v2 = bpList2.body.blueprints.find((b: { version: number }) => b.version === 2);
    const v1 = bpList2.body.blueprints.find((b: { version: number }) => b.version === 1);
    expect(v2.status).toBe("draft");
    expect(v1.status).toBe("approved");
    secondBlueprintId = v2.id;
  }, 90_000);

  it("replays only newer SSE events after Last-Event-ID header and lastEventId query param", async () => {
    const fullRes = await request(app)
      .get(`/api/runs/${firstRunId}/events`)
      .set("Cookie", viewerCookies);

    expect(fullRes.status).toBe(200);
    const allFrames = parseSseFrames(fullRes.text);
    expect(allFrames.length).toBeGreaterThan(5);

    const pivotIndex = Math.floor(allFrames.length / 2);
    const pivotId = allFrames[pivotIndex]!.id;
    const expectedAfterIds = allFrames.slice(pivotIndex + 1).map((f) => f.id);

    const headerRes = await request(app)
      .get(`/api/runs/${firstRunId}/events`)
      .set("Cookie", viewerCookies)
      .set("Last-Event-ID", String(pivotId));

    expect(headerRes.status).toBe(200);
    const headerFrames = parseSseFrames(headerRes.text);
    expect(headerFrames.map((f) => f.id)).toEqual(expectedAfterIds);
    expect(headerFrames.every((f) => f.id > pivotId)).toBe(true);

    const queryRes = await request(app)
      .get(`/api/runs/${firstRunId}/events?lastEventId=${pivotId}`)
      .set("Cookie", viewerCookies);

    expect(queryRes.status).toBe(200);
    const queryFrames = parseSseFrames(queryRes.text);
    expect(queryFrames.map((f) => f.id)).toEqual(expectedAfterIds);
  }, 30_000);

  it("enforces RBAC (ATC-16): viewer cannot start runs, create threads, or approve; editor can approve with audit log", async () => {
    const viewerRunRes = await request(app)
      .post(`/api/projects/${projectId}/runs`)
      .set("Cookie", viewerCookies)
      .send({ prompt: "Unauthorized prompt from viewer" });
    expect(viewerRunRes.status).toBe(403);

    const viewerThreadRes = await request(app)
      .post(`/api/projects/${projectId}/threads`)
      .set("Cookie", viewerCookies)
      .send({ title: "Viewer Thread" });
    expect(viewerThreadRes.status).toBe(403);

    const viewerApproveRes = await request(app)
      .post(`/api/projects/${projectId}/blueprints/${secondBlueprintId}/approve`)
      .set("Cookie", viewerCookies);
    expect(viewerApproveRes.status).toBe(403);

    // Viewer CAN read blueprints, threads, and messages.
    const viewerBlueprintsRes = await request(app)
      .get(`/api/projects/${projectId}/blueprints`)
      .set("Cookie", viewerCookies);
    expect(viewerBlueprintsRes.status).toBe(200);

    // Editor CAN create threads and approve the blueprint.
    const editorThreadRes = await request(app)
      .post(`/api/projects/${projectId}/threads`)
      .set("Cookie", editorCookies)
      .send({ title: "Revision Discussion" });
    expect(editorThreadRes.status).toBe(201);
    expect(editorThreadRes.body.thread.title).toBe("Revision Discussion");

    const approveRes = await request(app)
      .post(`/api/projects/${projectId}/blueprints/${secondBlueprintId}/approve`)
      .set("Cookie", editorCookies);

    expect(approveRes.status).toBe(200);
    expect(ApproveBlueprintResponseSchema.safeParse(approveRes.body).success).toBe(true);
    expect(approveRes.body.blueprint.status).toBe("approved");
    expect(approveRes.body.blueprint.approvedAt).not.toBeNull();
    expect(approveRes.body.provisioning.status).toBe("queued");

    const [updatedProject] = await db
      .select({ status: projects.status })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    expect(updatedProject?.status).toBe("approved");

    const auditRows = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.workspaceId, workspaceId),
          eq(auditLogs.action, "blueprint.approved"),
          eq(auditLogs.targetId, secondBlueprintId),
        ),
      );
    expect(auditRows).toHaveLength(1);
    expect(auditRows[0]?.actorId).toBe(editorUserId);
  }, 30_000);

  it("verifies QStash raw-body HMAC signature and treats duplicate deliveries idempotently", async () => {
    const payloadObj = {
      runId: firstRunId,
      projectId,
      threadId: firstThreadId,
      workspaceId,
      userId: editorUserId,
      prompt: "Duplicate QStash delivery",
    };
    const rawBody = JSON.stringify(payloadObj);

    const missingSigRes = await request(app)
      .post("/api/internal/jobs/agent-run")
      .set("Content-Type", "application/json")
      .send(rawBody);
    expect(missingSigRes.status).toBe(401);

    const badSigRes = await request(app)
      .post("/api/internal/jobs/agent-run")
      .set("Content-Type", "application/json")
      .set("Upstash-Signature", "invalid.jwt.signature")
      .send(rawBody);
    expect(badSigRes.status).toBe(401);

    const validSig = signQStashBody(rawBody, getAgentRunJobUrl(), testSigningKey);
    const callsBefore = structuredCallCount;

    const validRes = await request(app)
      .post("/api/internal/jobs/agent-run")
      .set("Content-Type", "application/json")
      .set("Upstash-Signature", validSig)
      .send(rawBody);

    expect(validRes.status).toBe(200);
    expect(validRes.body).toEqual({ ok: true, runId: firstRunId });
    // Already-succeeded run must not re-invoke the LLM.
    expect(structuredCallCount).toBe(callsBefore);
  }, 30_000);
});
