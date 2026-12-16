// Publish / Deploy right sheet (ui_deploy): 4 BYOA step cards, domain preview, BYOA note, launch CTA.
"use client";

import { useProject } from "@autobiz/api-client";
import {
  CodeXml,
  Database,
  Globe,
  KeyRound,
  Lock,
  Rocket,
  ShieldCheck,
  Triangle,
  type LucideIcon,
} from "lucide-react";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { StatusPill } from "@/components/ui/status-pill";
import { DEPLOY_DOMAIN, DEPLOY_STEPS } from "@/lib/sample/builder";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import { useBuilderActions, useDeploySheetOpen } from "@/stores/builder";
import { useActiveProjectId } from "@/stores/project";
import type { DeployStepSample } from "@/types/builder";

const STEP_ICON: Record<DeployStepSample["icon"], LucideIcon> = {
  code: CodeXml,
  key: KeyRound,
  database: Database,
  triangle: Triangle,
};

const STEP_STATUS: Record<
  DeployStepSample["status"],
  { label: string; tone: "green" | "blue" | "gray" }
> = {
  passed: { label: "Passed", tone: "green" },
  connected: { label: "Connected", tone: "green" },
  running: { label: "Running", tone: "blue" },
  waiting: { label: "Waiting", tone: "gray" },
};

export function DeploySheet() {
  const open = useDeploySheetOpen();
  const { deploySheetClosed } = useBuilderActions();
  const projectId = useActiveProjectId();
  const projectQuery = useProject(projectId);
  const moduleToast = useModuleToast();

  const projectName = projectQuery.data?.project.name ?? "Crumb & Co.";

  return (
    <Sheet open={open} onOpenChange={(next) => !next && deploySheetClosed()}>
      <SheetContent
        className="max-w-[500px] p-0"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="flex h-full flex-col justify-between p-6">
          <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto pr-0.5">
            <div className="flex flex-col gap-1 pr-10">
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ab-gray">
                PUBLISH · STEP 3 OF 4
              </span>
              <SheetTitle className="text-[20px] font-semibold text-ab-ink">
                Deploy {projectName}
              </SheetTitle>
              <SheetDescription className="text-[13px] text-ab-muted">
                Four quick checks, about 3 minutes. Nothing goes live until you confirm.
              </SheetDescription>
            </div>

            <div className="mt-1 flex flex-col gap-3">
              {DEPLOY_STEPS.map((item) => {
                const Icon = STEP_ICON[item.icon];
                const status = STEP_STATUS[item.status];
                const isRunning = item.status === "running";
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex flex-col gap-2.5 rounded-[14px] border p-4",
                      isRunning
                        ? "border-ab-status-blue/65 bg-ab-status-blue/[0.06]"
                        : "border-ab-line bg-ab-surface",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center text-ab-muted">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[12px] text-ab-gray">Step {item.step}</span>
                          <span className="text-[14px] font-semibold text-ab-ink">
                            {item.title}
                          </span>
                        </div>
                      </div>
                      <StatusPill label={status.label} tone={status.tone} className="shrink-0" />
                    </div>
                    <p className="text-[12.5px] leading-[18px] text-ab-muted">{item.body}</p>
                    {item.progress !== undefined && (
                      <ProgressBar value={item.progress} tone="blue" height={5} className="mt-0.5" />
                    )}
                  </div>
                );
              })}

              <div className="flex flex-col gap-2 rounded-[14px] border border-ab-line bg-ab-surface p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-mono text-[13px] font-medium text-ab-ink">
                    <Globe className="size-4 text-ab-muted" aria-hidden="true" />
                    <span>{DEPLOY_DOMAIN.host}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => moduleToast("deploy")}
                    className="text-[12px] font-medium text-ab-muted transition-colors hover:text-ab-ink"
                  >
                    Add custom domain
                  </button>
                </div>
                <div className="flex items-center gap-2 text-[12px] text-ab-gray">
                  <Lock className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{DEPLOY_DOMAIN.note}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-4 pt-2">
            <div className="flex items-start gap-2.5 rounded-[12px] border border-dashed border-ab-line bg-ab-surface/60 px-3.5 py-3 text-[12px] leading-[17px] text-ab-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ab-gray" aria-hidden="true" />
              <span>
                Bring your own accounts: the app, its data and its users live in your Clerk, Convex
                and Vercel projects.
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={deploySheetClosed}
                className="inline-flex h-[40px] items-center justify-center rounded-full border border-ab-line bg-transparent px-5 text-[14px] font-medium text-ab-ink transition-colors hover:bg-ab-soft"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => moduleToast("deploy")}
                className="inline-flex h-[40px] items-center justify-center gap-2 rounded-full bg-ab-accent px-5 text-[14px] font-semibold text-[#111111] transition-colors hover:bg-ab-accent/90"
              >
                <Rocket className="size-4" aria-hidden="true" />
                <span>Confirm &amp; launch</span>
              </button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
