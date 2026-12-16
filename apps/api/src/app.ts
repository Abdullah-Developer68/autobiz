// Express 5 application factory (exported for supertest and server startup).
import type { HealthResponse } from "@autobiz/types";
import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { auth } from "./lib/auth";
import { httpLogger } from "./lib/logger";
import { errorHandler, notFoundHandler } from "./middleware/errors";
import { authRateLimit, generalRateLimit } from "./middleware/rateLimit";
import { agentRouter } from "./modules/agent/routes";
import { auditRouter } from "./modules/audit/routes";
import { authRouter } from "./modules/auth/routes";
import { blueprintRouter } from "./modules/blueprint/routes";
import { chatRouter } from "./modules/chat/routes";
import { projectRouter } from "./modules/project/routes";
import { telemetryRouter } from "./modules/telemetry/routes";
import { vaultRouter } from "./modules/vault/routes";
import { filesRouter } from "./modules/files/routes";
import { previewProxy } from "./modules/site/proxy";
import { siteRouter } from "./modules/site/routes";
import { workspaceRouter } from "./modules/workspace/routes";

export function createApp(): Express {
  const app = express();

  app.set("trust proxy", 1);

  app.use(httpLogger);
  app.use(helmet());
  app.use(
    cors({
      origin: env.WEB_ORIGIN,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "Last-Event-ID"],
    }),
  );

  // Better Auth must be mounted before express.json() so it can parse raw request bodies.
  const betterAuthHandler = toNodeHandler(auth);
  app.all("/api/auth/*splat", authRateLimit, (req, res, next) => {
    void betterAuthHandler(req, res).catch(next);
  });

  // Preserve raw bytes on QStash job webhooks so Receiver can verify HMAC signatures.
  app.use("/api/internal/jobs/agent-run", express.raw({ type: "*/*", limit: "1mb" }));

  app.use(express.json({ limit: "1mb" }));

  // Public liveness endpoint.
  app.get("/api/health", (_req, res) => {
    const payload: HealthResponse = {
      status: "ok",
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
    res.json(payload);
  });

  app.use("/api", generalRateLimit);
  app.use("/api", authRouter);
  app.use("/api", workspaceRouter);
  app.use("/api", projectRouter);
  app.use("/api", blueprintRouter);
  app.use("/api", chatRouter);
  app.use("/api", agentRouter);
  app.use("/api", filesRouter);
  app.use("/api", siteRouter);
  app.use("/api", vaultRouter);
  app.use("/api", auditRouter);
  app.use("/api", telemetryRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

// Separate app on PREVIEW_PORT that only proxies /preview/:projectId/* to the Daytona sandboxes
export function createPreviewApp(): Express {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(previewProxy);
  app.use((_req, res) => {
    res.status(404).type("text/plain").send("Not found");
  });
  return app;
}
