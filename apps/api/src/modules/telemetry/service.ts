// Telemetry service placeholder; Module 8 will wire PostHog EU capture and funnel analytics.
import { env } from "../../config/env";

export const telemetryService = {
  isEnabled(): boolean {
    return Boolean(env.POSTHOG_PROJECT_TOKEN) && env.NODE_ENV !== "test";
  },
};
