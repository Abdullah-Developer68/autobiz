// Mobile device mode (ui_mobilepreview): device bar with model switcher and tools, then the
// sample storefront inside a phone frame.
"use client";

import {
  ArrowRight,
  BatteryFull,
  Link2,
  Menu,
  QrCode,
  RefreshCw,
  RotateCcwSquare,
  ShoppingBag,
  Signal,
  Smartphone,
  Wifi,
} from "lucide-react";
import Image from "next/image";
import { Tooltip } from "@/components/ui/tooltip";
import { DEVICE_MODELS, MOBILE_STOREFRONT, STOREFRONT } from "@/lib/sample/builder";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import { useBuilderActions, useDeviceModel } from "@/stores/builder";

export function MobilePreview() {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center gap-[10px] overflow-y-auto bg-ab-stage p-4">
      <DeviceBar />
      <PhoneFrame />
    </div>
  );
}

function DeviceBar() {
  const deviceModel = useDeviceModel();
  const { deviceModelSelected, previewReloaded } = useBuilderActions();
  const moduleToast = useModuleToast();
  const model = DEVICE_MODELS.find((m) => m.id === deviceModel) ?? DEVICE_MODELS[0];

  const tools = [
    { label: "Rotate", Icon: RotateCcwSquare, onClick: () => moduleToast("preview") },
    { label: "Reload", Icon: RefreshCw, onClick: previewReloaded },
    { label: "Copy preview link", Icon: Link2, onClick: () => moduleToast("preview") },
    { label: "Open on your phone", Icon: QrCode, onClick: () => moduleToast("preview") },
  ];

  return (
    <div className="flex w-full shrink-0 flex-wrap items-center justify-center gap-1.5 @min-[820px]:gap-2.5">
      <div className="flex h-8 items-center gap-1.5 rounded-full border border-ab-line bg-ab-surface px-2.5 @min-[820px]:gap-2 @min-[820px]:px-3">
        <Smartphone className="size-[14px] text-ab-ink" aria-hidden="true" />
        <span className="whitespace-nowrap text-[12px] font-semibold text-ab-ink @min-[820px]:text-[13px]">
          {model.label}
        </span>
        <span className="whitespace-nowrap text-[11.5px] text-ab-gray @min-[820px]:text-[13px]">
          {model.size} · 100%
        </span>
        <span className="flex items-center gap-1 pl-0.5 text-[11.5px] font-medium text-ab-success @min-[820px]:text-[12px]">
          <span className="size-1.5 rounded-full bg-ab-success" />
          Online
        </span>
      </div>
      <div
        role="radiogroup"
        aria-label="Device"
        className="flex h-8 items-center gap-0.5 rounded-full border border-ab-line p-0.5"
      >
        {DEVICE_MODELS.map((m) => {
          const selected = m.id === deviceModel;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => deviceModelSelected(m.id)}
              className={cn(
                "flex h-full items-center whitespace-nowrap rounded-full border px-2 text-[12px] font-medium transition-colors @min-[820px]:px-3 @min-[820px]:text-[13px]",
                selected
                  ? "border-ab-ring bg-ab-soft text-ab-ink"
                  : "border-transparent text-ab-muted hover:text-ab-ink",
              )}
            >
              {m.label}
            </button>
          );
        })}
      </div>
      <div className="flex h-8 items-center gap-0.5 rounded-full border border-ab-line bg-ab-surface px-0.5">
        {tools.map(({ label, Icon, onClick }) => (
          <Tooltip key={label} content={label}>
            <button
              type="button"
              aria-label={label}
              onClick={onClick}
              className="flex size-7 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
            >
              <Icon className="size-[14px]" aria-hidden="true" />
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

function PhoneFrame() {
  const m = MOBILE_STOREFRONT;
  return (
    <div className="relative flex h-[808px] w-full max-w-[398px] shrink-0 flex-col overflow-hidden rounded-[48px] border-8 border-ab-ring bg-ab-stage sm:rounded-[60px]">
      <div className="relative flex h-[46px] shrink-0 items-center justify-between px-[22px] pt-1.5">
        <span className="text-[13px] font-semibold text-ab-ink">9:41</span>
        <span className="absolute left-1/2 top-2 h-[26px] w-24 -translate-x-1/2 rounded-full bg-black" />
        <span className="flex items-center gap-1.5 text-ab-ink">
          <Signal className="size-3" aria-hidden="true" />
          <Wifi className="size-3" aria-hidden="true" />
          <BatteryFull className="size-3.5" aria-hidden="true" />
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 px-3.5 pt-[3px]">
        <div className="flex items-center">
          <span className="flex-1 text-[16px] font-bold tracking-[-0.3px] text-ab-ink">
            {STOREFRONT.name}
          </span>
          <span className="flex gap-1.5">
            <span className="flex size-9 items-center justify-center rounded-full border border-ab-ring text-ab-ink">
              <ShoppingBag className="size-4" aria-hidden="true" />
            </span>
            <span className="flex size-9 items-center justify-center rounded-full border border-ab-ring text-ab-ink">
              <Menu className="size-4" aria-hidden="true" />
            </span>
          </span>
        </div>

        <div className="relative mt-1 h-[200px] w-full overflow-hidden rounded-[16px] border border-ab-line">
          <Image src={STOREFRONT.heroImage} alt="" fill sizes="360px" className="object-cover" />
        </div>

        <span className="flex h-6 w-fit items-center gap-1.5 rounded-full border border-ab-line bg-ab-surface px-2.5">
          <span className="size-1.5 rounded-full bg-ab-accent" />
          <span className="text-[11px] font-medium text-ab-body">{m.eyebrow}</span>
        </span>
        <h1 className="-mt-0.5 text-[26px] font-bold leading-[30px] tracking-[-0.8px] text-ab-ink">
          {m.headline}
        </h1>
        <p className="text-[13px] text-ab-muted">{m.subtext}</p>
        <span className="flex h-[47px] w-full items-center justify-center gap-2 rounded-full bg-ab-accent text-[14px] font-semibold text-[#0F1A11]">
          {m.cta}
          <ArrowRight className="size-[15px]" aria-hidden="true" />
        </span>
        <div className="flex gap-[7px]">
          {m.stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-1 flex-col gap-0.5 rounded-[12px] border border-ab-line bg-ab-surface px-3 py-2"
            >
              <span className="text-[16px] font-bold text-ab-ink">{stat.value}</span>
              <span className="text-[10px] text-ab-muted">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-2.5 bottom-10 flex h-[57px] items-center rounded-full border border-ab-line bg-[#1B1B1B] pl-4 pr-[7px] shadow-[0_10px_24px_#00000080]">
        <span className="flex-1 text-[14px] font-semibold text-ab-ink">{m.cart.summary}</span>
        <span className="flex h-[39px] items-center gap-1.5 rounded-full bg-white px-3.5 text-[14px] font-semibold text-[#111]">
          <ArrowRight className="size-[15px]" aria-hidden="true" />
          {m.cart.action}
        </span>
      </div>
    </div>
  );
}
