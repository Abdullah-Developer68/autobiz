// Zod validation middleware for request body, params, and query.
import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "./errors";

type ValidationSchemas = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.params) {
        const parsedParams = schemas.params.safeParse(req.params);
        if (!parsedParams.success) {
          throw new AppError(
            400,
            "VALIDATION_ERROR",
            "Invalid route parameters",
            parsedParams.error.flatten(),
          );
        }
        req.params = parsedParams.data as Request["params"];
      }

      if (schemas.query) {
        const parsedQuery = schemas.query.safeParse(req.query);
        if (!parsedQuery.success) {
          throw new AppError(
            400,
            "VALIDATION_ERROR",
            "Invalid query parameters",
            parsedQuery.error.flatten(),
          );
        }
        // Express 5 defines req.query as a getter; attach parsed values cleanly when writable.
        Object.defineProperty(req, "query", {
          value: parsedQuery.data,
          writable: true,
          configurable: true,
        });
      }

      if (schemas.body) {
        const parsedBody = schemas.body.safeParse(req.body);
        if (!parsedBody.success) {
          throw new AppError(
            400,
            "VALIDATION_ERROR",
            "Invalid request body",
            parsedBody.error.flatten(),
          );
        }
        req.body = parsedBody.data;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
