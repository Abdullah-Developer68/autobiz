// HTTP server entry point for the AutoBiz API.
import { createApp } from "./app";
import { env } from "./config/env";
import { queryClient } from "./db/client";
import { logger } from "./lib/logger";
import { telemetryService } from "./modules/telemetry/service";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV, webOrigin: env.WEB_ORIGIN },
    "AutoBiz API server started",
  );
});

async function shutdown(signal: string) {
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
