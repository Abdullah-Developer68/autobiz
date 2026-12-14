// ATC-01: BlueprintSchema validation and up-to-2-attempt repair behavior (no DB required).
import { BlueprintSchema } from "@autobiz/schemas";
import type { Blueprint } from "@autobiz/types";
import { describe, expect, it, vi } from "vitest";
import {
  MAX_BLUEPRINT_REPAIR_ATTEMPTS,
  validateAndRepairBlueprint,
  validateBlueprintCandidate,
} from "../ai/blueprint-validation";
import { EXAMPLE_BLUEPRINT_SEEDS } from "../db/seed-examples";
import { AppError } from "../middleware/errors";

const VALID_BLUEPRINT: Blueprint = {
  appName: "BakeHouse",
  summary: "Neighborhood bakery storefront with scheduled pickup slots.",
  targetUsers: ["Local customers", "Bakery staff"],
  stack: {
    frontend: "Next.js",
    backend: "Convex",
    auth: "Clerk",
  },
  pages: [
    {
      name: "Menu",
      route: "/",
      purpose: "Browse daily pastries",
      protected: false,
      components: ["ProductGrid"],
    },
  ],
  dataModel: [
    {
      table: "products",
      fields: [{ name: "name", type: "string", required: true }],
      relations: ["hasMany orderItems"],
    },
  ],
  roles: [{ name: "customer", permissions: ["browse_menu", "place_order"] }],
  features: [
    {
      name: "Daily Catalog",
      description: "Live inventory list of daily baked goods.",
      priority: "must",
    },
  ],
  integrations: ["Stripe Checkout"],
  acceptanceCriteria: ["Customers can browse pastries and place pickup orders."],
};

describe("ATC-01: BlueprintSchema and validate/repair step", () => {
  it("accepts a valid blueprint and all 6 seeded example blueprints", () => {
    expect(BlueprintSchema.safeParse(VALID_BLUEPRINT).success).toBe(true);
    expect(EXAMPLE_BLUEPRINT_SEEDS).toHaveLength(6);
    for (const seed of EXAMPLE_BLUEPRINT_SEEDS) {
      const parsed = BlueprintSchema.safeParse(seed.blueprint);
      expect(parsed.success, `Seed ${seed.sourceId} must satisfy BlueprintSchema`).toBe(true);
    }
  });

  it("rejects malformed blueprints (wrong stack, empty required arrays, invalid priority)", () => {
    const wrongStack = {
      ...VALID_BLUEPRINT,
      stack: { frontend: "Next.js", backend: "Express", auth: "Clerk" },
    };
    expect(validateBlueprintCandidate(wrongStack).valid).toBe(false);

    const missingPages = {
      ...VALID_BLUEPRINT,
      pages: [],
    };
    expect(validateBlueprintCandidate(missingPages).valid).toBe(false);

    const invalidPriority = {
      ...VALID_BLUEPRINT,
      features: [
        { name: "Catalog", description: "List items", priority: "urgent" },
      ],
    };
    expect(validateBlueprintCandidate(invalidPriority).valid).toBe(false);
  });

  it("returns immediately with 0 repair attempts for a valid blueprint", async () => {
    const repairFn = vi.fn();
    const onRetry = vi.fn();

    const result = await validateAndRepairBlueprint({
      candidate: VALID_BLUEPRINT,
      repairFn,
      onRetry,
    });

    expect(result.blueprint).toEqual(VALID_BLUEPRINT);
    expect(result.repairAttempts).toBe(0);
    expect(repairFn).not.toHaveBeenCalled();
    expect(onRetry).not.toHaveBeenCalled();
  });

  it("repairs a malformed model output on retry by feeding Zod errors back", async () => {
    const malformed = {
      ...VALID_BLUEPRINT,
      stack: { frontend: "React", backend: "Postgres", auth: "Auth0" },
      pages: [],
    };

    const onRetry = vi.fn();
    const repairFn = vi.fn().mockImplementationOnce(async (_candidate, errorSummary: string) => {
      expect(errorSummary).toContain("stack");
      expect(errorSummary).toContain("pages");
      return VALID_BLUEPRINT;
    });

    const result = await validateAndRepairBlueprint({
      candidate: malformed,
      repairFn,
      onRetry,
    });

    expect(result.blueprint).toEqual(VALID_BLUEPRINT);
    expect(result.repairAttempts).toBe(1);
    expect(repairFn).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledWith(1, expect.stringContaining("stack"));
  });

  it("succeeds on the 2nd repair attempt when the 1st repair is still malformed", async () => {
    const stillBroken = { ...VALID_BLUEPRINT, acceptanceCriteria: [] };
    const repairFn = vi
      .fn()
      .mockResolvedValueOnce(stillBroken)
      .mockResolvedValueOnce(VALID_BLUEPRINT);
    const onRetry = vi.fn();

    const result = await validateAndRepairBlueprint({
      candidate: { appName: "" },
      repairFn,
      onRetry,
    });

    expect(result.blueprint).toEqual(VALID_BLUEPRINT);
    expect(result.repairAttempts).toBe(2);
    expect(repairFn).toHaveBeenCalledTimes(2);
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it("fails cleanly with AppError after 2 unsuccessful repair attempts", async () => {
    const malformed = { appName: "Broken", pages: [] };
    const repairFn = vi.fn().mockResolvedValue(malformed);
    const onRetry = vi.fn();

    let caught: unknown;
    try {
      await validateAndRepairBlueprint({
        candidate: malformed,
        repairFn,
        onRetry,
      });
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(AppError);
    const appErr = caught as AppError;
    expect(appErr.statusCode).toBe(422);
    expect(appErr.code).toBe("BLUEPRINT_VALIDATION_FAILED");
    expect(repairFn).toHaveBeenCalledTimes(MAX_BLUEPRINT_REPAIR_ATTEMPTS);
    expect(onRetry).toHaveBeenCalledTimes(MAX_BLUEPRINT_REPAIR_ATTEMPTS);
  });
});
