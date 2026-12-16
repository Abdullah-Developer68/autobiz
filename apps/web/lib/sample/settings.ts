// Typed sample data for the Workspace Settings screen (ui_settings.png).
import type {
  ConnectedServiceItem,
  MonthlyUsageMetric,
  SocialAccountChip,
} from "@/types/settings";

export const SETTINGS_SAMPLE = {
  connectedServices: [
    {
      id: "clerk",
      name: "Clerk",
      description: "Sign-in for your apps",
      icon: "key",
      account: "amina@crumbco.com",
      meta: "Renews in 52 days",
      status: "Connected",
    },
    {
      id: "convex",
      name: "Convex",
      description: "App database",
      icon: "database",
      account: "crumbco-prod",
      meta: "Healthy",
      status: "Connected",
    },
    {
      id: "vercel",
      name: "Vercel",
      description: "Hosting & domains",
      icon: "triangle",
      account: "crumb-co team",
      meta: "Renews in 81 days",
      status: "Connected",
    },
    {
      id: "openrouter",
      name: "OpenRouter",
      description: "AI models for Byte, Reel, Bizzy",
      icon: "sparkles",
      account: "Key ending 4f2a",
      meta: "$18.40 credit left",
      status: "Connected",
    },
  ] as ReadonlyArray<ConnectedServiceItem>,
  socialAccounts: [
    { brand: "youtube", label: "YouTube" },
    { brand: "instagram", label: "Instagram" },
    { brand: "tiktok", label: "TikTok" },
    { brand: "facebook", label: "Facebook" },
    { brand: "bluesky", label: "Bluesky" },
  ] as ReadonlyArray<SocialAccountChip>,
  socialTotalCount: 8,
  monthlyUsage: [
    {
      id: "sandbox-hours",
      label: "Sandbox hours",
      valueLabel: "18.5 of 40 h",
      percent: 46,
    },
    {
      id: "ai-builds",
      label: "AI builds",
      valueLabel: "7 of 10",
      percent: 70,
    },
  ] as ReadonlyArray<MonthlyUsageMetric>,
  billingPlan: {
    name: "Pro",
    price: "$29 / month",
    renewal: "Renews Jan 1, 2027",
    seatsUsed: 3,
    seatsLimit: 10,
  },
} as const;
