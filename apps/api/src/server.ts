// HTTP server entry point for the AutoBiz API.
import { createApp, createPreviewApp } from "./app";
import { env } from "./config/env";
import { queryClient } from "./db/client";
import { logger } from "./lib/logger";
import { previewUpgrade } from "./modules/site/proxy";
import { telemetryService } from "./modules/telemetry/service";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV, webOrigin: env.WEB_ORIGIN },
    "AutoBiz API server started",
  );
});

// Generated sites (and their HMR websocket) are served from their own port / origin
const previewServer = createPreviewApp().listen(env.PREVIEW_PORT, () => {
  logger.info({ port: env.PREVIEW_PORT }, "Preview proxy started");
});
previewServer.on("upgrade", previewUpgrade);

async function shutdown(signal: string) {
  previewServer.close();
  logger.info({ signal }, "Shutting down API server");
  server.close(async () => {
    try {
      // Flush queued PostHog events before the process exits.
      await telemetryService.shutdown();
      await queryClient.end({ timeout: 5 });
    } finally {
      process.exit(0);
    }
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
