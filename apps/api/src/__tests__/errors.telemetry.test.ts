// Error middleware reports 5xx errors to telemetry and never 4xx.
import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { AppError, errorHandler } from "../middleware/errors";
import { telemetryService } from "../modules/telemetry/service";

function appThatThrows(error: unknown) {
  const app = express();
  app.get("/api/boom", () => {
    throw error;
  });
  app.use(errorHandler);
  return app;
}

describe("errorHandler telemetry", () => {
  it("captures unexpected errors with route context", async () => {
    const spy = vi.spyOn(telemetryService, "captureException").mockImplementation(() => {});

    const res = await request(appThatThrows(new Error("db down"))).get("/api/boom");

    expect(res.status).toBe(500);
    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0]?.[1]?.properties).toMatchObject({ method: "GET", route: "/api/boom" });
    spy.mockRestore();
  });

  it("does not capture 4xx errors", async () => {
    const spy = vi.spyOn(telemetryService, "captureException").mockImplementation(() => {});

    const res = await request(appThatThrows(new AppError(403, "FORBIDDEN", "No"))).get("/api/boom");

    expect(res.status).toBe(403);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
