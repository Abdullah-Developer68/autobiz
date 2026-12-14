// Liveness and error-envelope tests (no database required).
import { ApiErrorEnvelopeSchema, HealthResponseSchema } from "@autobiz/schemas";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app";

const app = createApp();

describe("GET /api/health", () => {
  it("returns 200 with a valid health payload", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    const parsed = HealthResponseSchema.safeParse(res.body);
    expect(parsed.success).toBe(true);
    expect(res.body.status).toBe("ok");
  });

  it("returns the standard error envelope for unknown routes", async () => {
    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    const parsed = ApiErrorEnvelopeSchema.safeParse(res.body);
    expect(parsed.success).toBe(true);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
