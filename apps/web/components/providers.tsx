"use client";

// Root client providers: theme (dark default), TanStack Query, API client config, and PostHog stub.
import { configureApiClient } from "@autobiz/api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useEffect, type ReactNode } from "react";
import { initPostHog } from "@/lib/posthog";
import { getQueryClient } from "@/lib/query-client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
configureApiClient({ baseUrl: apiUrl });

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
      <QueryClientProvider client={queryClient}>
        <PostHogProviderStub>{children}</PostHogProviderStub>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
