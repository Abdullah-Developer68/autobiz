// Integration test for Better Auth sign-up -> get-session -> GET /api/me against PostgreSQL.
import { randomUUID } from "node:crypto";
import { ApiErrorEnvelopeSchema, MeResponseSchema } from "@autobiz/schemas";
import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../app";
import { env } from "../config/env";
import { db, queryClient } from "../db/client";
import { users } from "../db/schema/index";

const hasDatabase = Boolean(env.DATABASE_URL);
const describeWithDb = hasDatabase ? describe : describe.skip;

describeWithDb("Better Auth sign-up and session flow", () => {
  const app = createApp();
  const testEmail = `test-${randomUUID()}@autobiz.local`;
  const testPassword = "TestPassword123!";
  let createdUserId: string | null = null;

  afterAll(async () => {
    if (createdUserId) {
      await db.delete(users).where(eq(users.id, createdUserId));
    } else {
      await db.delete(users).where(eq(users.email, testEmail));
    }
    await queryClient.end({ timeout: 5 });
  });

  it("signs up a user, reads the session, calls /api/me, and gets 501 on stub routes", async () => {
    const signUpRes = await request(app).post("/api/auth/sign-up/email").send({
      name: "Foundation Test User",
      email: testEmail,
      password: testPassword,
      termsAcceptedAt: new Date().toISOString(),
      termsAcceptedIp: "127.0.0.1",
    });

    expect(signUpRes.status).toBe(200);
    expect(signUpRes.body.user?.email).toBe(testEmail);
    expect(typeof signUpRes.body.user?.id).toBe("string");
    createdUserId = signUpRes.body.user.id;

    const rawCookies = signUpRes.headers["set-cookie"];
    const cookies = Array.isArray(rawCookies)
      ? rawCookies
      : typeof rawCookies === "string"
        ? [rawCookies]
        : [];
    expect(cookies.length).toBeGreaterThan(0);

    const sessionRes = await request(app).get("/api/auth/get-session").set("Cookie", cookies);

    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body?.user?.id).toBe(createdUserId);
    expect(sessionRes.body?.session?.userId).toBe(createdUserId);

    const meRes = await request(app).get("/api/me").set("Cookie", cookies);

    expect(meRes.status).toBe(200);
    const parsedMe = MeResponseSchema.safeParse(meRes.body);
    expect(parsedMe.success).toBe(true);
    expect(meRes.body.user.id).toBe(createdUserId);
    expect(meRes.body.workspaces).toEqual([]);

    const stubRes = await request(app).get("/api/workspaces").set("Cookie", cookies);

    expect(stubRes.status).toBe(501);
    const parsedErr = ApiErrorEnvelopeSchema.safeParse(stubRes.body);
    expect(parsedErr.success).toBe(true);
    expect(stubRes.body.error.code).toBe("NOT_IMPLEMENTED");
  });
});
