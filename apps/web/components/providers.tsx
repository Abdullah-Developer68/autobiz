"use client";

// Root client providers: theme (dark default), TanStack Query, API client config, and PostHog stub.
import { configureApiClient } from "@autobiz/api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useEffect, useState, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { initPostHog } from "@/lib/posthog";
import { getQueryClient } from "@/lib/query-client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
configureApiClient({ baseUrl: apiUrl });

// Starts MSW browser worker only in local dev when NEXT_PUBLIC_API_MOCKS=1.
function DevMockGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(
    () => !(process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_API_MOCKS === "1"),
  );

  useEffect(() => {
    if (
      process.env.NODE_ENV !== "development" ||
      process.env.NEXT_PUBLIC_API_MOCKS !== "1" ||
      typeof window === "undefined"
    ) {
      return;
    }

    let active = true;
    void import("@/mocks/browser")
      .then((mod) => mod.startMockWorker())
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ab-bg text-sm text-ab-muted">
        Starting local mock API...
      </div>
    );
  }

  return <>{children}</>;
}

function PostHogProviderStub({ children }: { children: ReactNode }) {
  useEffect(() => {
    initPostHog();
  }, []);

  return <>{children}</>;
}

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <DevMockGate>
        <QueryClientProvider client={queryClient}>
          <PostHogProviderStub>
            {children}
            <Toaster />
          </PostHogProviderStub>
        </QueryClientProvider>
      </DevMockGate>
    </ThemeProvider>
  );
}
