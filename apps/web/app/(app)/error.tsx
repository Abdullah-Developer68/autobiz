// Authenticated area error boundary preserving the app shell.
"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppAreaError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-[20px] border border-ab-line bg-ab-surface p-8">
        <div className="flex size-11 items-center justify-center rounded-full bg-destructive/15 text-destructive">
          <AlertTriangle className="size-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-ab-ink">Unable to load view</h2>
          <p className="text-sm text-ab-muted">
            {error.message || "Something went wrong while fetching workspace data."}
          </p>
        </div>
        <Button onClick={reset}>
          <RotateCcw className="size-4" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      </div>
    </div>
  );
}
