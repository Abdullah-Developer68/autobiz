// Typed sample data for the workspace Home dashboard (ui_dashboard.png).
import type { Brand } from "@/components/ui/brand-icons";
import type { StatusTone } from "@/components/ui/status-pill";

type UpcomingRow = {
  id: string;
  when: string;
  title: string;
  project: string;
  brands: ReadonlyArray<Brand>;
  status: string;
  tone: StatusTone;
};

type SampleActivityIcon = "rocket" | "wrench" | "clapperboard" | "calendar" | "user-plus";

type SampleActivityItem = {
  id: string;
  icon: SampleActivityIcon;
  line: string;
  actor: string;
  when: string;
};

type ProjectVisualHint = {
  typeLabel: string;
  statusLabel: string;
  statusTone: StatusTone;
};

export const DASHBOARD_SAMPLE = {
  kpis: {
    liveAppsDelta: "1 deploy today",
    scheduledPostsCount: 12,
    scheduledPostsDelta: "Next: Dec 16, 9:00",
    videoReelsCount: 4,
    videoReelsDelta: "1 rendering",
  },
  aiBuilds: {
    used: 7,
    limit: 10,
    resetNote: "Free tier resets Jan 1",
  },
  upcoming: [
    {
      id: "up-1",
      when: "Tue, Dec 16 · 9:00",
      title: "Holiday Box pre-orders are open",
      project: "Crumb & Co.",
      brands: ["instagram", "tiktok"],
      status: "Scheduled",
      tone: "blue",
    },
    {
      id: "up-2",
      when: "Wed, Dec 17 · 12:30",
      title: "Behind the oven: 36-hour sourdough",
      project: "Crumb & Co.",
      brands: ["youtube"],
      status: "Pending",
      tone: "orange",
    },
    {
      id: "up-3",
      when: "Fri, Dec 19 · 18:00",
      title: "Winter bouquets, delivered Saturday",
      project: "Northside Florist",
      brands: ["instagram", "facebook"],
      status: "Scheduled",
      tone: "blue",
    },
  ] as ReadonlyArray<UpcomingRow>,
  recentActivity: [
    {
      id: "act-1",
      icon: "rocket",
      line: "Deployed Crumb & Co. to crumbco.vercel.app",
      actor: "Byte",
      when: "2m ago",
    },
    {
      id: "act-2",
      icon: "wrench",
      line: "Fixed a build error in Lumen Dental (attempt 1 of 3)",
      actor: "Byte",
      when: "3h ago",
    },
    {
      id: "act-3",
      icon: "clapperboard",
      line: 'Rendered "Morning Bake Launch" · 0:24',
      actor: "Reel",
      when: "5h ago",
    },
    {
      id: "act-4",
      icon: "calendar",
      line: "Scheduled 4 posts for Dec 16–23",
      actor: "Bizzy",
      when: "6h ago",
    },
    {
      id: "act-5",
      icon: "user-plus",
      line: "Invited Sara to Northside Florist",
      actor: "Amina",
      when: "1d ago",
    },
  ] as ReadonlyArray<SampleActivityItem>,
  notifications: [
    {
      id: "notif-1",
      title: "Blueprint v3 ready for review",
      detail: "Crumb & Co. · 10m ago",
      unread: true,
    },
    {
      id: "notif-2",
      title: "Morning Bake Launch reel rendered",
      detail: "Reel · 5h ago",
      unread: true,
    },
    {
      id: "notif-3",
      title: "4 posts scheduled for Dec 16–23",
      detail: "Bizzy · 6h ago",
      unread: false,
    },
  ],
  // Short subtitle + runtime status hints for projects in the sample bakery workspace.
  projectHintsByName: {
    "Crumb & Co.": {
      typeLabel: "Bakery storefront",
      statusLabel: "Live",
      statusTone: "green",
    },
    "Northside Florist": {
      typeLabel: "Flower shop",
      statusLabel: "Building",
      statusTone: "blue",
    },
    "Hale Yoga Studio": {
      typeLabel: "Class booking",
      statusLabel: "Live",
      statusTone: "green",
    },
    "Ridge Coffee Roasters": {
      typeLabel: "Subscription store",
      statusLabel: "Suspended",
      statusTone: "gray",
    },
    "Lumen Dental": {
      typeLabel: "Appointment site",
      statusLabel: "Self-healing",
      statusTone: "orange",
    },
    "Pawprint Grooming": {
      typeLabel: "Booking & shop",
      statusLabel: "Live",
      statusTone: "green",
    },
  } as Record<string, ProjectVisualHint>,
} as const;
