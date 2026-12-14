// Global error boundary with recovery action.
"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ab-bg px-6 text-center text-ab-ink">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-[20px] border border-ab-line bg-ab-surface p-8">
        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="text-sm text-ab-muted">
            {error.message || "An unexpected error occurred while rendering this view."}
          </p>
        </div>
        <Button onClick={reset} className="mt-1">
          <RotateCcw className="size-4" aria-hidden="true" />
          <span>Try again</span>
        </Button>
      </div>
    </div>
  );
}
