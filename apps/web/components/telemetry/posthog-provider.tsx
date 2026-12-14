"use client";

// Mounts PostHog once for the whole app: init, pageviews and user/workspace identity.
import { Suspense, type ReactNode } from "react";
import { initPostHog } from "@/lib/posthog";
import { PostHogIdentity } from "./posthog-identity";
import { PostHogPageView } from "./posthog-page-view";

// Runs once when this module loads in the browser; a no-op on the server or without a key.
initPostHog();

export function PostHogProvider({ children }: { children: ReactNode }) {
  return (
    <>
      {/* useSearchParams needs a Suspense boundary in the App Router. */}
      <Suspense fallback={null}>
        <PostHogPageView />
      </Suspense>
      <PostHogIdentity />
      {children}
    </>
  );
}
