// Marketing domain store: local UI state for Marketing Hub, Post & Upload Ad, OAuth dialog, Calendar, and Schedule dialog.
import { create } from "zustand";
import { AI_REWRITE_VARIANTS, CREATED_VIDEO_ADS, DEFAULT_POST_COPY } from "@/lib/sample/marketing";
import type {
  CalendarViewMode,
  HubProjectFilter,
  HubTableTab,
  PostMediaMode,
  PublishScheduleMode,
  ScheduleCadence,
  SchedulePostTime,
  SocialChannel,
} from "@/types/marketing";

type MarketingActions = {
  // Shared
  autopilotToggled: () => void;
  oauthDialogOpened: (channel?: SocialChannel) => void;
  oauthDialogClosed: () => void;
  oauthChannelSelected: (channel: SocialChannel) => void;

  // Marketing Hub
  hubProjectFiltered: (filter: HubProjectFilter) => void;
  hubTableTabSelected: (tab: HubTableTab) => void;
  hubSearchChanged: (query: string) => void;
  hubComposerChanged: (draft: string) => void;
  hubComposerModeSelected: (mode: "Auto-Post" | "Draft Only") => void;

  // Post & Upload Ad
  postProjectSelected: (projectId: string) => void;
  postMediaModeSelected: (mode: PostMediaMode) => void;
  postCreativeSwapped: () => void;
  postCreativeSelected: (adId: string) => void;
  postAccountToggled: (channel: SocialChannel) => void;
  postAllAccountsToggled: () => void;
  postTitleChanged: (title: string) => void;
  postCaptionChanged: (caption: string) => void;
  postAiRewritten: () => void;
  postAiTagsAdded: () => void;
  postCtaChanged: (cta: string) => void;
  postUrlChanged: (url: string) => void;
  postScheduleModeSelected: (mode: PublishScheduleMode) => void;
  postPreviewChannelCycled: () => void;

  // Calendar
  calendarProjectFiltered: (filter: HubProjectFilter) => void;
  calendarMonthStepped: (delta: -1 | 1) => void;
  calendarTodayReset: () => void;
  calendarBrandFilterToggled: (brand: SocialChannel) => void;
  calendarViewSelected: (view: CalendarViewMode) => void;
  calendarDaySelected: (day: number) => void;
  agentScheduleToggled: (scheduleId: string) => void;

  // Schedule AI Agent dialog
  scheduleDialogOpened: () => void;
  scheduleDialogClosed: () => void;
  scheduleAgentSelected: (agent: "bizzy" | "reel") => void;
  scheduleProjectSelected: (projectId: string) => void;
  scheduleDayToggled: (day: number) => void;
  scheduleCadenceSelected: (cadence: ScheduleCadence) => void;
  schedulePostTimeSelected: (mode: SchedulePostTime) => void;
  scheduleChannelToggled: (channel: SocialChannel) => void;
  scheduleOptionToggled: (key: "useReadyAds" | "writeNewPosts" | "askBeforePosting") => void;
};

type MarketingState = {
  // Shared
  autopilotOn: boolean;
  oauthDialogOpen: boolean;
  oauthSelectedChannel: SocialChannel;

  // Hub
  hubProjectFilter: HubProjectFilter;
  hubTableTab: HubTableTab;
  hubSearchQuery: string;
  hubComposerDraft: string;
  hubComposerMode: "Auto-Post" | "Draft Only";

  // Post & Upload Ad
  postProjectId: string;
  postMediaMode: PostMediaMode;
  postCreativeId: string;
  postSelectedAccounts: SocialChannel[];
  postTitle: string;
  postCaption: string;
  postRewriteIndex: number;
  postHashtags: string[];
  postCta: string;
  postUrl: string;
  postScheduleMode: PublishScheduleMode;
  postPreviewChannel: SocialChannel;

  // Calendar
  calendarProjectFilter: HubProjectFilter;
  calendarMonthIndex: number; // 0 = December 2026
  calendarBrandFilter: SocialChannel | null;
  calendarView: CalendarViewMode;
  calendarSelectedDay: number;
  agentSchedulesEnabled: Record<string, boolean>;

  // Schedule AI Agent dialog
  scheduleDialogOpen: boolean;
  scheduleAgent: "bizzy" | "reel";
  scheduleProjectId: string;
  scheduleSelectedDays: number[];
  scheduleCadence: ScheduleCadence;
  schedulePostTime: SchedulePostTime;
  scheduleChannels: SocialChannel[];
  scheduleUseReadyAds: boolean;
  scheduleWriteNewPosts: boolean;
  scheduleAskBeforePosting: boolean;

  actions: MarketingActions;
};

const DEFAULT_SELECTED_ACCOUNTS: SocialChannel[] = ["youtube", "instagram", "tiktok", "telegram"];

const useMarketingStore = create<MarketingState>((set) => ({
  autopilotOn: true,
  oauthDialogOpen: false,
  oauthSelectedChannel: "youtube",

  hubProjectFilter: "all",
  hubTableTab: "all",
  hubSearchQuery: "",
  hubComposerDraft:
    "Post Crumb & Co.'s new sourdough reel to YouTube, Instagram & TikTok at 6pm today.",
  hubComposerMode: "Auto-Post",

  postProjectId: "crumb",
  postMediaMode: "video",
  postCreativeId: CREATED_VIDEO_ADS[0]!.id,
  postSelectedAccounts: [...DEFAULT_SELECTED_ACCOUNTS],
  postTitle: DEFAULT_POST_COPY.title,
  postCaption: DEFAULT_POST_COPY.caption,
  postRewriteIndex: 0,
  postHashtags: [...DEFAULT_POST_COPY.hashtags],
  postCta: DEFAULT_POST_COPY.cta,
  postUrl: DEFAULT_POST_COPY.url,
  postScheduleMode: "ai_best",
  postPreviewChannel: "instagram",

  calendarProjectFilter: "all",
  calendarMonthIndex: 0,
  calendarBrandFilter: null,
  calendarView: "month",
  calendarSelectedDay: 17,
  agentSchedulesEnabled: {
    "bizzy-autopost": true,
    "reel-recap": false,
  },

  scheduleDialogOpen: false,
  scheduleAgent: "bizzy",
  scheduleProjectId: "crumb",
  scheduleSelectedDays: [16, 20, 23, 27, 30],
  scheduleCadence: "weekly",
  schedulePostTime: "ai_best",
  scheduleChannels: ["youtube", "instagram", "tiktok"],
  scheduleUseReadyAds: true,
  scheduleWriteNewPosts: true,
  scheduleAskBeforePosting: true,

  actions: {
    autopilotToggled: () => set((s) => ({ autopilotOn: !s.autopilotOn })),
    oauthDialogOpened: (channel = "youtube") =>
      set({ oauthDialogOpen: true, oauthSelectedChannel: channel }),
    oauthDialogClosed: () => set({ oauthDialogOpen: false }),
    oauthChannelSelected: (channel) => set({ oauthSelectedChannel: channel }),

    hubProjectFiltered: (filter) => set({ hubProjectFilter: filter }),
    hubTableTabSelected: (tab) => set({ hubTableTab: tab }),
    hubSearchChanged: (query) => set({ hubSearchQuery: query }),
    hubComposerChanged: (draft) => set({ hubComposerDraft: draft }),
    hubComposerModeSelected: (mode) => set({ hubComposerMode: mode }),

    postProjectSelected: (projectId) => set({ postProjectId: projectId }),
    postMediaModeSelected: (mode) => set({ postMediaMode: mode }),
    postCreativeSwapped: () =>
      set((s) => {
        const idx = CREATED_VIDEO_ADS.findIndex((ad) => ad.id === s.postCreativeId);
        const next = CREATED_VIDEO_ADS[(idx + 1) % CREATED_VIDEO_ADS.length]!;
        return { postCreativeId: next.id };
      }),
    postCreativeSelected: (adId) => set({ postCreativeId: adId }),
    postAccountToggled: (channel) =>
      set((s) => {
        const exists = s.postSelectedAccounts.includes(channel);
        const next = exists
          ? s.postSelectedAccounts.filter((c) => c !== channel)
          : [...s.postSelectedAccounts, channel];
        return { postSelectedAccounts: next };
      }),
    postAllAccountsToggled: () =>
      set((s) => ({
        postSelectedAccounts:
          s.postSelectedAccounts.length >= DEFAULT_SELECTED_ACCOUNTS.length
            ? ["instagram"]
            : [...DEFAULT_SELECTED_ACCOUNTS],
      })),
    postTitleChanged: (title) => set({ postTitle: title }),
    postCaptionChanged: (caption) => set({ postCaption: caption }),
    postAiRewritten: () =>
      set((s) => {
        const nextIdx = (s.postRewriteIndex + 1) % AI_REWRITE_VARIANTS.length;
        const variant = AI_REWRITE_VARIANTS[nextIdx]!;
        return {
          postRewriteIndex: nextIdx,
          postTitle: variant.title,
          postCaption: variant.caption,
        };
      }),
    postAiTagsAdded: () =>
      set((s) => {
        const extra = DEFAULT_POST_COPY.extraAiHashtags.find((t) => !s.postHashtags.includes(t));
        if (!extra) return s;
        return { postHashtags: [...s.postHashtags, extra] };
      }),
    postCtaChanged: (cta) => set({ postCta: cta }),
    postUrlChanged: (url) => set({ postUrl: url }),
    postScheduleModeSelected: (mode) => set({ postScheduleMode: mode }),
    postPreviewChannelCycled: () =>
      set((s) => {
        const pool: SocialChannel[] =
          s.postSelectedAccounts.length > 0 ? s.postSelectedAccounts : DEFAULT_SELECTED_ACCOUNTS;
        const idx = pool.indexOf(s.postPreviewChannel);
        const next = pool[(idx + 1) % pool.length]!;
        return { postPreviewChannel: next };
      }),

    calendarProjectFiltered: (filter) => set({ calendarProjectFilter: filter }),
    calendarMonthStepped: (delta) => set((s) => ({ calendarMonthIndex: s.calendarMonthIndex + delta })),
    calendarTodayReset: () => set({ calendarMonthIndex: 0, calendarSelectedDay: 14 }),
    calendarBrandFilterToggled: (brand) =>
      set((s) => ({ calendarBrandFilter: s.calendarBrandFilter === brand ? null : brand })),
    calendarViewSelected: (view) => set({ calendarView: view }),
    calendarDaySelected: (day) => set({ calendarSelectedDay: day }),
    agentScheduleToggled: (scheduleId) =>
      set((s) => ({
        agentSchedulesEnabled: {
          ...s.agentSchedulesEnabled,
          [scheduleId]: !s.agentSchedulesEnabled[scheduleId],
        },
      })),

    scheduleDialogOpened: () => set({ scheduleDialogOpen: true }),
    scheduleDialogClosed: () => set({ scheduleDialogOpen: false }),
    scheduleAgentSelected: (agent) => set({ scheduleAgent: agent }),
    scheduleProjectSelected: (projectId) => set({ scheduleProjectId: projectId }),
    scheduleDayToggled: (day) =>
      set((s) => {
        const exists = s.scheduleSelectedDays.includes(day);
        const next = exists
          ? s.scheduleSelectedDays.filter((d) => d !== day)
          : [...s.scheduleSelectedDays, day].sort((a, b) => a - b);
        return { scheduleSelectedDays: next };
      }),
    scheduleCadenceSelected: (cadence) => set({ scheduleCadence: cadence }),
    schedulePostTimeSelected: (mode) => set({ schedulePostTime: mode }),
    scheduleChannelToggled: (channel) =>
      set((s) => {
        const exists = s.scheduleChannels.includes(channel);
        const next = exists
          ? s.scheduleChannels.filter((c) => c !== channel)
          : [...s.scheduleChannels, channel];
        return { scheduleChannels: next };
      }),
    scheduleOptionToggled: (key) =>
      set((s) => {
        if (key === "useReadyAds") return { scheduleUseReadyAds: !s.scheduleUseReadyAds };
        if (key === "writeNewPosts") return { scheduleWriteNewPosts: !s.scheduleWriteNewPosts };
        return { scheduleAskBeforePosting: !s.scheduleAskBeforePosting };
      }),
  },
}));

// Atomic selector hooks
export const useAutopilotOn = () => useMarketingStore((s) => s.autopilotOn);
export const useOAuthDialogOpen = () => useMarketingStore((s) => s.oauthDialogOpen);
export const useOAuthSelectedChannel = () => useMarketingStore((s) => s.oauthSelectedChannel);

export const useHubProjectFilter = () => useMarketingStore((s) => s.hubProjectFilter);
export const useHubTableTab = () => useMarketingStore((s) => s.hubTableTab);
export const useHubSearchQuery = () => useMarketingStore((s) => s.hubSearchQuery);
export const useHubComposerDraft = () => useMarketingStore((s) => s.hubComposerDraft);
export const useHubComposerMode = () => useMarketingStore((s) => s.hubComposerMode);

export const usePostProjectId = () => useMarketingStore((s) => s.postProjectId);
export const usePostMediaMode = () => useMarketingStore((s) => s.postMediaMode);
export const usePostCreativeId = () => useMarketingStore((s) => s.postCreativeId);
export const usePostSelectedAccounts = () => useMarketingStore((s) => s.postSelectedAccounts);
export const usePostTitle = () => useMarketingStore((s) => s.postTitle);
export const usePostCaption = () => useMarketingStore((s) => s.postCaption);
export const usePostHashtags = () => useMarketingStore((s) => s.postHashtags);
export const usePostCta = () => useMarketingStore((s) => s.postCta);
export const usePostUrl = () => useMarketingStore((s) => s.postUrl);
export const usePostScheduleMode = () => useMarketingStore((s) => s.postScheduleMode);
export const usePostPreviewChannel = () => useMarketingStore((s) => s.postPreviewChannel);

export const useCalendarProjectFilter = () => useMarketingStore((s) => s.calendarProjectFilter);
export const useCalendarMonthIndex = () => useMarketingStore((s) => s.calendarMonthIndex);
export const useCalendarBrandFilter = () => useMarketingStore((s) => s.calendarBrandFilter);
export const useCalendarView = () => useMarketingStore((s) => s.calendarView);
export const useCalendarSelectedDay = () => useMarketingStore((s) => s.calendarSelectedDay);
export const useAgentSchedulesEnabled = () => useMarketingStore((s) => s.agentSchedulesEnabled);

export const useScheduleDialogOpen = () => useMarketingStore((s) => s.scheduleDialogOpen);
export const useScheduleAgent = () => useMarketingStore((s) => s.scheduleAgent);
export const useScheduleProjectId = () => useMarketingStore((s) => s.scheduleProjectId);
export const useScheduleSelectedDays = () => useMarketingStore((s) => s.scheduleSelectedDays);
export const useScheduleCadence = () => useMarketingStore((s) => s.scheduleCadence);
export const useSchedulePostTime = () => useMarketingStore((s) => s.schedulePostTime);
export const useScheduleChannels = () => useMarketingStore((s) => s.scheduleChannels);
export const useScheduleUseReadyAds = () => useMarketingStore((s) => s.scheduleUseReadyAds);
export const useScheduleWriteNewPosts = () => useMarketingStore((s) => s.scheduleWriteNewPosts);
export const useScheduleAskBeforePosting = () =>
  useMarketingStore((s) => s.scheduleAskBeforePosting);

export const useMarketingActions = () => useMarketingStore((s) => s.actions);
