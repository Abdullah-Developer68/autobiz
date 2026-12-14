// Standard error classes and Express error/not-found/501 middleware.
import type { ApiErrorEnvelope } from "@autobiz/types";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ZodError } from "zod";
import { logger } from "../lib/logger";
import { telemetryService } from "../modules/telemetry/service";

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  const payload: ApiErrorEnvelope = {
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
  res.status(statusCode).json(payload);
}

export function notImplementedHandler(featureName: string): RequestHandler {
  return (_req, res) => {
    sendError(res, 501, "NOT_IMPLEMENTED", `${featureName} is not implemented yet`);
  };
}

export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, 404, "NOT_FOUND", `Route ${req.method} ${req.originalUrl} not found`);
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) reportServerError(err, req);
    sendError(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    sendError(res, 400, "VALIDATION_ERROR", "Request validation failed", err.flatten());
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "type" in err &&
    (err as { type?: string }).type === "entity.parse.failed"
  ) {
    sendError(res, 400, "INVALID_JSON", "Malformed JSON request body");
    return;
  }

  logger.error(
    {
      err,
      method: req.method,
      url: req.originalUrl,
    },
    "Unhandled API error",
  );

  reportServerError(err, req);

  sendError(res, 500, "INTERNAL_SERVER_ERROR", "An unexpected error occurred");
}

// Sends 5xx errors to PostHog error tracking. 4xx errors are expected and never reported.
function reportServerError(err: unknown, req: Request): void {
  const requestId = (req as Request & { id?: unknown }).id;
  telemetryService.captureException(err, {
    ...(req.auth?.user.id ? { distinctId: req.auth.user.id } : {}),
    ...(req.workspaceId ? { workspaceId: req.workspaceId } : {}),
    properties: {
      requestId: requestId === undefined ? undefined : String(requestId),
      method: req.method,
      route: req.route?.path ? `${req.baseUrl}${String(req.route.path)}` : req.path,
    },
  });
}
