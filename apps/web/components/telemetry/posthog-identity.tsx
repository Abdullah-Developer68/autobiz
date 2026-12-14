"use client";

// Ties PostHog to the Better Auth session and the active workspace group.
import { useActiveWorkspaceId } from "@autobiz/stores";
import { useEffect, useRef } from "react";
import { useSession } from "@/lib/auth-client";
import { isPostHogReady, posthog } from "@/lib/posthog";

export function PostHogIdentity() {
  const { data: session, isPending } = useSession();
  const workspaceId = useActiveWorkspaceId();
  const identifiedUserId = useRef<string | null>(null);
  const userId = session?.user.id ?? null;

  // identify after sign-in, reset after sign-out.
  useEffect(() => {
    if (isPending || !isPostHogReady()) return;
    if (userId && identifiedUserId.current !== userId) {
      // Only the opaque id is sent; no email or name (PII stays out of PostHog).
      posthog.identify(userId);
      identifiedUserId.current = userId;
    } else if (!userId && identifiedUserId.current) {
      posthog.reset();
      identifiedUserId.current = null;
    }
  }, [isPending, userId]);

  // Group analytics by workspace.
  useEffect(() => {
    if (!userId || !workspaceId || !isPostHogReady()) return;
    posthog.group("workspace", workspaceId);
  }, [userId, workspaceId]);

  return null;
}
