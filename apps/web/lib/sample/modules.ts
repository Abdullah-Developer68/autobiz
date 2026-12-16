// Out-of-scope modules (SPEC §1) whose screens run on sample data, plus the toast shown on their writes.
"use client";

import { useCallback } from "react";
import { useToastActions } from "@/stores/toast";

export const SAMPLE_MODULES = {
  sandbox: { number: 3, name: "Daytona sandboxes" },
  healing: { number: 4, name: "Self-healing" },
  email: { number: 5, name: "Email & OTP" },
  preview: { number: 6, name: "Live preview" },
  deploy: { number: 7, name: "BYOA deployment" },
  video: { number: 9, name: "AI video" },
  social: { number: 10, name: "Social publishing" },
  mobile: { number: 11, name: "Mobile app" },
  gate: { number: 12, name: "Deployment gate" },
} as const;

export type SampleModule = keyof typeof SAMPLE_MODULES;

export function moduleToastTitle(module: SampleModule): string {
  const { number, name } = SAMPLE_MODULES[module];
  return `Arrives with Module ${number} (${name})`;
}

// Returns a callback that shows "Arrives with Module N (name)" for a write that has no back end yet.
export function useModuleToast() {
  const { toastPushed } = useToastActions();
  return useCallback(
    (module: SampleModule, description?: string) =>
      toastPushed({ title: moduleToastTitle(module), description }),
    [toastPushed],
  );
}
