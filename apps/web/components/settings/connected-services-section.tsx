// Connected services cards (Clerk, Convex, Vercel, OpenRouter) and Social accounts strip (sample).
"use client";

import { Database, KeyRound, Plus, Sparkles, Triangle } from "lucide-react";
import { BrandIcon } from "@/components/ui/brand-icons";
import { StatusPill } from "@/components/ui/status-pill";
import { useModuleToast } from "@/lib/sample/modules";
import { SETTINGS_SAMPLE } from "@/lib/sample/settings";
import type { ConnectedServiceIcon } from "@/types/settings";

function ServiceIcon({ icon }: { icon: ConnectedServiceIcon }) {
  switch (icon) {
    case "key":
      return <KeyRound className="size-4 text-ab-ink" aria-hidden="true" />;
    case "database":
      return <Database className="size-4 text-ab-ink" aria-hidden="true" />;
    case "triangle":
      return <Triangle className="size-4 text-ab-ink" aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className="size-4 text-ab-ink" aria-hidden="true" />;
  }
}

export function ConnectedServicesSection() {
  const moduleToast = useModuleToast();
  const remainingSocialCount =
    SETTINGS_SAMPLE.socialTotalCount - SETTINGS_SAMPLE.socialAccounts.length;

  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex w-full flex-col gap-[4px]">
        <h1 className="text-[20px] font-semibold leading-normal text-ab-ink">
          Connected services
        </h1>
        <p className="text-[13px] leading-normal text-ab-muted">
          Accounts AutoBiz uses to deploy your apps and post for you. Tokens are encrypted and never
          shown again.
        </p>
      </div>

      <div className="grid w-full grid-cols-1 gap-[10px] md:grid-cols-2">
        {SETTINGS_SAMPLE.connectedServices.map((service) => (
          <div
            key={service.id}
            className="flex flex-col gap-[10px] rounded-[14px] border border-ab-line bg-ab-surface p-[12px] 2xl:p-[14px]"
          >
            <div className="flex w-full items-center gap-[8px]">
              <span className="flex size-[32px] shrink-0 items-center justify-center rounded-[10px] border border-ab-line bg-ab-soft">
                <ServiceIcon icon={service.icon} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-[1px]">
                <span className="truncate text-[13px] font-semibold text-ab-ink">
                  {service.name}
                </span>
                <span className="truncate text-[11px] text-ab-gray">{service.description}</span>
              </div>
              <StatusPill label={service.status} tone="green" />
            </div>

            <div className="flex w-full items-center gap-[5px]">
              <span className="truncate font-mono text-[10.5px] text-ab-body">{service.account}</span>
              <span className="shrink-0 whitespace-nowrap text-[10.5px] text-ab-gray">
                · {service.meta}
              </span>
              <span className="flex-1" />
              <button
                type="button"
                onClick={() =>
                  moduleToast(
                    "deploy",
                    `Disconnecting ${service.name} arrives with BYOA deployment.`,
                  )
                }
                className="shrink-0 text-[11px] font-medium text-ab-danger-pink hover:underline"
              >
                Disconnect
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex w-full flex-col gap-[10px] rounded-[14px] border border-ab-line bg-ab-surface p-[14px]">
        <div className="flex w-full items-center justify-between gap-[10px]">
          <h2 className="text-[14px] font-semibold text-ab-ink">Social accounts</h2>
          <span className="text-[12px] text-ab-muted">
            {SETTINGS_SAMPLE.socialAccounts.length} of {SETTINGS_SAMPLE.socialTotalCount} connected
          </span>
        </div>

        <div className="flex w-full flex-wrap items-center gap-[6px]">
          {SETTINGS_SAMPLE.socialAccounts.map((account) => (
            <button
              key={account.brand}
              type="button"
              onClick={() =>
                moduleToast("social", `Managing ${account.label} arrives with Social publishing.`)
              }
              className="inline-flex h-[30px] shrink-0 items-center gap-[5px] rounded-full border border-ab-line bg-ab-soft px-[9px] text-[11px] font-medium text-ab-body transition-colors hover:border-ab-border-strong hover:text-ab-ink"
            >
              <BrandIcon brand={account.brand} size={15} />
              <span>{account.label}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => moduleToast("social", "Connecting social channels arrives in Module 10.")}
            className="inline-flex h-[30px] shrink-0 items-center gap-[5px] rounded-full border border-dashed border-ab-ring px-[9px] text-[11px] font-medium text-ab-gray transition-colors hover:border-ab-border-strong hover:text-ab-ink"
          >
            <Plus className="size-[13px]" aria-hidden="true" />
            <span>Connect {remainingSocialCount} more</span>
          </button>
        </div>
      </div>
    </div>
  );
}
