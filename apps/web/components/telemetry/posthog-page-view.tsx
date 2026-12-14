"use client";

// Sends a $pageview each time the App Router path or query string changes.
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { isPostHogReady, posthog } from "@/lib/posthog";

export function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  useEffect(() => {
    if (!pathname || !isPostHogReady()) return;
    const url = `${window.location.origin}${pathname}${query ? `?${query}` : ""}`;
    posthog.capture("$pageview", { $current_url: url });
  }, [pathname, query]);

  return null;
}
