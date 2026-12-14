"use client";

// Root client providers: theme (dark default), TanStack Query, API client config, and PostHog.
import { configureApiClient } from "@autobiz/api-client";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { type ReactNode } from "react";
import { PostHogProvider } from "@/components/telemetry";
import { getQueryClient } from "@/lib/query-client";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
configureApiClient({ baseUrl: apiUrl });

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <QueryClientProvider client={queryClient}>
        <PostHogProvider>{children}</PostHogProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
