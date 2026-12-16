// Dev-only MSW request handlers covering Better Auth, platform API, and SSE agent runs.
import {
  BlueprintSchema,
  type ApiCredential,
  type AuditLog,
  type Blueprint,
  type BlueprintRecord,
  type ChatMessage,
  type ChatThread,
  type MeWorkspace,
  type Project,
  type User,
  type WorkspaceInvitation,
  type WorkspaceMember,
  type WorkspaceRole,
} from "@autobiz/schemas";
import { delay, http, HttpResponse } from "msw";
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BLUEPRINTS,
  INITIAL_CREDENTIALS,
  INITIAL_INVITATIONS,
  INITIAL_MEMBERS,
  INITIAL_MESSAGES,
  INITIAL_PROJECTS,
  INITIAL_THREADS,
  INITIAL_USER,
  INITIAL_WORKSPACES,
} from "./fixtures";

type PendingRun = {
  runId: string;
  projectId: string;
  threadId: string;
  prompt: string;
};

let currentUser: User | null = INITIAL_USER;
let activeWorkspaceId: string | null = INITIAL_WORKSPACES[0]?.id ?? null;
let workspaces: MeWorkspace[] = [...INITIAL_WORKSPACES];
let projects: Project[] = [...INITIAL_PROJECTS];
let blueprints: BlueprintRecord[] = [...INITIAL_BLUEPRINTS];
let threads: ChatThread[] = [...INITIAL_THREADS];
let messages: ChatMessage[] = [...INITIAL_MESSAGES];
let members: WorkspaceMember[] = [...INITIAL_MEMBERS];
let invitations: WorkspaceInvitation[] = [...INITIAL_INVITATIONS];
let credentials: ApiCredential[] = [...INITIAL_CREDENTIALS];
let auditLogs: AuditLog[] = [...INITIAL_AUDIT_LOGS];
const pendingRuns = new Map<string, PendingRun>();

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin");
  if (!origin) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization,Last-Event-ID",
  };
}

function jsonWithCors(request: Request, body: unknown, status = 200) {
  return HttpResponse.json(body as never, {
    status,
    headers: corsHeaders(request),
  });
}

function setMockSessionCookie(signedIn: boolean) {
  if (typeof document === "undefined") return;
  if (signedIn) {
    document.cookie = "better-auth.session_token=mock-dev-session; path=/; max-age=86400; samesite=lax";
  } else {
    document.cookie = "better-auth.session_token=; path=/; max-age=0; samesite=lax";
  }
}

function buildGeneratedBlueprint(project: Project, prompt: string, prev?: Blueprint): Blueprint {
  const lowered = prompt.toLowerCase();
  const basePages = prev?.pages ?? [
    {
      name: "Home",
      route: "/",
      purpose: `Primary landing experience for ${project.name}.`,
      protected: false,
      components: ["HeroSection", "FeatureHighlights", "CallToAction"],
    },
    {
      name: "Dashboard",
      route: "/dashboard",
      purpose: "Signed-in workspace for managing orders, bookings, and customers.",
      protected: true,
      components: ["MetricsGrid", "ActivityFeed", "QuickActions"],
    },
  ];

  const extraPages = [...basePages];
  if (lowered.includes("gift") && !extraPages.some((p) => p.route === "/gift-cards")) {
    extraPages.push({
      name: "Gift cards",
      route: "/gift-cards",
      purpose: "Purchase and redeem digital store gift cards.",
      protected: false,
      components: ["AmountSelector", "RecipientForm", "BalanceLookup"],
    });
  } else if (lowered.includes("analytics") && !extraPages.some((p) => p.route === "/admin/analytics")) {
    extraPages.push({
      name: "Analytics",
      route: "/admin/analytics",
      purpose: "Daily revenue, top-selling items, and repeat customer retention.",
      protected: true,
      components: ["RevenueChart", "TopItemsTable"],
    });
  } else if (!prev) {
    extraPages.push({
      name: "Catalog",
      route: "/catalog",
      purpose: "Browse offerings, check availability, and reserve or purchase.",
      protected: false,
      components: ["FilterBar", "CatalogGrid", "CheckoutDrawer"],
    });
  }

  const baseDataModel = prev?.dataModel ?? [
    {
      table: "Item",
      fields: [
        { name: "id", type: "id", required: true, unique: true },
        { name: "title", type: "string", required: true },
        { name: "priceCents", type: "number", required: true },
        { name: "active", type: "boolean", required: true },
      ],
      relations: ["Order.itemId -> Item.id"],
    },
    {
      table: "Order",
      fields: [
        { name: "id", type: "id", required: true, unique: true },
        { name: "customerEmail", type: "string", required: true },
        { name: "status", type: "enum", required: true },
        { name: "totalCents", type: "number", required: true },
      ],
      relations: ["Order.itemId -> Item.id"],
    },
  ];

  const nextDataModel = [...baseDataModel];
  if (lowered.includes("gift") && !nextDataModel.some((t) => t.table === "GiftCard")) {
    nextDataModel.push({
      table: "GiftCard",
      fields: [
        { name: "id", type: "id", required: true, unique: true },
        { name: "code", type: "string", required: true, unique: true },
        { name: "balanceCents", type: "number", required: true },
        { name: "recipientEmail", type: "string", required: true },
      ],
      relations: ["GiftCard can be redeemed on Order"],
    });
  }

  return BlueprintSchema.parse({
    appName: prev?.appName ?? project.name,
    summary: prev
      ? `${prev.summary} Updated per request: ${prompt.slice(0, 140)}`
      : `Structured Next.js + Convex + Clerk application blueprint for ${project.name}: ${prompt.slice(0, 140)}`,
    targetUsers: prev?.targetUsers ?? ["Customers", "Operations team", "Owner"],
    stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
    pages: extraPages,
    dataModel: nextDataModel,
    roles: prev?.roles ?? [
      { name: "Owner", permissions: ["Full access", "Manage catalog", "View analytics"] },
      { name: "Customer", permissions: ["Browse catalog", "Place orders", "Track status"] },
    ],
    features: [
      ...(prev?.features ?? [
        {
          name: "Real-time Convex data sync",
          description: "Live updates across storefront and operator dashboard without manual refresh.",
          priority: "must" as const,
        },
        {
          name: "Clerk role-based access",
          description: "Separates customer accounts from staff and owner admin views.",
          priority: "must" as const,
        },
      ]),
      {
        name: "Prompt refinement",
        description: prompt.slice(0, 120),
        priority: "should" as const,
      },
    ],
    integrations: prev?.integrations ?? ["Clerk Auth", "Convex Realtime", "Stripe Checkout"],
    acceptanceCriteria: prev?.acceptanceCriteria ?? [
      "All protected routes enforce Clerk authentication and role checks.",
      "Mutations validate input schemas before writing to Convex tables.",
    ],
  });
}

export const handlers = [
  // CORS preflight handler for cross-origin mock requests.
  http.options("*/api/*", ({ request }) => {
    return new HttpResponse(null, { status: 204, headers: corsHeaders(request) });
  }),

  // Better Auth endpoints.
  http.get("*/api/auth/get-session", ({ request }) => {
    if (!currentUser) {
      return jsonWithCors(request, null, 200);
    }
    return jsonWithCors(request, {
      session: {
        id: "mock-session-id",
        userId: currentUser.id,
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
        activeWorkspaceId,
      },
      user: currentUser,
    });
  }),

  http.post("*/api/auth/sign-in/email", async ({ request }) => {
    await delay(300);
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body.email || !body.password || body.password.length < 4) {
      return jsonWithCors(
        request,
        { code: "INVALID_CREDENTIALS", message: "Invalid email or password." },
        401,
      );
    }
    currentUser = {
      ...INITIAL_USER,
      email: body.email,
    };
    activeWorkspaceId = workspaces[0]?.id ?? null;
    setMockSessionCookie(true);
    return jsonWithCors(request, { user: currentUser, token: "mock-dev-session" });
  }),

  http.post("*/api/auth/sign-up/email", async ({ request }) => {
    await delay(350);
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
      termsAccepted?: boolean;
    };
    if (!body.name || !body.email || !body.password || body.termsAccepted !== true) {
      return jsonWithCors(
        request,
        { code: "VALIDATION_ERROR", message: "Please complete all fields and accept the terms." },
        400,
      );
    }
    const nowIso = new Date().toISOString();
    currentUser = {
      ...INITIAL_USER,
      name: body.name,
      email: body.email,
      termsAcceptedAt: nowIso,
      updatedAt: nowIso,
    };
    activeWorkspaceId = workspaces[0]?.id ?? null;
    setMockSessionCookie(true);
    return jsonWithCors(request, { user: currentUser, token: "mock-dev-session" });
  }),

  http.post("*/api/auth/sign-out", async ({ request }) => {
    await delay(150);
    currentUser = null;
    setMockSessionCookie(false);
    return jsonWithCors(request, { success: true });
  }),

  // Health
  http.get("*/api/health", ({ request }) => {
    return jsonWithCors(request, {
      status: "ok",
      service: "autobiz-api-mock",
      timestamp: new Date().toISOString(),
    });
  }),

  // Current user + workspaces
  http.get("*/api/me", async ({ request }) => {
    await delay(120);
    if (!currentUser) {
      currentUser = INITIAL_USER;
    }
    return jsonWithCors(request, {
      user: currentUser,
      activeWorkspaceId: activeWorkspaceId ?? workspaces[0]?.id ?? null,
      workspaces,
    });
  }),

  // Workspaces
  http.get("*/api/workspaces", async ({ request }) => {
    await delay(100);
    return jsonWithCors(request, { workspaces, activeWorkspaceId });
  }),

  http.post("*/api/workspaces", async ({ request }) => {
    await delay(250);
    const body = (await request.json()) as { name: string; slug?: string };
    const slug =
      body.slug ||
      body.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") ||
      `workspace-${Date.now()}`;
    const created: MeWorkspace = {
      id: makeUuid(),
      name: body.name,
      slug,
      plan: "free",
      role: "owner",
      createdAt: new Date().toISOString(),
    };
    workspaces = [...workspaces, created];
    activeWorkspaceId = created.id;
    return jsonWithCors(request, { workspace: created }, 201);
  }),

  http.post("*/api/workspaces/:id/activate", async ({ request, params }) => {
    await delay(120);
    const id = String(params.id);
    const found = workspaces.find((w) => w.id === id);
    if (!found) {
      return jsonWithCors(
        request,
        { error: { code: "NOT_FOUND", message: "Workspace not found" } },
        404,
      );
    }
    activeWorkspaceId = found.id;
    return jsonWithCors(request, { activeWorkspaceId: found.id, workspace: found });
  }),

  // Members & invitations
  http.get("*/api/workspaces/:id/members", async ({ request, params }) => {
    await delay(120);
    const workspaceId = String(params.id);
    return jsonWithCors(request, {
      members: members.filter((m) => m.workspaceId === workspaceId),
      invitations: invitations.filter((i) => i.workspaceId === workspaceId),
    });
  }),

  http.post("*/api/workspaces/:id/members", async ({ request, params }) => {
    await delay(250);
    const workspaceId = String(params.id);
    const body = (await request.json()) as { email: string; role: WorkspaceRole };
    const invitation: WorkspaceInvitation = {
      id: makeUuid(),
      workspaceId,
      email: body.email,
      role: body.role,
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      inviterId: currentUser?.id ?? INITIAL_USER.id,
    };
    invitations = [invitation, ...invitations];
    auditLogs = [
      {
        id: makeUuid(),
        workspaceId,
        actorId: currentUser?.id ?? INITIAL_USER.id,
        action: "member.invited",
        targetType: "workspace_invitation",
        targetId: invitation.id,
        metadata: { email: body.email, role: body.role },
        timestamp: new Date().toISOString(),
      },
      ...auditLogs,
    ];
    return jsonWithCors(request, { invitation }, 201);
  }),

  http.patch("*/api/workspaces/:id/members/:memberId", async ({ request, params }) => {
    await delay(200);
    const workspaceId = String(params.id);
    const memberId = String(params.memberId);
    const body = (await request.json()) as { role: WorkspaceRole };
    let updated: WorkspaceMember | undefined;
    members = members.map((m) => {
      if (m.id === memberId && m.workspaceId === workspaceId) {
        updated = { ...m, role: body.role };
        return updated;
      }
      return m;
    });
    if (!updated) {
      return jsonWithCors(
        request,
        { error: { code: "NOT_FOUND", message: "Member not found" } },
        404,
      );
    }
    auditLogs = [
      {
        id: makeUuid(),
        workspaceId,
        actorId: currentUser?.id ?? INITIAL_USER.id,
        action: "member.role_updated",
        targetType: "workspace_member",
        targetId: memberId,
        metadata: { role: body.role },
        timestamp: new Date().toISOString(),
      },
      ...auditLogs,
    ];
    return jsonWithCors(request, { member: updated });
  }),

  http.delete("*/api/workspaces/:id/members/:memberId", async ({ request, params }) => {
    await delay(200);
    const workspaceId = String(params.id);
    const memberId = String(params.memberId);
    members = members.filter((m) => !(m.id === memberId && m.workspaceId === workspaceId));
    auditLogs = [
      {
        id: makeUuid(),
        workspaceId,
        actorId: currentUser?.id ?? INITIAL_USER.id,
        action: "member.removed",
        targetType: "workspace_member",
        targetId: memberId,
        metadata: {},
        timestamp: new Date().toISOString(),
      },
      ...auditLogs,
    ];
    return jsonWithCors(request, { removed: true, memberId });
  }),

  // Projects
  http.get("*/api/workspaces/:id/projects", async ({ request, params }) => {
    await delay(120);
    const workspaceId = String(params.id);
    return jsonWithCors(request, {
      projects: projects.filter((p) => p.workspaceId === workspaceId),
    });
  }),

  http.post("*/api/workspaces/:id/projects", async ({ request, params }) => {
    await delay(250);
    const workspaceId = String(params.id);
    const body = (await request.json()) as { name: string; description?: string };
    const nowIso = new Date().toISOString();
    const project: Project = {
      id: makeUuid(),
      workspaceId,
      name: body.name,
      description: body.description?.trim() ? body.description.trim() : null,
      status: "draft",
      createdBy: currentUser?.id ?? INITIAL_USER.id,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    projects = [project, ...projects];
    auditLogs = [
      {
        id: makeUuid(),
        workspaceId,
        actorId: currentUser?.id ?? INITIAL_USER.id,
        action: "project.created",
        targetType: "project",
        targetId: project.id,
        metadata: { name: project.name },
        timestamp: nowIso,
      },
      ...auditLogs,
    ];
    return jsonWithCors(request, { project }, 201);
  }),

  http.get("*/api/projects/:projectId", async ({ request, params }) => {
    await delay(100);
    const projectId = String(params.projectId);
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      return jsonWithCors(
        request,
        { error: { code: "NOT_FOUND", message: "Project not found" } },
        404,
      );
    }
    const projectBps = blueprints
      .filter((b) => b.projectId === projectId)
      .sort((a, b) => b.version - a.version);
    return jsonWithCors(request, {
      project,
      latestBlueprint: projectBps[0] ?? null,
    });
  }),

  // Website and uploads: mock mode has no sandbox, so the site is never built
  http.get("*/api/projects/:projectId/site", async ({ request, params }) => {
    await delay(80);
    return jsonWithCors(request, {
      site: {
        projectId: String(params.projectId),
        status: "none",
        previewPath: null,
        files: [],
        error: null,
        builtAt: null,
        updatedAt: null,
      },
    });
  }),

  http.get("*/api/projects/:projectId/files", async ({ request }) => {
    await delay(80);
    return jsonWithCors(request, { files: [] });
  }),

  // Blueprints
  http.get("*/api/projects/:projectId/blueprints", async ({ request, params }) => {
    await delay(100);
    const projectId = String(params.projectId);
    const projectBps = blueprints
      .filter((b) => b.projectId === projectId)
      .sort((a, b) => b.version - a.version);
    return jsonWithCors(request, { blueprints: projectBps });
  }),

  http.post(
    "*/api/projects/:projectId/blueprints/:blueprintId/approve",
    async ({ request, params }) => {
      await delay(300);
      const projectId = String(params.projectId);
      const blueprintId = String(params.blueprintId);
      const nowIso = new Date().toISOString();
      let approvedRecord: BlueprintRecord | undefined;

      blueprints = blueprints.map((bp) => {
        if (bp.projectId !== projectId) return bp;
        if (bp.id === blueprintId) {
          approvedRecord = { ...bp, status: "approved", approvedAt: nowIso };
          return approvedRecord;
        }
        return bp.status === "approved" ? { ...bp, status: "superseded" } : bp;
      });

      if (!approvedRecord) {
        return jsonWithCors(
          request,
          { error: { code: "NOT_FOUND", message: "Blueprint not found" } },
          404,
        );
      }

      projects = projects.map((p) =>
        p.id === projectId ? { ...p, status: "approved", updatedAt: nowIso } : p,
      );

      const proj = projects.find((p) => p.id === projectId);
      if (proj) {
        auditLogs = [
          {
            id: makeUuid(),
            workspaceId: proj.workspaceId,
            actorId: currentUser?.id ?? INITIAL_USER.id,
            action: "blueprint.approved",
            targetType: "blueprint",
            targetId: blueprintId,
            metadata: { project: proj.name, version: approvedRecord.version },
            timestamp: nowIso,
          },
          ...auditLogs,
        ];
      }

      return jsonWithCors(request, {
        blueprint: approvedRecord,
        provisioning: {
          status: "queued",
          message: "Provisioning queued for the upcoming sandbox module.",
        },
      });
    },
  ),

  // Chat threads & messages
  http.get("*/api/projects/:projectId/threads", async ({ request, params }) => {
    await delay(100);
    const projectId = String(params.projectId);
    return jsonWithCors(request, {
      threads: threads.filter((t) => t.projectId === projectId),
    });
  }),

  http.post("*/api/projects/:projectId/threads", async ({ request, params }) => {
    await delay(120);
    const projectId = String(params.projectId);
    const body = (await request.json().catch(() => ({}))) as { title?: string };
    const thread: ChatThread = {
      id: makeUuid(),
      projectId,
      title: body.title?.trim() || "New chat",
      createdBy: currentUser?.id ?? INITIAL_USER.id,
      createdAt: new Date().toISOString(),
    };
    threads = [thread, ...threads];
    return jsonWithCors(request, { thread }, 201);
  }),

  http.get("*/api/threads/:threadId/messages", async ({ request, params }) => {
    await delay(100);
    const threadId = String(params.threadId);
    const thread = threads.find((t) => t.id === threadId);
    if (!thread) {
      return jsonWithCors(
        request,
        { error: { code: "NOT_FOUND", message: "Thread not found" } },
        404,
      );
    }
    return jsonWithCors(request, {
      thread,
      messages: messages.filter((m) => m.threadId === threadId),
    });
  }),

  // Start agent run + SSE stream
  http.post("*/api/projects/:projectId/runs", async ({ request, params }) => {
    await delay(150);
    const projectId = String(params.projectId);
    const body = (await request.json()) as { threadId?: string; prompt: string };
    const nowIso = new Date().toISOString();

    let threadId = body.threadId;
    if (!threadId || !threads.some((t) => t.id === threadId)) {
      const newThread: ChatThread = {
        id: makeUuid(),
        projectId,
        title: body.prompt.slice(0, 42),
        createdBy: currentUser?.id ?? INITIAL_USER.id,
        createdAt: nowIso,
      };
      threads = [newThread, ...threads];
      threadId = newThread.id;
    }

    const runId = makeUuid();
    messages = [
      ...messages,
      {
        id: makeUuid(),
        threadId,
        role: "user",
        content: body.prompt,
        runId,
        attachments: [],
        element: null,
        createdAt: nowIso,
      },
    ];

    pendingRuns.set(runId, { runId, projectId, threadId, prompt: body.prompt });
    return jsonWithCors(request, { runId, threadId }, 202);
  }),

  http.get("*/api/runs/:runId/events", ({ request, params }) => {
    const runId = String(params.runId);
    const run = pendingRuns.get(runId);
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const send = (id: number, type: string, payload: unknown) => {
          const frame = `id: ${id}\nevent: ${type}\ndata: ${JSON.stringify({ id, runId, type, payload })}\n\n`;
          controller.enqueue(encoder.encode(frame));
        };

        if (!run) {
          send(1, "error", { code: "RUN_NOT_FOUND", message: "Mock run not found." });
          controller.close();
          return;
        }

        const project = projects.find((p) => p.id === run.projectId);
        if (!project) {
          send(1, "error", { code: "PROJECT_NOT_FOUND", message: "Project not found." });
          controller.close();
          return;
        }

        let seq = 1;
        const stepEvents: Array<{ step: string; startMsg: string; doneMsg: string }> = [
          {
            step: "understand_request",
            startMsg: "Parsing goals, pages, and user roles",
            doneMsg: "Requirements captured",
          },
          {
            step: "retrieve_examples",
            startMsg: "Searching pgvector reference blueprints",
            doneMsg: "Matched 3 similar blueprints",
          },
          {
            step: "generate_blueprint",
            startMsg: "Drafting structured Next.js + Convex + Clerk blueprint",
            doneMsg: "Draft schema generated",
          },
          {
            step: "validate",
            startMsg: "Checking BlueprintSchema with Zod",
            doneMsg: "Schema valid",
          },
          {
            step: "persist_blueprint",
            startMsg: "Saving new blueprint version",
            doneMsg: "Version saved",
          },
        ];

        for (const s of stepEvents) {
          send(seq++, "step", { step: s.step, status: "started", message: s.startMsg });
          await delay(260);
          send(seq++, "step", { step: s.step, status: "completed", message: s.doneMsg });
        }

        // Persist the new blueprint version in mock state.
        const existingBps = blueprints
          .filter((b) => b.projectId === run.projectId)
          .sort((a, b) => b.version - a.version);
        const latest = existingBps[0];
        const nextVersion = (latest?.version ?? 0) + 1;
        const blueprintId = makeUuid();
        const content = buildGeneratedBlueprint(project, run.prompt, latest?.content);
        const nowIso = new Date().toISOString();

        blueprints = [
          {
            id: blueprintId,
            projectId: run.projectId,
            version: nextVersion,
            status: "draft",
            sourcePrompt: run.prompt,
            content,
            createdBy: currentUser?.id ?? INITIAL_USER.id,
            createdAt: nowIso,
            approvedAt: null,
          },
          ...blueprints.map((b) =>
            b.projectId === run.projectId && b.status === "draft"
              ? { ...b, status: "superseded" as const }
              : b,
          ),
        ];

        projects = projects.map((p) =>
          p.id === run.projectId ? { ...p, status: "blueprint_ready", updatedAt: nowIso } : p,
        );

        send(seq++, "blueprint", { blueprintId, version: nextVersion, content });

        send(seq++, "step", { step: "reply", status: "started", message: "Streaming summary" });

        const replyText = `I created Blueprint v${nextVersion} for ${content.appName} with ${content.pages.length} pages, ${content.dataModel.length} Convex tables, and ${content.roles.length} Clerk roles. Have a look on the right. Nothing gets built until you approve it.`;
        const words = replyText.split(" ");
        const messageId = makeUuid();

        for (let i = 0; i < words.length; i++) {
          const token = i === 0 ? words[i]! : ` ${words[i]!}`;
          send(seq++, "token", { token, messageId });
          await delay(28);
        }

        messages = [
          ...messages,
          {
            id: messageId,
            threadId: run.threadId,
            role: "assistant",
            content: replyText,
            runId,
            attachments: [],
            element: null,
            createdAt: new Date().toISOString(),
          },
        ];

        send(seq++, "step", { step: "reply", status: "completed", message: "Done" });
        send(seq++, "done", { runId, status: "succeeded", blueprintId, messageId });
        pendingRuns.delete(runId);
        controller.close();
      },
    });

    return new HttpResponse(stream, {
      status: 200,
      headers: {
        ...corsHeaders(request),
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  }),

  // API Credentials Vault
  http.get("*/api/workspaces/:id/credentials", async ({ request, params }) => {
    await delay(120);
    const workspaceId = String(params.id);
    return jsonWithCors(request, {
      credentials: credentials.filter((c) => c.workspaceId === workspaceId),
    });
  }),

  http.post("*/api/workspaces/:id/credentials", async ({ request, params }) => {
    await delay(250);
    const workspaceId = String(params.id);
    const body = (await request.json()) as { provider: string; label: string; secret: string };
    const nowIso = new Date().toISOString();
    const credential: ApiCredential = {
      id: makeUuid(),
      workspaceId,
      provider: body.provider,
      label: body.label,
      last4: body.secret.slice(-4),
      createdBy: currentUser?.id ?? INITIAL_USER.id,
      createdAt: nowIso,
    };
    credentials = [credential, ...credentials];
    auditLogs = [
      {
        id: makeUuid(),
        workspaceId,
        actorId: currentUser?.id ?? INITIAL_USER.id,
        action: "credential.created",
        targetType: "api_credential",
        targetId: credential.id,
        metadata: { provider: credential.provider, last4: credential.last4 },
        timestamp: nowIso,
      },
      ...auditLogs,
    ];
    return jsonWithCors(request, { credential }, 201);
  }),

  http.delete("*/api/workspaces/:id/credentials/:credentialId", async ({ request, params }) => {
    await delay(200);
    const workspaceId = String(params.id);
    const credentialId = String(params.credentialId);
    credentials = credentials.filter(
      (c) => !(c.id === credentialId && c.workspaceId === workspaceId),
    );
    auditLogs = [
      {
        id: makeUuid(),
        workspaceId,
        actorId: currentUser?.id ?? INITIAL_USER.id,
        action: "credential.deleted",
        targetType: "api_credential",
        targetId: credentialId,
        metadata: {},
        timestamp: new Date().toISOString(),
      },
      ...auditLogs,
    ];
    return jsonWithCors(request, { deleted: true, credentialId });
  }),

  // Audit logs
  http.get("*/api/workspaces/:id/audit-logs", async ({ request, params }) => {
    await delay(120);
    const workspaceId = String(params.id);
    const url = new URL(request.url);
    const actionFilter = url.searchParams.get("action")?.toLowerCase();
    const limitParam = Number(url.searchParams.get("limit") ?? "50");

    let filtered = auditLogs.filter((l) => l.workspaceId === workspaceId);
    if (actionFilter) {
      filtered = filtered.filter((l) => l.action.toLowerCase().includes(actionFilter));
    }
    return jsonWithCors(request, { logs: filtered.slice(0, limitParam) });
  }),
];
