// Shared types for the Marketing (Bizzy) screens, store, and sample data.
import type { Brand } from "@/components/ui/brand-icons";
import type { Mascot } from "@/components/ui/avatar";

export type SocialChannel = Extract<
  Brand,
  "youtube" | "instagram" | "tiktok" | "facebook" | "bluesky" | "telegram" | "x" | "linkedin"
>;

export type HubProjectFilter = "all" | "crumb" | "florist" | "coffee";
export type HubTableTab = "all" | "live" | "ads_ready" | "scheduled";

export type MarketingProjectStatus =
  | "Live"
  | "2 Scheduled"
  | "AI Drafting"
  | "Needs Approval"
  | "Ready";

export type MarketingKpi = {
  id: string;
  label: string;
  value: string;
  pill: string;
  subtitle?: string;
  brands?: ReadonlyArray<SocialChannel>;
};

export type MarketingProjectRow = {
  id: string;
  filterKey: Exclude<HubProjectFilter, "all"> | "other";
  name: string;
  shortName: string;
  category: string;
  tileIndex: number;
  accounts: ReadonlyArray<SocialChannel>;
  createdAdsCount: number;
  createdAdsLabel: string;
  reachCtr: string;
  status: MarketingProjectStatus;
};

export type VideoAdAsset = {
  id: string;
  projectKey: Exclude<HubProjectFilter, "all">;
  projectName: string;
  title: string;
  thumbnail: string;
  ratio: "9:16" | "16:9";
  duration: string;
  resolution: string;
  fileSize: string;
  sourceLabel: string;
  accounts: ReadonlyArray<SocialChannel>;
};

export type BizzyApprovalItem = {
  id: string;
  title: string;
  channels: string;
  scheduleSummary: string;
  badge: string;
};

export type PostMediaMode = "video" | "image" | "campaign";
export type PublishScheduleMode = "now" | "ai_best" | "custom";

export type TargetSocialAccount = {
  id: SocialChannel;
  name: string;
  chipLabel: string;
  handle: string;
  previewLabel: string;
  selectedBg: string;
  selectedBorder: string;
  checkboxColor: string;
};

export type OAuthAccountItem = {
  id: SocialChannel;
  name: string;
  handle: string;
  status: "connecting" | "connected" | "disconnected";
  channelTitle: string;
  channelMeta: string;
  providerName: string;
  accessTitle: string;
  permissions: ReadonlyArray<string>;
};

export type CalendarViewMode = "month" | "week" | "list";

export type CalendarPostStatus = "Scheduled" | "Bizzy draft" | "Approve";

export type CalendarPostItem = {
  id: string;
  day: number;
  monthOffset: -1 | 0 | 1;
  projectKey: Exclude<HubProjectFilter, "all"> | "other";
  projectName: string;
  brand: SocialChannel;
  shortTime: string;
  fullTime: string;
  title: string;
  subtitle: string;
  status: CalendarPostStatus;
  writtenByBizzy?: boolean;
};

export type CalendarBizzyBatch = {
  day: number;
  postCount: number;
};

export type AiAgentScheduleItem = {
  id: string;
  mascot: Exclude<Mascot, "byte">;
  title: string;
  cadence: string;
  pausedCadence: string;
  nextSummary: string;
  pausedSummary: string;
  brands: ReadonlyArray<SocialChannel>;
  defaultEnabled: boolean;
};

export type ScheduleCadence = "once" | "weekly" | "biweekly";
export type SchedulePostTime = "ai_best" | "fixed";
