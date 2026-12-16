// Social OAuth connect dialog (ui_oauth): connected account list on the left, OAuth consent on the right.
"use client";

import {
  ArrowLeftRight,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Croissant,
  Loader,
  ShieldCheck,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import { MascotAvatar } from "@/components/ui/avatar";
import { BrandIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { OAUTH_ACCOUNTS } from "@/lib/sample/marketing";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import {
  useMarketingActions,
  useOAuthDialogOpen,
  useOAuthSelectedChannel,
} from "@/stores/marketing";
import type { SocialChannel } from "@/types/marketing";

const TILE_ACCENT: Record<SocialChannel, { bg: string; border: string }> = {
  youtube: { bg: "#2c1212", border: "#8f3737" },
  instagram: { bg: "#301e24", border: "#863f59" },
  tiktok: { bg: "#1d3231", border: "#3a8482" },
  facebook: { bg: "#172538", border: "#2f64a8" },
  bluesky: { bg: "#1a2838", border: "#3668a6" },
  telegram: { bg: "#1d2a30", border: "#396c85" },
  x: { bg: "#242424", border: "#444444" },
  linkedin: { bg: "#172535", border: "#2d6099" },
};

const PERMISSION_ICONS = [Upload, CalendarClock, TrendingUp] as const;

export function OAuthConnectDialog() {
  const open = useOAuthDialogOpen();
  const selectedChannel = useOAuthSelectedChannel();
  const { oauthDialogClosed, oauthChannelSelected } = useMarketingActions();
  const moduleToast = useModuleToast();

  const activeAccount =
    OAUTH_ACCOUNTS.find((a) => a.id === selectedChannel) ?? OAUTH_ACCOUNTS[0]!;
  const activeTile = TILE_ACCENT[activeAccount.id];

  return (
    <Dialog open={open} onOpenChange={(next) => !next && oauthDialogClosed()}>
      <DialogContent
        showClose={false}
        className="grid max-h-[calc(100vh-2rem)] w-[840px] max-w-[calc(100vw-2rem)] grid-cols-1 gap-0 overflow-y-auto rounded-[20px] border border-ab-line bg-ab-bg p-0 md:h-[640px] md:grid-cols-[288px_1fr] md:overflow-hidden"
      >
        <div className="flex flex-col border-b border-ab-line bg-ab-stage p-4 md:border-b-0 md:border-r md:p-5">
          <DialogTitle className="text-[15px] font-semibold text-ab-ink">
            Connected accounts
          </DialogTitle>
          <DialogDescription className="mt-1 text-[12px] leading-[17px] text-ab-gray">
            Bizzy posts only to accounts you connect here.
          </DialogDescription>

          <div className="mt-4 flex flex-col gap-1.5" role="listbox" aria-label="Social accounts">
            {OAUTH_ACCOUNTS.map((account) => {
              const selected = account.id === activeAccount.id;
              const isConnecting = account.status === "connecting";
              const tileStyle = TILE_ACCENT[account.id];

              return (
                <div
                  key={account.id}
                  role="option"
                  aria-selected={selected}
                  tabIndex={0}
                  onClick={() => oauthChannelSelected(account.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      oauthChannelSelected(account.id);
                    }
                  }}
                  style={
                    selected
                      ? { backgroundColor: tileStyle.bg, borderColor: tileStyle.border }
                      : undefined
                  }
                  className={cn(
                    "flex h-[48px] cursor-pointer items-center gap-3 rounded-[10px] border px-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                    selected
                      ? "text-ab-ink"
                      : "border-transparent bg-transparent hover:bg-ab-bg/70",
                  )}
                >
                  <span className="flex size-7 shrink-0 items-center justify-center">
                    <BrandIcon brand={account.id} size={18} title={account.name} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold leading-tight text-ab-ink">
                      {account.name}
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] leading-tight text-ab-gray">
                      {account.handle}
                    </div>
                  </div>
                  {isConnecting ? (
                    <Loader
                      className="size-4 shrink-0 animate-spin text-[#ff5a5a]"
                      aria-label="Connecting"
                    />
                  ) : account.status === "connected" ? (
                    <CheckCircle2
                      className="size-4 shrink-0 text-[#89c491]"
                      aria-label="Connected"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        oauthChannelSelected(account.id);
                      }}
                      className="inline-flex h-[26px] shrink-0 items-center rounded-full border border-ab-line bg-ab-surface px-3 text-[11.5px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
                    >
                      Connect
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative flex flex-col bg-ab-bg px-5 pb-6 pt-6 md:px-10 md:pb-7 md:pt-8">
          <button
            type="button"
            onClick={oauthDialogClosed}
            aria-label="Close"
            className="absolute right-5 top-5 inline-flex size-8 items-center justify-center rounded-full border border-ab-line bg-ab-surface text-ab-muted transition-colors hover:bg-ab-raised hover:text-ab-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>

          <div className="mt-8 flex flex-col items-center">
            <div className="flex items-center gap-4">
              <MascotAvatar mascot="bizzy" size={48} />
              <ArrowLeftRight className="size-4 text-ab-gray" aria-hidden="true" />
              <span
                className="flex size-[48px] items-center justify-center rounded-[14px] border"
                style={{ backgroundColor: activeTile.bg, borderColor: activeTile.border }}
              >
                <BrandIcon brand={activeAccount.id} size={20} title={activeAccount.name} />
              </span>
            </div>

            <h3 className="mt-5 text-center text-[18px] font-semibold tracking-[-0.01em] text-ab-ink">
              {activeAccount.accessTitle}
            </h3>
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-[12px] border border-ab-line bg-ab-surface px-4 py-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#2C241B] text-[#E6A962]">
              <Croissant className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold leading-tight text-ab-ink">
                {activeAccount.channelTitle}
              </div>
              <div className="mt-0.5 truncate text-[11.5px] leading-tight text-ab-gray">
                {activeAccount.channelMeta}
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                moduleToast("social", "Switching OAuth channels arrives with Module 10.")
              }
              className="text-[12px] font-medium text-ab-muted transition-colors hover:text-ab-ink"
            >
              Switch
            </button>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-ab-gray">
              BIZZY WILL BE ABLE TO
            </span>
            <ul className="flex flex-col gap-3">
              {activeAccount.permissions.map((permission, index) => {
                const Icon = PERMISSION_ICONS[index % PERMISSION_ICONS.length]!;
                return (
                  <li key={permission} className="flex items-center gap-2.5 text-[13px] text-ab-body">
                    <Icon className="size-4 shrink-0 text-ab-muted" aria-hidden="true" />
                    <span>{permission}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-[12px] border border-ab-line bg-ab-surface/55 px-4 py-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ab-gray" aria-hidden="true" />
            <p className="text-[12px] leading-[18px] text-ab-gray">
              Secure OAuth sign-in with {activeAccount.providerName}. AutoBiz never sees your
              password, keeps the access token encrypted, and you can disconnect anytime in Settings.
            </p>
          </div>

          <div className="mt-auto flex items-center justify-end gap-2.5 pt-6">
            <Button
              variant="outline"
              onClick={oauthDialogClosed}
              className="h-[38px] px-4 text-[13px]"
            >
              Cancel
            </Button>
            <Button
              variant="white"
              onClick={() =>
                moduleToast(
                  "social",
                  `Connecting ${activeAccount.name} OAuth arrives with Module 10.`,
                )
              }
              className="h-[38px] px-5 text-[13px]"
            >
              <ArrowRight className="size-3.5" aria-hidden="true" />
              <span>Allow &amp; connect</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
