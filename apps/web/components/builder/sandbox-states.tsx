// Sandbox state cards (ui_sandbox): building, self-healing, suspended and needs-attention.
// The grid is sample data; the single card is reused for the real "not started" preview.
"use client";

import {
  CircleCheck,
  Hammer,
  History,
  Loader,
  Moon,
  Power,
  TriangleAlert,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatusPill } from "@/components/ui/status-pill";
import { SANDBOX_HOST, SANDBOX_STATES } from "@/lib/sample/builder";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import type { SandboxStateKind, SandboxStateSample } from "@/types/builder";

const KIND_STYLE: Record<
  SandboxStateKind,
  {
    label: string;
    tone: "blue" | "orange" | "gray" | "pink";
    Icon: LucideIcon;
    ring: string;
    text: string;
  }
> = {
  building: {
    label: "Building",
    tone: "blue",
    Icon: Hammer,
    ring: "border-ab-status-blue/40 bg-ab-status-blue/10",
    text: "text-ab-status-blue",
  },
  "self-healing": {
    label: "Self-healing",
    tone: "orange",
    Icon: Wrench,
    ring: "border-ab-status-orange/40 bg-ab-status-orange/10",
    text: "text-ab-status-orange",
  },
  suspended: {
    label: "Suspended",
    tone: "gray",
    Icon: Moon,
    ring: "border-ab-ring bg-ab-soft",
    text: "text-ab-muted",
  },
  "needs-attention": {
    label: "Needs attention",
    tone: "pink",
    Icon: TriangleAlert,
    ring: "border-ab-status-pink/40 bg-ab-status-pink/10",
    text: "text-ab-status-pink",
  },
};

export function SandboxStateCard({
  state,
  host = SANDBOX_HOST,
  label,
  actions,
  className,
}: {
  state: SandboxStateSample;
  host?: string;
  label?: string;
  actions?: ReactNode;
  className?: string;
}) {
  const style = KIND_STYLE[state.kind];
  const Icon = style.Icon;
  return (
    <div
      className={cn(
        "flex min-h-0 flex-col gap-3 rounded-[16px] border border-ab-line bg-ab-surface p-4",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <StatusPill label={label ?? style.label} tone={style.tone} className="text-[12px]" />
        <span className="truncate font-mono text-[12px] text-ab-gray">{host}</span>
      </div>
      <span
        className={cn(
          "flex size-10 items-center justify-center rounded-full border",
          style.ring,
          style.text,
        )}
      >
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-2.5 pt-1.5">
        <h3 className="text-[16px] font-semibold text-ab-ink">{state.title}</h3>
        <p className="text-[13px] leading-[19px] text-ab-muted">{state.body}</p>
      </div>
      {state.progress !== undefined && (
        <ProgressBar
          value={state.progress}
          tone={style.tone === "blue" ? "blue" : "orange"}
          height={5}
          className="mt-1.5"
        />
      )}
      {state.steps && (
        <ul className="flex flex-col gap-2.5 pt-0.5">
          {state.steps.map((step) => (
            <li key={step.label} className="flex items-center gap-2.5 text-[13px]">
              {step.state === "done" ? (
                <CircleCheck className="size-3.5 text-ab-gray" aria-hidden="true" />
              ) : (
                <Loader
                  className={cn("size-3.5 animate-spin [animation-duration:2s]", style.text)}
                  aria-hidden="true"
                />
              )}
              <span className={step.state === "done" ? "text-ab-muted" : "text-ab-ink"}>
                {step.label}
              </span>
            </li>
          ))}
        </ul>
      )}
      {actions && <div className="flex items-center gap-2 pt-1">{actions}</div>}
    </div>
  );
}

// White pill and outline pill used on the state cards
export function StateCardButton({
  icon,
  children,
  variant = "white",
  onClick,
  disabled = false,
}: {
  icon?: ReactNode;
  children: ReactNode;
  variant?: "white" | "outline";
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-[34px] items-center gap-2 rounded-full px-3.5 text-[14px] font-medium transition-colors [&_svg]:size-[15px] disabled:cursor-not-allowed disabled:opacity-50",
        variant === "white"
          ? "bg-white text-[#111] hover:bg-white/90 disabled:hover:bg-white"
          : "border border-ab-line text-ab-ink hover:bg-ab-soft disabled:hover:bg-transparent",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export function SandboxStatesGrid() {
  const moduleToast = useModuleToast();
  const actionsFor = (kind: SandboxStateKind) => {
    if (kind === "suspended")
      return (
        <StateCardButton icon={<Power aria-hidden="true" />} onClick={() => moduleToast("sandbox")}>
          Wake up preview
        </StateCardButton>
      );
    if (kind === "needs-attention")
      return (
        <>
          <StateCardButton
            icon={<History aria-hidden="true" />}
            onClick={() => moduleToast("healing")}
          >
            Restore v14
          </StateCardButton>
          <StateCardButton variant="outline" onClick={() => moduleToast("healing")}>
            Ask Byte
          </StateCardButton>
        </>
      );
    return undefined;
  };

  return (
    <div className="flex h-full min-h-[640px] flex-col gap-3 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-[17px] font-semibold text-ab-ink">
          What the preview shows in each sandbox state
        </h2>
        <p className="text-[13px] text-ab-muted">
          Founders never see terminal output or stack traces, only these four states.
        </p>
      </div>
      <div className="grid flex-1 grid-cols-1 gap-3.5 @min-[640px]:grid-cols-2 @min-[640px]:grid-rows-2">
        {SANDBOX_STATES.map((state) => (
          <SandboxStateCard key={state.kind} state={state} actions={actionsFor(state.kind)} />
        ))}
      </div>
    </div>
  );
}
