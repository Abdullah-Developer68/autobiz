// Reverse proxy from /preview/:projectId/* to the project's Daytona sandbox (HTTP + HMR websocket).
// Adds Daytona's skip-warning header so the iframe shows the site, and only lets WEB_ORIGIN frame it.
import type { IncomingMessage } from "node:http";
import type { NextFunction, Request, Response } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { env } from "../../config/env";
import { logger } from "../../lib/logger";
import { siteService } from "./service";

const PREVIEW_PATH = /^\/preview\/([0-9a-f-]{36})(?:\/|$)/i;

function projectIdOf(url: string | undefined): string | null {
  return url?.match(PREVIEW_PATH)?.[1] ?? null;
}

function notRunningPage(): string {
  return `<!doctype html><html><body style="margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;background:#141414;color:#a3a3a3;font:14px system-ui">The preview is not running. Open the project in AutoBiz to start it.</body></html>`;
}

const proxy = createProxyMiddleware<IncomingMessage>({
  pathFilter: (path) => PREVIEW_PATH.test(path),
  router: async (req) => {
    const target = await siteService.previewTarget(projectIdOf(req.url) ?? "");
    if (!target) throw new Error("Preview is not running");
    return target;
  },
  changeOrigin: true,
  ws: true,
  secure: true,
  headers: { "X-Daytona-Skip-Preview-Warning": "true" },
  on: {
    proxyReq: (proxyReq) => {
      // Next dev only serves dev assets to its own origin
      proxyReq.removeHeader("origin");
      proxyReq.removeHeader("cookie");
    },
    proxyReqWs: (proxyReq) => {
      proxyReq.removeHeader("origin");
      proxyReq.removeHeader("cookie");
    },
    proxyRes: (proxyRes) => {
      delete proxyRes.headers["x-frame-options"];
      delete proxyRes.headers["set-cookie"];
      proxyRes.headers["content-security-policy"] = `frame-ancestors ${env.WEB_ORIGIN}`;
    },
    error: (err, _req, res) => {
      logger.warn({ err: err.message }, "Preview proxy error");
      if ("writeHead" in res && !res.headersSent) {
        res.writeHead(502, { "Content-Type": "text/html; charset=utf-8" });
        res.end(notRunningPage());
      } else if ("destroy" in res) {
        res.destroy();
      }
    },
  },
});

// Express entry: answers 503 with a small page when the sandbox is not running
export async function previewProxy(req: Request, res: Response, next: NextFunction): Promise<void> {
  const projectId = projectIdOf(req.originalUrl);
  if (!projectId) {
    next();
    return;
  }
  try {
    const target = await siteService.previewTarget(projectId);
    if (!target) {
      res.status(503).type("html").send(notRunningPage());
      return;
    }
    await proxy(req, res, next);
  } catch (err) {
    next(err);
  }
}

// HMR websocket upgrades bypass Express, so the HTTP server forwards them here
export const previewUpgrade = proxy.upgrade;
