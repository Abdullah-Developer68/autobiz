// Blueprint Zod validation and up-to-2-attempt repair loop (SPEC Section 7, ATC-01).
import { BlueprintSchema } from "@autobiz/schemas";
import type { Blueprint } from "@autobiz/types";
import type { ZodError, ZodIssue } from "zod";
import { AppError } from "../middleware/errors";

export const MAX_BLUEPRINT_REPAIR_ATTEMPTS = 2;

export type BlueprintValidationResult =
  | { valid: true; blueprint: Blueprint }
  | { valid: false; errorSummary: string; issues: ZodIssue[] };

export function formatBlueprintValidationErrors(error: ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join(".") : "(root)";
      return `- ${path}: ${issue.message}`;
    })
    .join("\n");
}

export function validateBlueprintCandidate(candidate: unknown): BlueprintValidationResult {
  const parsed = BlueprintSchema.safeParse(candidate);
  if (parsed.success) {
    return { valid: true, blueprint: parsed.data };
  }

  return {
    valid: false,
    errorSummary: formatBlueprintValidationErrors(parsed.error),
    issues: parsed.error.issues,
  };
}

export type ValidateAndRepairInput = {
  candidate: unknown;
  maxRepairs?: number;
  repairFn: (candidate: unknown, errorSummary: string, attempt: number) => Promise<unknown>;
  onRetry?: (attempt: number, errorSummary: string) => Promise<void> | void;
};

export type ValidateAndRepairOutput = {
  blueprint: Blueprint;
  repairAttempts: number;
};

// Validates a candidate blueprint and runs up to maxRepairs repair passes if Zod rejects it.
export async function validateAndRepairBlueprint(
  input: ValidateAndRepairInput,
): Promise<ValidateAndRepairOutput> {
  const maxRepairs = input.maxRepairs ?? MAX_BLUEPRINT_REPAIR_ATTEMPTS;
  let currentCandidate = input.candidate;

  for (let attempt = 0; attempt <= maxRepairs; attempt += 1) {
    const check = validateBlueprintCandidate(currentCandidate);
    if (check.valid) {
      return {
        blueprint: check.blueprint,
        repairAttempts: attempt,
      };
    }

    if (attempt >= maxRepairs) {
      throw new AppError(
        422,
        "BLUEPRINT_VALIDATION_FAILED",
        `Blueprint failed schema validation after ${maxRepairs} repair attempts`,
        {
          attempts: attempt,
          errors: check.errorSummary,
        },
      );
    }

    const nextAttempt = attempt + 1;
    await input.onRetry?.(nextAttempt, check.errorSummary);
    currentCandidate = await input.repairFn(currentCandidate, check.errorSummary, nextAttempt);
  }

  throw new AppError(422, "BLUEPRINT_VALIDATION_FAILED", "Blueprint failed schema validation");
}
