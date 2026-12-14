// Structured Pino logger with automatic secret redaction.
import pino from "pino";
import { pinoHttp } from "pino-http";
import { env } from "../config/env";

const REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers['set-cookie']",
  "*.password",
  "*.secret",
  "*.token",
  "*.apiKey",
  "*.ciphertext",
];

export const logger = pino({
  level: env.NODE_ENV === "test" ? "silent" : env.NODE_ENV === "production" ? "info" : "debug",
  redact: {
    paths: REDACT_PATHS,
    censor: "[REDACTED]",
  },
  transport:
    env.NODE_ENV === "development"
      ? {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "SYS:standard" },
        }
      : undefined,
});

export const httpLogger = pinoHttp({
  logger,
  autoLogging: env.NODE_ENV !== "test",
});
