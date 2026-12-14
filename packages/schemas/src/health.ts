// Health check response schema.
import { z } from "zod";
import { IsoTimestampSchema } from "./common";

export const HealthResponseSchema = z.object({
  status: z.literal("ok"),
  timestamp: IsoTimestampSchema,
  uptimeSeconds: z.number().nonnegative(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
