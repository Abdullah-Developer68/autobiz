// Builder sample data (ui_builder, ui_expanded, ui_mobilepreview, ui_sandbox, ui_deploy): the Crumb & Co.
// storefront shown in the preview, sandbox states, deploy steps, sample code files and the rich parts of
// the mock transcript. Real projects never read these; only the mock Crumb & Co. project does.
"use client";

import { isDevMockModeEnabled } from "@/lib/mock-mode";
import type {
  CodeFileSample,
  DeployStepSample,
  SandboxStateSample,
} from "@/types/builder";
import type { SampleMessageExtras } from "@/types/chat";

// Ids of the mock fixtures that carry the sample story (mocks/fixtures.ts imports these)
export const SAMPLE_PROJECT_ID = "33333333-3333-4333-8333-333333333331";
export const SAMPLE_THREAD_ID = "55555555-5555-4555-8555-555555555551";

export const SAMPLE_MESSAGE_IDS = {
  questionsPrompt: "66666666-6666-4666-8666-666666666601",
  questionsReply: "66666666-6666-4666-8666-666666666602",
  planPrompt: "66666666-6666-4666-8666-666666666603",
  planReply: "66666666-6666-4666-8666-666666666604",
  fixPrompt: "66666666-6666-4666-8666-666666666605",
  fixReply: "66666666-6666-4666-8666-666666666606",
  mobilePrompt: "66666666-6666-4666-8666-666666666607",
  mobileReply: "66666666-6666-4666-8666-666666666608",
  dashboardPrompt: "66666666-6666-4666-8666-666666666609",
  dashboardReply: "66666666-6666-4666-8666-666666666610",
} as const;

// Draft left in the composer of the sample thread (ui_chatonly)
export const SAMPLE_COMPOSER_DRAFT = "Add pickup times to the checkout page";

const FOLLOW_UPS = [
  {
    label: "Add pickup times",
    icon: "alarm",
    prompt: "Add pickup times to the checkout page",
  },
  {
    label: "SMS when ready",
    icon: "bell",
    prompt: "Send customers an SMS when their order is ready",
  },
] as const;

const READ_CSV = {
  id: "read-csv",
  icon: "search",
  label: "Read menu-prices.csv",
  detail: "24 items",
  more: ["24 products, 4 categories", "Prices from $3.50 to $48.00"],
} as const;

const SAMPLE_EXTRAS: Record<string, SampleMessageExtras> = {
  [SAMPLE_MESSAGE_IDS.questionsReply]: {
    toolSteps: [
      READ_CSV,
      {
        id: "questions",
        icon: "branch",
        label: "Prepared 5 quick questions",
        more: ["About your week, your team, a great day, your regulars and how a visit feels"],
      },
    ],
    progress: {
      kind: "questions",
      title: "First, a little about what you want",
      rows: [
        {
          id: "q1",
          label: "What takes up most of your week?",
          state: "done",
          meta: "Taking orders by phone",
        },
        { id: "q2", label: "Who will be using this with you?", state: "done", meta: "You + 2 staff" },
        { id: "q3", label: "What would a great day look like?", state: "current" },
        { id: "q4", label: "What do customers love most about you?", state: "queued" },
        { id: "q5", label: "How should customers feel when they visit?", state: "queued" },
      ],
    },
  },
  [SAMPLE_MESSAGE_IDS.planReply]: {
    toolSteps: [
      { id: "answers", icon: "file", label: "Read your answers", detail: "3 of 5" },
      { id: "plan", icon: "branch", label: "Drafted blueprint v3", detail: "7 pages" },
    ],
  },
  [SAMPLE_MESSAGE_IDS.fixReply]: {
    fix: {
      title: "Fixing a build error",
      attempt: 1,
      maxAttempts: 3,
      lines: [
        { label: "Caught error in checkout.tsx", state: "done" },
        { label: "Wrote a fix for PickupSlot type", state: "done" },
        { label: "Reloading preview...", state: "running" },
      ],
    },
  },
  [SAMPLE_MESSAGE_IDS.mobileReply]: {
    toolSteps: [{ id: "mobile", icon: "file", label: "Updated 4 screens", detail: "390 × 844" }],
  },
  [SAMPLE_MESSAGE_IDS.dashboardPrompt]: {
    attachments: ["menu-prices.csv"],
  },
  [SAMPLE_MESSAGE_IDS.dashboardReply]: {
    workingSeconds: 3,
    toolSteps: [
      READ_CSV,
      {
        id: "plan",
        icon: "branch",
        label: "Planned 5 build steps",
        more: ["Layout, order queue, stats, oven board, sample data"],
      },
    ],
    progress: {
      kind: "build",
      title: "Building your app",
      rows: [
        { id: "b1", label: "Layout & navigation", state: "done", meta: "4s" },
        { id: "b2", label: "Order queue with live status", state: "done", meta: "9s" },
        { id: "b3", label: "Revenue & stats cards", state: "current" },
        { id: "b4", label: "Oven timer board", state: "queued" },
        { id: "b5", label: "Connect sample data", state: "queued" },
      ],
    },
    suggestions: FOLLOW_UPS,
  },
};

// True only for the mock Crumb & Co. project, whose preview shows the sample storefront.
export function useIsSampleProject(projectId: string | null | undefined): boolean {
  return isDevMockModeEnabled() && projectId === SAMPLE_PROJECT_ID;
}

// Rich blocks of the sample transcript for one fixture message (mock mode only).
export function useSampleMessageExtras(messageId: string): SampleMessageExtras | null {
  if (!isDevMockModeEnabled()) return null;
  return SAMPLE_EXTRAS[messageId] ?? null;
}

// Storefront (ui_builder / ui_expanded) --------------------------------------------------------

export const STOREFRONT = {
  name: "Crumb & Co.",
  announcement: {
    long: "Holiday Box pre-orders are open — only 300 boxes this year",
    short: "Holiday Box pre-orders are open — 300 boxes only",
    link: "Reserve",
  },
  nav: [
    { label: "Menu", active: false, wideOnly: false },
    { label: "Holiday Box", active: true, wideOnly: false },
    { label: "Catering", active: false, wideOnly: true },
    { label: "Our story", active: false, wideOnly: false },
  ],
  eyebrow: "Holiday Box 2026 · Limited to 300",
  headline: "Brooklyn's favorite bread, boxed for the holidays.",
  subtext:
    "Six slow-fermented loaves and pastries, baked the morning you pick up. Pre-order now and skip the 7am line on Dec 23.",
  primaryCta: "Pre-order the box",
  secondaryCta: { long: "See what's inside", short: "What's inside" },
  rating: "4.9 from 1,284 neighbors",
  reviewAvatars: [
    "/images/photos/croissants.webp",
    "/images/photos/cardamom-buns.webp",
    "/images/photos/pistachio-cake.webp",
  ],
  heroImage: "/images/photos/sourdough-loaf.webp",
  price: { value: "$48", sub: "Serves 6" },
  pickup: { title: "Ready by 7am, Dec 23", sub: "Pickup or local delivery" },
  stats: [
    { value: "36h", label: "Slow, cold ferment" },
    { value: "12k", label: "Loaves baked a month" },
    { value: "4.9★", label: "Average review" },
    { value: "0", label: "Preservatives, ever" },
  ],
  box: {
    kicker: "WHAT'S IN THE BOX",
    title: "Six bakes, one early morning.",
    link: "Full menu",
    cards: [
      {
        title: "Country sourdough",
        desc: "36h ferment, blistered crust",
        image: "/images/photos/sourdough-loaf.webp",
      },
      {
        title: "Butter croissants ×4",
        desc: "Laminated with cultured butter",
        image: "/images/photos/croissants.webp",
      },
      {
        title: "Cardamom buns ×4",
        desc: "Brown-sugar glaze, orange zest",
        image: "/images/photos/cardamom-buns.webp",
      },
    ],
  },
} as const;

// Mobile storefront (ui_mobilepreview)
export const MOBILE_STOREFRONT = {
  eyebrow: "Holiday Box · 300 boxes",
  headline: "Brooklyn's favorite bread, boxed for the holidays.",
  subtext: "Six slow-fermented bakes, ready by 7am on Dec 23.",
  cta: "Pre-order the box · $48",
  stats: [
    { value: "36h", label: "Ferment" },
    { value: "4.9★", label: "Rating" },
    { value: "12k", label: "Loaves/mo" },
  ],
  cart: { summary: "2 items · $96", action: "Checkout" },
} as const;

export const DEVICE_MODELS = [
  { id: "iphone-15", label: "iPhone 15", size: "390 × 844" },
  { id: "pixel-8", label: "Pixel 8", size: "412 × 915" },
  { id: "ipad-mini", label: "iPad Mini", size: "744 × 1133" },
  { id: "desktop", label: "Desktop", size: "1440 × 900" },
] as const;

// Sandbox states (ui_sandbox) -------------------------------------------------------------------

export const SANDBOX_HOST = "crumbco.autobiz.app";

export const SANDBOX_STATES: ReadonlyArray<SandboxStateSample> = [
  {
    kind: "building",
    title: "Building your app",
    body: "Starting a private sandbox, installing packages and booting the dev server.",
    progress: 62,
    steps: [
      { label: "Sandbox started", state: "done" },
      { label: "Packages installed", state: "done" },
      { label: "Dev server booting...", state: "running" },
    ],
  },
  {
    kind: "self-healing",
    title: "Byte is fixing a build error",
    body: "Caught an error in /checkout and patched it. Your preview will reload by itself.",
    progress: 38,
    steps: [
      { label: "Error caught in checkout.tsx", state: "done" },
      { label: "Patch 1 of 3 applied", state: "done" },
      { label: "Re-checking the build...", state: "running" },
    ],
  },
  {
    kind: "suspended",
    title: "Preview is asleep",
    body: "Paused after 10 minutes of inactivity to save compute. Your work is saved.",
  },
  {
    kind: "needs-attention",
    title: "Byte stopped after 3 tries",
    body: "Your project is safe. We rolled back to the last version that worked: v14 · 9:02 AM.",
  },
];

// Deploy sheet (ui_deploy) ------------------------------------------------------------------------

export const DEPLOY_STEPS: ReadonlyArray<DeployStepSample> = [
  {
    id: "code",
    step: 1,
    title: "Check the code",
    body: "TypeScript build passed · 12 of 12 route checks passed in a headless browser",
    icon: "code",
    status: "passed",
  },
  {
    id: "auth",
    step: 2,
    title: "Sign-in with Clerk",
    body: "amina@crumbco.com · Crumb & Co. (production)",
    icon: "key",
    status: "connected",
  },
  {
    id: "db",
    step: 3,
    title: "Database on Convex",
    body: "Pushing 5 tables and 18 functions to your Convex project",
    icon: "database",
    status: "running",
    progress: 66,
  },
  {
    id: "host",
    step: 4,
    title: "Hosting on Vercel",
    body: "Edge deploy, free SSL and your domain",
    icon: "triangle",
    status: "waiting",
  },
];

export const DEPLOY_DOMAIN = {
  host: "crumbco.vercel.app",
  note: "HTTPS certificate is issued automatically after deploy",
};

// Code tab --------------------------------------------------------------------------------------

export const CODE_FILES: ReadonlyArray<CodeFileSample> = [
  {
    path: "app/page.tsx",
    language: "tsx",
    code: `import { Hero } from "@/components/hero";
import { StatsStrip } from "@/components/stats-strip";
import { BoxContents } from "@/components/box-contents";

export default function HomePage() {
  return (
    <main>
      <Hero />
      <StatsStrip />
      <BoxContents />
    </main>
  );
}`,
  },
  {
    path: "app/holiday-box/page.tsx",
    language: "tsx",
    code: `import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";

export default function HolidayBoxPage() {
  const remaining = useQuery(api.boxes.remaining);
  return <PreOrderForm remaining={remaining ?? 300} />;
}`,
  },
  {
    path: "app/checkout/page.tsx",
    language: "tsx",
    code: `export default function CheckoutPage() {
  return (
    <section>
      <PickupSlotPicker />
      <OrderSummary />
    </section>
  );
}`,
  },
  {
    path: "app/admin/orders/page.tsx",
    language: "tsx",
    code: `export default function OrdersPage() {
  const orders = useQuery(api.orders.today);
  return <LiveOrderQueue orders={orders ?? []} />;
}`,
  },
  {
    path: "convex/schema.ts",
    language: "ts",
    code: `import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  orders: defineTable({
    customer: v.id("customers"),
    items: v.array(v.object({ product: v.id("products"), qty: v.number() })),
    total: v.number(),
    pickupSlot: v.id("pickupSlots"),
    status: v.string(),
  }),
  products: defineTable({
    name: v.string(),
    price: v.number(),
    stock: v.number(),
    category: v.string(),
  }),
});`,
  },
  {
    path: "convex/orders.ts",
    language: "ts",
    code: `import { query } from "./_generated/server";

export const today = query({
  handler: async (ctx) => {
    const start = new Date().setHours(0, 0, 0, 0);
    return ctx.db
      .query("orders")
      .filter((q) => q.gte(q.field("_creationTime"), start))
      .collect();
  },
});`,
  },
];
