// ATC-16: Workspace RBAC, member management, project detail + blueprint, and audit log tests.
import { randomUUID } from "node:crypto";
import {
  ActivateWorkspaceResponseSchema,
  ApiErrorEnvelopeSchema,
  CreateProjectResponseSchema,
  CreateWorkspaceResponseSchema,
  InviteMemberResponseSchema,
  ListAuditLogsResponseSchema,
  ListProjectsResponseSchema,
  ListWorkspaceMembersResponseSchema,
  ProjectDetailResponseSchema,
  RemoveMemberResponseSchema,
  UpdateMemberRoleResponseSchema,
} from "@autobiz/schemas";
import type { Blueprint } from "@autobiz/types";
import { inArray } from "drizzle-orm";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../../app";
import { env } from "../../../config/env";
import { db, queryClient } from "../../../db/client";
import { blueprints, users, workspaces } from "../../../db/schema/index";
import { auth } from "../../../lib/auth";

const hasDatabase = Boolean(env.DATABASE_URL);
const describeWithDb = hasDatabase ? describe : describe.skip;

type TestActor = {
  userId: string;
  email: string;
  cookies: string[];
  personalWorkspaceId: string;
};

const SAMPLE_BLUEPRINT: Blueprint = {
  appName: "Bakery Storefront",
  summary: "Online ordering app for a local bakery.",
  targetUsers: ["Customers", "Bakery staff"],
  stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
  pages: [
    {
      name: "Menu",
      route: "/menu",
      purpose: "Browse daily pastries",
      protected: false,
      components: ["ProductGrid", "CartDrawer"],
    },
  ],
  dataModel: [
    {
      table: "products",
      fields: [{ name: "title", type: "string", required: true }],
      relations: ["orders.productId -> products.id"],
    },
  ],
  roles: [{ name: "customer", permissions: ["orders:create"] }],
  features: [
    {
      name: "Daily Menu",
      description: "Display fresh items with inventory counts.",
      priority: "must",
    },
  ],
  integrations: ["Stripe"],
  acceptanceCriteria: ["Customers can place a pickup order."],
};

function extractCookies(header: string | string[] | undefined): string[] {
  if (Array.isArray(header)) {
    return header;
  }
  if (typeof header === "string") {
    return [header];
  }
  return [];
}

describeWithDb("ATC-16: Platform Backend RBAC, Workspaces, Projects, and Audit Logs", () => {
  const app = createApp();
  const createdUserIds: string[] = [];
  const createdWorkspaceIds: string[] = [];

  let owner: TestActor;
  let editor: TestActor;
  let viewer: TestActor;
  let outsider: TestActor;

  let teamWorkspaceId = "";
  let teamWorkspaceSlug = "";
  let ownerMemberId = "";
  let editorMemberId = "";
  let viewerMemberId = "";
  let projectId = "";

  async function signUpTestUser(name: string, prefix: string): Promise<TestActor> {
    const email = `${prefix}-${randomUUID()}@autobiz.local`;
    const res = await request(app).post("/api/auth/sign-up/email").send({
      name,
      email,
      password: "RbacPassword123!",
      termsAccepted: true,
    });
    expect(res.status).toBe(200);
    const userId = res.body.user.id as string;
    createdUserIds.push(userId);
    const cookies = extractCookies(res.headers["set-cookie"]);

    const meRes = await request(app).get("/api/me").set("Cookie", cookies);
    expect(meRes.status).toBe(200);
    const personalWorkspaceId = meRes.body.activeWorkspaceId as string;
    createdWorkspaceIds.push(personalWorkspaceId);

    return { userId, email, cookies, personalWorkspaceId };
  }

  beforeAll(async () => {
    owner = await signUpTestUser("Owner User", "rbac-owner");
    editor = await signUpTestUser("Editor User", "rbac-editor");
    viewer = await signUpTestUser("Viewer User", "rbac-viewer");
    outsider = await signUpTestUser("Outsider User", "rbac-outsider");

    teamWorkspaceSlug = `team-${randomUUID().slice(0, 8)}`;
    const createWsRes = await request(app)
      .post("/api/workspaces")
      .set("Cookie", owner.cookies)
      .send({
        name: "Acme Studio",
        slug: teamWorkspaceSlug,
      });

    expect(createWsRes.status).toBe(201);
    expect(CreateWorkspaceResponseSchema.safeParse(createWsRes.body).success).toBe(true);
    teamWorkspaceId = createWsRes.body.workspace.id;
    createdWorkspaceIds.push(teamWorkspaceId);

    const addedEditor = await auth.api.addMember({
      body: {
        organizationId: teamWorkspaceId,
        userId: editor.userId,
        role: "editor",
      },
    });
    editorMemberId = addedEditor!.id;

    const addedViewer = await auth.api.addMember({
      body: {
        organizationId: teamWorkspaceId,
        userId: viewer.userId,
        role: "viewer",
      },
    });
    viewerMemberId = addedViewer!.id;

    const membersRes = await request(app)
      .get(`/api/workspaces/${teamWorkspaceId}/members`)
      .set("Cookie", owner.cookies);
    expect(membersRes.status).toBe(200);
    expect(ListWorkspaceMembersResponseSchema.safeParse(membersRes.body).success).toBe(true);
    const ownerRow = membersRes.body.members.find(
      (m: { userId: string }) => m.userId === owner.userId,
    );
    ownerMemberId = ownerRow.id;
  }, 120_000);

  afterAll(async () => {
    if (createdWorkspaceIds.length > 0) {
      await db.delete(workspaces).where(inArray(workspaces.id, createdWorkspaceIds));
    }
    if (createdUserIds.length > 0) {
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
    await queryClient.end({ timeout: 5 });
  }, 60_000);

  it("enforces unique workspace slugs and workspace activation", async () => {
    const dupRes = await request(app).post("/api/workspaces").set("Cookie", owner.cookies).send({
      name: "Duplicate Slug Org",
      slug: teamWorkspaceSlug,
    });

    expect(dupRes.status).toBe(409);
    expect(ApiErrorEnvelopeSchema.safeParse(dupRes.body).success).toBe(true);

    const activateRes = await request(app)
      .post(`/api/workspaces/${teamWorkspaceId}/activate`)
      .set("Cookie", viewer.cookies);

    expect(activateRes.status).toBe(200);
    expect(ActivateWorkspaceResponseSchema.safeParse(activateRes.body).success).toBe(true);
    expect(activateRes.body.activeWorkspaceId).toBe(teamWorkspaceId);
    expect(activateRes.body.workspace.role).toBe("viewer");

    const outsiderActivate = await request(app)
      .post(`/api/workspaces/${teamWorkspaceId}/activate`)
      .set("Cookie", outsider.cookies);
    expect(outsiderActivate.status).toBe(403);
  }, 60_000);

  it("enforces viewer, editor, owner, and non-member permissions on projects and latest blueprint", async () => {
    // Viewer cannot create a project.
    const viewerCreateRes = await request(app)
      .post(`/api/workspaces/${teamWorkspaceId}/projects`)
      .set("Cookie", viewer.cookies)
      .send({ name: "Blocked Project" });
    expect(viewerCreateRes.status).toBe(403);
    expect(ApiErrorEnvelopeSchema.safeParse(viewerCreateRes.body).success).toBe(true);

    // Editor can create a project.
    const editorCreateRes = await request(app)
      .post(`/api/workspaces/${teamWorkspaceId}/projects`)
      .set("Cookie", editor.cookies)
      .send({ name: "Bakery App", description: "Storefront MVP" });
    expect(editorCreateRes.status).toBe(201);
    expect(CreateProjectResponseSchema.safeParse(editorCreateRes.body).success).toBe(true);
    projectId = editorCreateRes.body.project.id;

    // Duplicate project name in the same workspace is rejected.
    const dupProjectRes = await request(app)
      .post(`/api/workspaces/${teamWorkspaceId}/projects`)
      .set("Cookie", owner.cookies)
      .send({ name: "Bakery App" });
    expect(dupProjectRes.status).toBe(409);

    // Viewer can list projects and read detail before any blueprint exists.
    const viewerListRes = await request(app)
      .get(`/api/workspaces/${teamWorkspaceId}/projects`)
      .set("Cookie", viewer.cookies);
    expect(viewerListRes.status).toBe(200);
    expect(ListProjectsResponseSchema.safeParse(viewerListRes.body).success).toBe(true);
    expect(viewerListRes.body.projects).toHaveLength(1);

    const detailEmptyRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set("Cookie", viewer.cookies);
    expect(detailEmptyRes.status).toBe(200);
    expect(ProjectDetailResponseSchema.safeParse(detailEmptyRes.body).success).toBe(true);
    expect(detailEmptyRes.body.latestBlueprint).toBeNull();

    // Insert two blueprint versions and verify GET /api/projects/:projectId returns the latest.
    await db.insert(blueprints).values([
      {
        projectId,
        version: 1,
        status: "superseded",
        sourcePrompt: "Build a bakery app v1",
        content: SAMPLE_BLUEPRINT,
        createdBy: editor.userId,
      },
      {
        projectId,
        version: 2,
        status: "draft",
        sourcePrompt: "Build a bakery app v2",
        content: { ...SAMPLE_BLUEPRINT, appName: "Bakery Storefront v2" },
        createdBy: editor.userId,
      },
    ]);

    const detailWithBpRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set("Cookie", viewer.cookies);
    expect(detailWithBpRes.status).toBe(200);
    expect(ProjectDetailResponseSchema.safeParse(detailWithBpRes.body).success).toBe(true);
    expect(detailWithBpRes.body.latestBlueprint?.version).toBe(2);
    expect(detailWithBpRes.body.latestBlueprint?.content.appName).toBe("Bakery Storefront v2");

    // Non-member cannot list or view the project.
    const outsiderListRes = await request(app)
      .get(`/api/workspaces/${teamWorkspaceId}/projects`)
      .set("Cookie", outsider.cookies);
    expect(outsiderListRes.status).toBe(403);

    const outsiderProjectRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set("Cookie", outsider.cookies);
    expect(outsiderProjectRes.status).toBe(403);

    const missingProjectRes = await request(app)
      .get(`/api/projects/${randomUUID()}`)
      .set("Cookie", owner.cookies);
    expect(missingProjectRes.status).toBe(404);
  }, 90_000);

  it("blocks viewer, editor, and non-member from vault, member management, and audit logs", async () => {
    for (const actor of [viewer, editor, outsider]) {
      const listCreds = await request(app)
        .get(`/api/workspaces/${teamWorkspaceId}/credentials`)
        .set("Cookie", actor.cookies);
      expect(listCreds.status).toBe(403);

      const createCred = await request(app)
        .post(`/api/workspaces/${teamWorkspaceId}/credentials`)
        .set("Cookie", actor.cookies)
        .send({ provider: "openai", label: "Key", secret: "sk-blocked-1234" });
      expect(createCred.status).toBe(403);

      const invite = await request(app)
        .post(`/api/workspaces/${teamWorkspaceId}/members`)
        .set("Cookie", actor.cookies)
        .send({ email: "invitee@autobiz.local", role: "viewer" });
      expect(invite.status).toBe(403);

      const changeRole = await request(app)
        .patch(`/api/workspaces/${teamWorkspaceId}/members/${viewerMemberId}`)
        .set("Cookie", actor.cookies)
        .send({ role: "editor" });
      expect(changeRole.status).toBe(403);

      const auditLogsRes = await request(app)
        .get(`/api/workspaces/${teamWorkspaceId}/audit-logs`)
        .set("Cookie", actor.cookies);
      expect(auditLogsRes.status).toBe(403);
    }
  }, 90_000);

  it("allows owner to invite, change roles, guard last owner, remove members, and read audit logs", async () => {
    // Owner cannot demote the last owner.
    const demoteLastOwnerRes = await request(app)
      .patch(`/api/workspaces/${teamWorkspaceId}/members/${ownerMemberId}`)
      .set("Cookie", owner.cookies)
      .send({ role: "editor" });
    expect(demoteLastOwnerRes.status).toBe(400);
    expect(demoteLastOwnerRes.body.error.code).toBe("LAST_OWNER");

    // Owner cannot remove the last owner.
    const removeLastOwnerRes = await request(app)
      .delete(`/api/workspaces/${teamWorkspaceId}/members/${ownerMemberId}`)
      .set("Cookie", owner.cookies);
    expect(removeLastOwnerRes.status).toBe(400);
    expect(removeLastOwnerRes.body.error.code).toBe("LAST_OWNER");

    // Owner invites a new member.
    const inviteEmail = `invitee-${randomUUID().slice(0, 8)}@autobiz.local`;
    const inviteRes = await request(app)
      .post(`/api/workspaces/${teamWorkspaceId}/members`)
      .set("Cookie", owner.cookies)
      .send({ email: inviteEmail, role: "editor" });
    expect(inviteRes.status).toBe(201);
    expect(InviteMemberResponseSchema.safeParse(inviteRes.body).success).toBe(true);
    expect(inviteRes.body.invitation.email).toBe(inviteEmail);
    expect(inviteRes.body.invitation.role).toBe("editor");

    // Owner updates viewer role to editor.
    const promoteRes = await request(app)
      .patch(`/api/workspaces/${teamWorkspaceId}/members/${viewerMemberId}`)
      .set("Cookie", owner.cookies)
      .send({ role: "editor" });
    expect(promoteRes.status).toBe(200);
    expect(UpdateMemberRoleResponseSchema.safeParse(promoteRes.body).success).toBe(true);
    expect(promoteRes.body.member.role).toBe("editor");

    // Owner removes editor member.
    const removeRes = await request(app)
      .delete(`/api/workspaces/${teamWorkspaceId}/members/${editorMemberId}`)
      .set("Cookie", owner.cookies);
    expect(removeRes.status).toBe(200);
    expect(RemoveMemberResponseSchema.safeParse(removeRes.body).success).toBe(true);
    expect(removeRes.body).toEqual({ removed: true, memberId: editorMemberId });

    // Owner reads audit logs and filters by action and limit.
    const allAuditRes = await request(app)
      .get(`/api/workspaces/${teamWorkspaceId}/audit-logs?limit=50`)
      .set("Cookie", owner.cookies);
    expect(allAuditRes.status).toBe(200);
    expect(ListAuditLogsResponseSchema.safeParse(allAuditRes.body).success).toBe(true);

    const actions = allAuditRes.body.logs.map((entry: { action: string }) => entry.action);
    expect(actions).toContain("workspace.created");
    expect(actions).toContain("project.created");
    expect(actions).toContain("member.invited");
    expect(actions).toContain("member.role_changed");
    expect(actions).toContain("member.removed");

    const filteredRes = await request(app)
      .get(`/api/workspaces/${teamWorkspaceId}/audit-logs?limit=1&action=member.role_changed`)
      .set("Cookie", owner.cookies);
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.logs).toHaveLength(1);
    expect(filteredRes.body.logs[0].action).toBe("member.role_changed");
  }, 90_000);

  it("writes denied attempts to the audit log and enforces FR3.1 name limits (FR14.1)", async () => {
    // Viewer tries an owner-only action.
    const deniedRes = await request(app)
      .get(`/api/workspaces/${teamWorkspaceId}/credentials`)
      .set("Cookie", viewer.cookies);
    expect(deniedRes.status).toBe(403);

    const deniedLogs = await request(app)
      .get(`/api/workspaces/${teamWorkspaceId}/audit-logs?action=access.denied&limit=50`)
      .set("Cookie", owner.cookies);
    expect(deniedLogs.status).toBe(200);
    expect(
      deniedLogs.body.logs.some(
        (entry: { actorId: string | null; metadata: Record<string, unknown> }) =>
          entry.actorId === viewer.userId &&
          entry.metadata.requiredRole === "owner" &&
          entry.metadata.actualRole === "viewer",
      ),
    ).toBe(true);

    // Project names must be 3-60 characters.
    for (const name of ["ab", "x".repeat(61)]) {
      const res = await request(app)
        .post(`/api/workspaces/${teamWorkspaceId}/projects`)
        .set("Cookie", owner.cookies)
        .send({ name });
      expect(res.status).toBe(400);
    }
  }, 60_000);
});
