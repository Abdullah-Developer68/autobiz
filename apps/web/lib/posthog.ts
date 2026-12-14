// PostHog browser client for the platform UI (EU cloud). Init once, client side only.
import posthog from "posthog-js";

let initialized = false;

// Returns true when PostHog is ready to use; false on the server or without a key.
export function initPostHog(): boolean {
  if (initialized) return true;
  if (typeof window === "undefined") return false;

  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com";
  if (!key) return false;

  posthog.init(key, {
    api_host: host,
    // Pageviews are sent by PostHogPageView on App Router route changes.
    capture_pageview: false,
    capture_pageleave: true,
    capture_exceptions: true,
    disable_session_recording: true,
    respect_dnt: true,
    person_profiles: "identified_only",
  });

  initialized = true;
  return true;
}

export function isPostHogReady(): boolean {
  return initialized;
}

export { posthog };
