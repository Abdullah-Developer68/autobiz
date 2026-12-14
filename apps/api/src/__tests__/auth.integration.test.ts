// Integration test for sign-up consent (FR1.6), personal workspace provisioning, and GET /api/me.
import { randomUUID } from "node:crypto";
import {
  ListAuditLogsResponseSchema,
  ListWorkspacesResponseSchema,
  MeResponseSchema,
} from "@autobiz/schemas";
import { eq, inArray } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../app";
import { env } from "../config/env";
import { db, queryClient } from "../db/client";
import { users, workspaces } from "../db/schema/index";

const hasDatabase = Boolean(env.DATABASE_URL);
const describeWithDb = hasDatabase ? describe : describe.skip;

function extractCookies(header: string | string[] | undefined): string[] {
  if (Array.isArray(header)) {
    return header;
  }
  if (typeof header === "string") {
    return [header];
  }
  return [];
}

describeWithDb("Better Auth sign-up consent and personal workspace flow", () => {
  const app = createApp();
  const rejectedEmail = `rejected-${randomUUID()}@autobiz.local`;
  const acceptedEmail = `accepted-${randomUUID()}@autobiz.local`;
  const testPassword = "TestPassword123!";
  const createdUserIds: string[] = [];
  const createdWorkspaceIds: string[] = [];

  afterAll(async () => {
    if (createdWorkspaceIds.length > 0) {
      await db.delete(workspaces).where(inArray(workspaces.id, createdWorkspaceIds));
    }
    if (createdUserIds.length > 0) {
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
    await db.delete(users).where(eq(users.email, rejectedEmail));
    await db.delete(users).where(eq(users.email, acceptedEmail));
    await queryClient.end({ timeout: 5 });
  }, 60_000);

  it("rejects sign-up when termsAccepted is missing or false", async () => {
    const missingRes = await request(app).post("/api/auth/sign-up/email").send({
      name: "No Consent User",
      email: rejectedEmail,
      password: testPassword,
    });

    expect(missingRes.status).toBe(400);
    expect(missingRes.body?.code).toBe("TERMS_NOT_ACCEPTED");

    const falseRes = await request(app).post("/api/auth/sign-up/email").send({
      name: "False Consent User",
      email: rejectedEmail,
      password: testPassword,
      termsAccepted: false,
    });

    expect(falseRes.status).toBe(400);
    expect(falseRes.body?.code).toBe("TERMS_NOT_ACCEPTED");

    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, rejectedEmail))
      .limit(1);
    expect(existingUser).toBeUndefined();
  }, 60_000);

  it("records consent, creates an owner personal workspace, and activates it on sign-up", async () => {
    const clientIp = "203.0.113.42";
    const signUpRes = await request(app)
      .post("/api/auth/sign-up/email")
      .set("X-Forwarded-For", clientIp)
      .send({
        name: "Alice Founder",
        email: acceptedEmail,
        password: testPassword,
        termsAccepted: true,
      });

    expect(signUpRes.status).toBe(200);
    expect(signUpRes.body.user?.email).toBe(acceptedEmail);
    expect(typeof signUpRes.body.user?.id).toBe("string");
    const userId = signUpRes.body.user.id as string;
    createdUserIds.push(userId);

    const cookies = extractCookies(signUpRes.headers["set-cookie"]);
    expect(cookies.length).toBeGreaterThan(0);

    const sessionRes = await request(app).get("/api/auth/get-session").set("Cookie", cookies);
    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body?.user?.id).toBe(userId);

    const meRes = await request(app).get("/api/me").set("Cookie", cookies);
    expect(meRes.status).toBe(200);
    const parsedMe = MeResponseSchema.safeParse(meRes.body);
    expect(parsedMe.success).toBe(true);
    expect(meRes.body.user.id).toBe(userId);
    expect(meRes.body.user.termsAcceptedAt).not.toBeNull();
    expect(meRes.body.user.termsAcceptedIp).toBe(clientIp);
    expect(meRes.body.workspaces).toHaveLength(1);

    const personalWorkspace = meRes.body.workspaces[0];
    createdWorkspaceIds.push(personalWorkspace.id);
    expect(personalWorkspace.name).toBe("Alice's Workspace");
    expect(personalWorkspace.role).toBe("owner");
    expect(meRes.body.activeWorkspaceId).toBe(personalWorkspace.id);

    const workspacesRes = await request(app).get("/api/workspaces").set("Cookie", cookies);
    expect(workspacesRes.status).toBe(200);
    expect(ListWorkspacesResponseSchema.safeParse(workspacesRes.body).success).toBe(true);
    expect(workspacesRes.body.activeWorkspaceId).toBe(personalWorkspace.id);
    expect(workspacesRes.body.workspaces).toHaveLength(1);
    expect(workspacesRes.body.workspaces[0].id).toBe(personalWorkspace.id);

    const auditRes = await request(app)
      .get(`/api/workspaces/${personalWorkspace.id}/audit-logs`)
      .set("Cookie", cookies);
    expect(auditRes.status).toBe(200);
    expect(ListAuditLogsResponseSchema.safeParse(auditRes.body).success).toBe(true);
    expect(
      auditRes.body.logs.some(
        (entry: { action: string; targetId: string | null }) =>
          entry.action === "workspace.created" && entry.targetId === personalWorkspace.id,
      ),
    ).toBe(true);
    // FR1.6: consent is also recorded in the audit trail.
    expect(
      auditRes.body.logs.some(
        (entry: { action: string; targetId: string | null }) =>
          entry.action === "consent.accepted" && entry.targetId === userId,
      ),
    ).toBe(true);
  }, 90_000);

  it("locks the account for 15 minutes after 5 failed sign-ins (FR1.2)", async () => {
    // Uses the account created in the previous test.
    for (let attempt = 1; attempt <= 5; attempt++) {
      const res = await request(app)
        .post("/api/auth/sign-in/email")
        .send({ email: acceptedEmail, password: "WrongPassword999!" });
      expect(res.status).toBe(401);
    }

    // Even the correct password is refused while locked.
    const lockedRes = await request(app)
      .post("/api/auth/sign-in/email")
      .send({ email: acceptedEmail, password: testPassword });
    expect(lockedRes.status).toBe(429);
    expect(lockedRes.body?.code).toBe("ACCOUNT_LOCKED");
  }, 90_000);

  it("resets the failure counter after a successful sign-in", async () => {
    const email = `reset-${randomUUID()}@autobiz.local`;
    const signUpRes = await request(app)
      .post("/api/auth/sign-up/email")
      .send({ name: "Reset User", email, password: testPassword, termsAccepted: true });
    expect(signUpRes.status).toBe(200);
    createdUserIds.push(signUpRes.body.user.id as string);
    const meRes = await request(app)
      .get("/api/me")
      .set("Cookie", extractCookies(signUpRes.headers["set-cookie"]));
    createdWorkspaceIds.push(...meRes.body.workspaces.map((w: { id: string }) => w.id));

    const fail = () =>
      request(app).post("/api/auth/sign-in/email").send({ email, password: "WrongPassword999!" });
    for (let i = 0; i < 4; i++) expect((await fail()).status).toBe(401);
    const okRes = await request(app)
      .post("/api/auth/sign-in/email")
      .send({ email, password: testPassword });
    expect(okRes.status).toBe(200);
    // Counter was cleared, so 4 more failures still do not lock the account.
    for (let i = 0; i < 4; i++) expect((await fail()).status).toBe(401);
    const stillOk = await request(app)
      .post("/api/auth/sign-in/email")
      .send({ email, password: testPassword });
    expect(stillOk.status).toBe(200);
  }, 120_000);
});
