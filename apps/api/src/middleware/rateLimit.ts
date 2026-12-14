// Upstash sliding-window rate limiters per SPEC Section 8 (disabled in test env).
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { env } from "../config/env";
import { logger } from "../lib/logger";
import { sendError } from "./errors";

type LimiterKind = "auth" | "runs" | "general";

let redisClient: Redis | null = null;
const limiters: Partial<Record<LimiterKind, Ratelimit>> = {};

function getLimiter(kind: LimiterKind): Ratelimit | null {
  if (env.NODE_ENV === "test") {
    return null;
  }

  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }

  if (!redisClient) {
    redisClient = new Redis({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
    });
  }

  if (!limiters[kind]) {
    if (kind === "auth") {
      limiters.auth = new Ratelimit({
        redis: redisClient,
        limiter: Ratelimit.slidingWindow(10, "1 m"),
        prefix: "autobiz:rl:auth",
      });
    } else if (kind === "runs") {
      limiters.runs = new Ratelimit({
        redis: redisClient,
        limiter: Ratelimit.slidingWindow(20, "1 h"),
        prefix: "autobiz:rl:runs",
      });
    } else {
      limiters.general = new Ratelimit({
        redis: redisClient,
        limiter: Ratelimit.slidingWindow(120, "1 m"),
        prefix: "autobiz:rl:general",
      });
    }
  }

  return limiters[kind] ?? null;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0]?.trim() || req.ip || "unknown";
  }
  return req.ip || "unknown";
}

function createRateLimitMiddleware(
  kind: LimiterKind,
  keyFn: (req: Request) => string,
): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const limiter = getLimiter(kind);
    if (!limiter) {
      next();
      return;
    }

    try {
      const identifier = keyFn(req);
      const { success, limit, remaining, reset } = await limiter.limit(identifier);

      res.setHeader("X-RateLimit-Limit", String(limit));
      res.setHeader("X-RateLimit-Remaining", String(remaining));
      res.setHeader("X-RateLimit-Reset", String(reset));

      if (!success) {
        sendError(res, 429, "RATE_LIMITED", "Too many requests. Please try again shortly.");
        return;
      }

      next();
    } catch (err) {
      // Fail open if Upstash Redis is temporarily unreachable so core traffic stays available.
      logger.warn({ err, kind }, "Rate limiter error; failing open");
      next();
    }
  };
}

export const authRateLimit: RequestHandler = createRateLimitMiddleware("auth", (req) =>
  getClientIp(req),
);

export const runsRateLimit: RequestHandler = createRateLimitMiddleware(
  "runs",
  (req) => req.auth?.user.id ?? getClientIp(req),
);

export const generalRateLimit: RequestHandler = createRateLimitMiddleware(
  "general",
  (req) => req.auth?.user.id ?? getClientIp(req),
);
