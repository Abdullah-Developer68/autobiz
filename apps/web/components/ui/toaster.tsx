// Toast viewport subscribing to the toast domain store with auto-dismiss.
"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { useToastActions, useToasts } from "@/stores/toast";

export function Toaster() {
  const toasts = useToasts();
  const { toastDismissed } = useToastActions();

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) => setTimeout(() => toastDismissed(t.id), 4500));
    return () => {
      for (const timer of timers) {
        clearTimeout(timer);
      }
    };
  }, [toasts, toastDismissed]);

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto flex items-start gap-3 rounded-[14px] border bg-ab-surface px-4 py-3 text-sm text-ab-ink shadow-xl",
            toast.variant === "success" && "border-ab-accent-border",
            toast.variant === "error" && "border-destructive/50",
            toast.variant === "default" && "border-ab-line",
          )}
        >
          {toast.variant === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ab-accent" aria-hidden="true" />
          ) : toast.variant === "error" ? (
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
          ) : (
            <Info className="mt-0.5 size-4 shrink-0 text-ab-info" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-medium leading-snug text-ab-ink">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-ab-muted">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => toastDismissed(toast.id)}
            aria-label="Dismiss notification"
            className="rounded-md p-1 text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
