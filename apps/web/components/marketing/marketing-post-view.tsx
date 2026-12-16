// Post & Upload Ad screen (ui_post) with OAuth connect dialog trigger (ui_oauth).
"use client";

import {
  Calendar,
  Check,
  ChevronRight,
  Croissant,
  Send,
  Sparkles,
  Upload,
  Volume2,
  Zap,
} from "lucide-react";
import Image from "next/image";
import { Breadcrumb, TopBar } from "@/components/layout";
import { MascotAvatar } from "@/components/ui/avatar";
import { BrandIcon } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  CREATED_VIDEO_ADS,
  DEFAULT_POST_COPY,
  TARGET_SOCIAL_ACCOUNTS,
} from "@/lib/sample/marketing";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import {
  useMarketingActions,
  usePostCaption,
  usePostCreativeId,
  usePostCta,
  usePostHashtags,
  usePostMediaMode,
  usePostPreviewChannel,
  usePostProjectId,
  usePostScheduleMode,
  usePostSelectedAccounts,
  usePostTitle,
  usePostUrl,
} from "@/stores/marketing";
import type { PostMediaMode, PublishScheduleMode } from "@/types/marketing";
import { MarketingProjectSelect, useMarketingBasePath } from "./marketing-shared";
import { OAuthConnectDialog } from "./oauth-connect-dialog";

const MEDIA_MODES: ReadonlyArray<{ value: PostMediaMode; label: string }> = [
  { value: "video", label: "Upload Video Ad" },
  { value: "image", label: "Image / Post" },
  { value: "campaign", label: "AI Auto-Campaign" },
];

const SCHEDULE_OPTIONS: ReadonlyArray<{
  value: PublishScheduleMode;
  label: string;
  description: string;
  Icon: typeof Zap;
}> = [
  { value: "now", label: "Post Now", description: "Dispatch immediately", Icon: Zap },
  {
    value: "ai_best",
    label: "AI Best Time",
    description: "Today 6:00 PM · +34% reach",
    Icon: Sparkles,
  },
  {
    value: "custom",
    label: "Custom Date",
    description: "Pick date & timezone",
    Icon: Calendar,
  },
];

function PostLeftColumn() {
  const mediaMode = usePostMediaMode();
  const creativeId = usePostCreativeId();
  const selectedAccounts = usePostSelectedAccounts();
  const {
    postMediaModeSelected,
    postCreativeSwapped,
    postAccountToggled,
    oauthDialogOpened,
  } = useMarketingActions();
  const moduleToast = useModuleToast();

  const activeCreative =
    CREATED_VIDEO_ADS.find((ad) => ad.id === creativeId) ?? CREATED_VIDEO_ADS[0]!;

  return (
    <aside className="flex w-full shrink-0 flex-col gap-3.5 border-b border-ab-line bg-ab-bg p-3.5 xl:w-[318px] xl:overflow-y-auto xl:border-b-0 xl:border-r 2xl:w-[368px] 2xl:p-4">
      <div
        role="tablist"
        aria-label="Post type"
        className="grid h-[34px] grid-cols-3 rounded-[10px] border border-ab-line bg-ab-stage p-[3px]"
      >
        {MEDIA_MODES.map((tab) => {
          const active = tab.value === mediaMode;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => postMediaModeSelected(tab.value)}
              className={cn(
                "flex h-full items-center justify-center whitespace-nowrap rounded-[7px] px-0.5 text-[10px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60 2xl:text-[11.5px]",
                active
                  ? "border border-ab-line bg-ab-surface text-ab-ink"
                  : "border border-transparent text-ab-muted hover:text-ab-ink",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray">
          SELECTED AD CREATIVE
        </span>
        <div className="flex items-center gap-2.5 rounded-[12px] border border-ab-line bg-ab-surface p-2.5">
          <div className="relative size-[58px] shrink-0 overflow-hidden rounded-[8px] border border-ab-line">
            <Image
              src={activeCreative.thumbnail}
              alt={activeCreative.title}
              fill
              sizes="58px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12.5px] font-semibold text-ab-ink">
              {activeCreative.title}
            </div>
            <div className="mt-0.5 truncate text-[10.5px] text-ab-gray tabular-nums">
              {activeCreative.duration} · {activeCreative.ratio} · {activeCreative.resolution} ·{" "}
              {activeCreative.fileSize}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex h-[20px] shrink-0 items-center whitespace-nowrap rounded-[5px] border border-ab-line bg-ab-soft px-1.5 text-[10px] font-medium text-ab-muted">
                {activeCreative.sourceLabel}
              </span>
              <button
                type="button"
                onClick={postCreativeSwapped}
                className="shrink-0 whitespace-nowrap text-[11px] font-medium text-ab-body transition-colors hover:text-ab-ink"
              >
                Swap ad
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => moduleToast("social", "Direct media upload arrives with Module 10.")}
          className="flex h-[46px] w-full items-center justify-center gap-1.5 rounded-[12px] border border-dashed border-ab-line bg-ab-stage/55 px-2.5 text-[11px] text-ab-muted transition-colors hover:border-ab-border-strong hover:text-ab-ink"
        >
          <Upload className="size-3.5 shrink-0 text-ab-muted" aria-hidden="true" />
          <span className="truncate">Or upload MP4, MOV, PNG from your computer</span>
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray">
            TARGET SOCIAL ACCOUNTS
          </span>
          <span className="text-[11px] text-ab-gray">
            {selectedAccounts.length} of 6 selected
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {TARGET_SOCIAL_ACCOUNTS.map((account) => {
            const checked = selectedAccounts.includes(account.id);
            return (
              <label
                key={account.id}
                style={
                  checked
                    ? {
                        backgroundColor: account.selectedBg,
                        borderColor: account.selectedBorder,
                      }
                    : undefined
                }
                className={cn(
                  "flex h-[48px] cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 transition-colors",
                  checked
                    ? "text-ab-ink"
                    : "border-ab-line bg-ab-surface hover:border-ab-border-strong",
                )}
              >
                <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[7px] border border-white/10 bg-black/35">
                  <BrandIcon brand={account.id} size={16} title={account.name} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-semibold leading-tight text-ab-ink">
                    {account.name}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] leading-tight text-ab-muted">
                    {account.handle}
                  </div>
                </div>
                <Checkbox
                  checked={checked}
                  color={account.checkboxColor}
                  onChange={() => postAccountToggled(account.id)}
                  aria-label={`Select ${account.name}`}
                />
              </label>
            );
          })}

          <button
            type="button"
            onClick={() => oauthDialogOpened("youtube")}
            className="flex h-[48px] w-full items-center gap-2.5 rounded-[10px] border border-dashed border-ab-line bg-ab-stage/55 px-3 text-left transition-colors hover:border-ab-border-strong"
          >
            <span className="flex h-[30px] shrink-0 items-center gap-1 rounded-[7px] border border-ab-line bg-ab-bg px-1.5">
              <BrandIcon brand="x" size={13} title="X" />
              <BrandIcon brand="linkedin" size={13} title="LinkedIn" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12.5px] font-medium leading-tight text-ab-body">
                X / LinkedIn
              </div>
              <div className="mt-0.5 truncate text-[11px] leading-tight text-ab-gray">
                Connect another social account
              </div>
            </div>
          </button>
        </div>
      </div>
    </aside>
  );
}

function PostCenterColumn() {
  const selectedAccounts = usePostSelectedAccounts();
  const title = usePostTitle();
  const caption = usePostCaption();
  const hashtags = usePostHashtags();
  const cta = usePostCta();
  const url = usePostUrl();
  const scheduleMode = usePostScheduleMode();
  const {
    postAccountToggled,
    postAllAccountsToggled,
    postTitleChanged,
    postCaptionChanged,
    postAiRewritten,
    postAiTagsAdded,
    postCtaChanged,
    postUrlChanged,
    postScheduleModeSelected,
  } = useMarketingActions();
  const moduleToast = useModuleToast();

  // Show the 4 primary chips (plus Bluesky when selected) so the default matches ui_post.png
  const chipAccounts = TARGET_SOCIAL_ACCOUNTS.filter(
    (a) => a.id !== "bluesky" || selectedAccounts.includes("bluesky"),
  );

  const count = selectedAccounts.length;
  const accountLabel = count === 1 ? "account" : "accounts";

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-ab-bg xl:overflow-hidden">
      <div className="flex flex-1 flex-col gap-3.5 px-4 py-4 sm:px-5 xl:overflow-y-auto">
        <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-ab-line bg-ab-surface px-3.5 py-2.5 sm:flex-nowrap">
          <MascotAvatar mascot="bizzy" size={32} />
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-semibold leading-tight text-ab-ink">
              Let Bizzy AI handle captions, tags &amp; upload
            </div>
            <div className="mt-0.5 text-[11px] leading-tight text-ab-gray">
              Adapts hook, hashtags &amp; best posting time per platform.
            </div>
          </div>
          <button
            type="button"
            onClick={postAiRewritten}
            className="inline-flex h-[30px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ab-border-strong bg-ab-bg px-3 text-[11.5px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
          >
            <Sparkles className="size-3.5 text-ab-muted" aria-hidden="true" />
            <span>Auto-Write with AI</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={postAllAccountsToggled}
            className="inline-flex h-[28px] shrink-0 items-center whitespace-nowrap rounded-full border border-ab-border-strong bg-ab-soft px-2.5 text-[11.5px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
          >
            All {count} Selected
          </button>
          {chipAccounts.map((account) => {
            const active = selectedAccounts.includes(account.id);
            return (
              <button
                key={account.id}
                type="button"
                aria-pressed={active}
                onClick={() => postAccountToggled(account.id)}
                className={cn(
                  "inline-flex h-[28px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[11.5px] font-medium transition-colors",
                  active
                    ? "border-ab-line bg-ab-surface text-ab-body hover:border-ab-border-strong hover:text-ab-ink"
                    : "border-ab-line/60 bg-transparent text-ab-gray opacity-55 hover:opacity-85",
                )}
              >
                <BrandIcon brand={account.id} size={13} title={account.chipLabel} />
                <span>{account.chipLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="post-ad-title"
            className="text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray"
          >
            AD TITLE / HOOK
          </label>
          <input
            id="post-ad-title"
            type="text"
            value={title}
            onChange={(e) => postTitleChanged(e.target.value)}
            className="h-[40px] w-full rounded-[10px] border border-ab-input-line bg-ab-surface px-3.5 text-[13px] text-ab-ink outline-none transition-colors focus-visible:border-ab-chip-selected"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="post-caption"
              className="text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray"
            >
              POST CAPTION &amp; HASHTAGS
            </label>
            <span className="text-[11px] text-ab-gray tabular-nums">
              Tailored by Bizzy AI · {caption.length} / 2,200
            </span>
          </div>
          <div className="flex flex-col gap-3 rounded-[12px] border border-ab-input-line bg-ab-surface p-3.5 focus-within:border-ab-chip-selected">
            <textarea
              id="post-caption"
              value={caption}
              onChange={(e) => postCaptionChanged(e.target.value)}
              rows={4}
              className="min-h-[96px] w-full resize-none bg-transparent text-[13px] leading-[20px] text-ab-ink outline-none"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {hashtags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex h-[24px] items-center rounded-[6px] border border-ab-line bg-ab-bg px-2.5 text-[11px] font-medium text-ab-muted"
                >
                  {tag}
                </span>
              ))}
              <button
                type="button"
                onClick={postAiTagsAdded}
                className="inline-flex h-[24px] items-center rounded-[6px] border border-ab-line bg-ab-bg px-2.5 text-[11px] font-medium text-ab-body transition-colors hover:border-ab-border-strong hover:text-ab-ink"
              >
                + AI tags
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="post-cta"
              className="text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray"
            >
              CALL-TO-ACTION BUTTON
            </label>
            <input
              id="post-cta"
              type="text"
              value={cta}
              onChange={(e) => postCtaChanged(e.target.value)}
              className="h-[40px] w-full rounded-[10px] border border-ab-input-line bg-ab-surface px-3.5 text-[13px] text-ab-ink outline-none transition-colors focus-visible:border-ab-chip-selected"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="post-url"
              className="text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray"
            >
              DESTINATION URL
            </label>
            <input
              id="post-url"
              type="url"
              value={url}
              onChange={(e) => postUrlChanged(e.target.value)}
              className="h-[40px] w-full rounded-[10px] border border-ab-input-line bg-ab-surface px-3.5 text-[13px] text-ab-ink outline-none transition-colors focus-visible:border-ab-chip-selected"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray">
            PUBLISHING SCHEDULE
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {SCHEDULE_OPTIONS.map((option) => {
              const selected = option.value === scheduleMode;
              const Icon = option.Icon;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => postScheduleModeSelected(option.value)}
                  className={cn(
                    "flex flex-col gap-1 rounded-[10px] border px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                    selected
                      ? "border-ab-chip-selected bg-ab-soft"
                      : "border-ab-line bg-ab-surface hover:border-ab-border-strong",
                  )}
                >
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold text-ab-ink">
                    <Icon className="size-3.5 shrink-0 text-ab-muted" aria-hidden="true" />
                    <span>{option.label}</span>
                  </span>
                  <span className="text-[10.5px] leading-snug text-ab-gray">{option.description}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-ab-line bg-ab-bg px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 text-[12px] text-ab-body">
          <Check className="size-3.5 shrink-0 text-ab-muted" aria-hidden="true" />
          <span>
            Ready to upload across {count} social {accountLabel}
          </span>
        </div>
        <button
          type="button"
          onClick={() =>
            moduleToast("social", `Auto-publishing to ${count} ${accountLabel} arrives with Module 10.`)
          }
          className="inline-flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ab-border-strong bg-ab-surface px-3.5 text-[12px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
        >
          <Sparkles className="size-3.5 text-ab-muted" aria-hidden="true" />
          <span>
            Let AI Auto-Publish ({count} {accountLabel})
          </span>
        </button>
      </div>
    </div>
  );
}

function PostPreviewColumn() {
  const creativeId = usePostCreativeId();
  const previewChannel = usePostPreviewChannel();
  const selectedAccounts = usePostSelectedAccounts();
  const title = usePostTitle();
  const cta = usePostCta();
  const url = usePostUrl();
  const { postPreviewChannelCycled } = useMarketingActions();

  const activeCreative =
    CREATED_VIDEO_ADS.find((ad) => ad.id === creativeId) ?? CREATED_VIDEO_ADS[0]!;
  const previewAccount =
    TARGET_SOCIAL_ACCOUNTS.find((a) => a.id === previewChannel) ?? TARGET_SOCIAL_ACCOUNTS[1]!;

  const host = url.replace(/^https?:\/\//, "").split("/")[0] || "crumbco.com";
  const previewCopy =
    title === DEFAULT_POST_COPY.title ? DEFAULT_POST_COPY.previewCaption : `${title} #crumbco #sourdough`;

  return (
    <aside className="flex w-full shrink-0 flex-col justify-between border-t border-ab-line bg-ab-stage p-3.5 xl:w-[286px] xl:border-l xl:border-t-0 2xl:w-[356px] 2xl:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray">
          LIVE AD PREVIEW
        </span>
        <button
          type="button"
          onClick={postPreviewChannelCycled}
          className="inline-flex h-[28px] items-center gap-1.5 rounded-full border border-ab-line bg-ab-surface px-2.5 text-[11.5px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
        >
          <BrandIcon brand={previewAccount.id} size={13} title={previewAccount.previewLabel} />
          <span>{previewAccount.previewLabel}</span>
        </button>
      </div>

      <div className="relative mx-auto my-3 aspect-[9/16] max-h-[486px] w-full max-w-[264px] overflow-hidden rounded-[22px] border border-ab-popover-line shadow-[0_18px_40px_#00000080] 2xl:max-h-[556px] 2xl:max-w-[314px]">
        <Image
          src={activeCreative.thumbnail}
          alt={activeCreative.title}
          fill
          sizes="314px"
          className="object-cover"
        />

        <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between">
          <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
            Sponsored · Ad Preview
          </span>
          <Volume2 className="size-4 text-white/90 drop-shadow" aria-hidden="true" />
        </div>

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3.5 pb-3.5 pt-20">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full border border-white/15 bg-[#2C241B] text-[#E6A962]">
              <Croissant className="size-3" aria-hidden="true" />
            </span>
            <span className="text-[12.5px] font-semibold text-white">
              {previewAccount.handle.startsWith("@") ? previewAccount.handle : "@crumbco.bk"}
            </span>
            <span className="rounded-[5px] border border-white/30 bg-black/35 px-2 py-0.5 text-[10.5px] font-medium text-white">
              Follow
            </span>
          </div>

          <p className="line-clamp-3 text-[11.5px] leading-[16px] text-white/90">{previewCopy}</p>

          <div className="flex h-[38px] items-center justify-between rounded-[8px] bg-[#0095F6] px-3.5 text-[12px] font-semibold text-white">
            <span className="truncate">
              {cta || "Order Now"} · {host}
            </span>
            <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 rounded-[12px] border border-ab-line bg-ab-bg p-3.5">
        <span className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray">
          PRE-FLIGHT CHECKS
        </span>
        <div className="flex items-center gap-2 text-[11.5px] text-ab-body">
          <Check className="size-3 shrink-0 text-ab-muted" aria-hidden="true" />
          <span>
            {activeCreative.ratio} video resolution verified ({activeCreative.resolution})
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11.5px] text-ab-body">
          <Check className="size-3 shrink-0 text-ab-muted" aria-hidden="true" />
          <span>Captions &amp; hooks tailored per platform by AI</span>
        </div>
        <div className="flex items-center gap-2 text-[11.5px] text-ab-body">
          <Check className="size-3 shrink-0 text-ab-muted" aria-hidden="true" />
          <span>
            OAuth tokens active for {selectedAccounts.length} connected{" "}
            {selectedAccounts.length === 1 ? "account" : "accounts"}
          </span>
        </div>
      </div>
    </aside>
  );
}

export function MarketingPostView() {
  const projectId = usePostProjectId();
  const selectedAccounts = usePostSelectedAccounts();
  const { postProjectSelected } = useMarketingActions();
  const basePath = useMarketingBasePath();
  const moduleToast = useModuleToast();

  const count = selectedAccounts.length;
  const accountWord = count === 1 ? "Account" : "Accounts";

  return (
    <div className="flex h-full min-h-0 flex-col bg-ab-bg text-ab-ink">
      <TopBar
        className="h-[54px] min-h-[54px] bg-ab-bg px-3 sm:px-4"
        left={
          <div className="flex min-w-0 items-center gap-2.5">
            <Breadcrumb
              items={[{ label: "Marketing Hub", href: basePath }, { label: "Post & Upload Ad" }]}
            />
            <MarketingProjectSelect
              value={projectId}
              onSelect={postProjectSelected}
              className="hidden md:inline-flex"
            />
          </div>
        }
        right={
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              variant="outline"
              onClick={() =>
                moduleToast("social", "Saving social post drafts arrives with Module 10.")
              }
              className="hidden h-[34px] px-3.5 text-[12.5px] sm:inline-flex"
            >
              Save Draft
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                moduleToast(
                  "social",
                  `Publishing to ${count} social ${accountWord.toLowerCase()} arrives with Module 10.`,
                )
              }
              className="h-[34px] px-3 text-[12px] sm:px-4 sm:text-[12.5px]"
            >
              <Send className="size-3.5" aria-hidden="true" />
              <span>
                Publish to {count} {accountWord}
              </span>
            </Button>
          </div>
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto xl:flex-row xl:overflow-hidden">
        <PostLeftColumn />
        <PostCenterColumn />
        <PostPreviewColumn />
      </div>

      <OAuthConnectDialog />
    </div>
  );
}
