// Typed dev-only mock fixtures validated against @autobiz/schemas.
import {
  BlueprintSchema,
  type ApiCredential,
  type AuditLog,
  type Blueprint,
  type BlueprintRecord,
  type ChatMessage,
  type ChatThread,
  type MeWorkspace,
  type Project,
  type User,
  type WorkspaceInvitation,
  type WorkspaceMember,
} from "@autobiz/schemas";
import { SAMPLE_MESSAGE_IDS, SAMPLE_PROJECT_ID, SAMPLE_THREAD_ID } from "@/lib/sample/builder";

export const MOCK_IDS = {
  userAmina: "11111111-1111-4111-8111-111111111111",
  userSara: "11111111-1111-4111-8111-111111111112",
  userJon: "11111111-1111-4111-8111-111111111113",
  wsCrumb: "22222222-2222-4222-8222-222222222221",
  wsStudio: "22222222-2222-4222-8222-222222222222",
  projCrumb: SAMPLE_PROJECT_ID,
  projFlorist: "33333333-3333-4333-8333-333333333332",
  projYoga: "33333333-3333-4333-8333-333333333333",
  projCoffee: "33333333-3333-4333-8333-333333333334",
  projDental: "33333333-3333-4333-8333-333333333335",
  projGrooming: "33333333-3333-4333-8333-333333333336",
  bpCrumbV1: "44444444-4444-4444-8444-444444444441",
  bpCrumbV2: "44444444-4444-4444-8444-444444444442",
  bpCrumbV3: "44444444-4444-4444-8444-444444444443",
  bpFloristV1: "44444444-4444-4444-8444-444444444444",
  bpYogaV1: "44444444-4444-4444-8444-444444444445",
  bpDentalV1: "44444444-4444-4444-8444-444444444446",
  bpGroomingV1: "44444444-4444-4444-8444-444444444447",
  threadCrumbMain: SAMPLE_THREAD_ID,
  threadCrumbPickup: "55555555-5555-4555-8555-555555555552",
  threadFloristMain: "55555555-5555-4555-8555-555555555553",
  threadCrumbSms: "55555555-5555-4555-8555-555555555554",
  threadCrumbHoliday: "55555555-5555-4555-8555-555555555555",
  threadCrumbMenu: "55555555-5555-4555-8555-555555555556",
} as const;

const now = Date.now();
const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();
const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();
const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();
// "Today, 9:12 AM" as in the builder designs (15 minutes ago when it is still earlier than that)
const todayAt912 = (() => {
  const d = new Date(now);
  d.setHours(9, 12, 0, 0);
  return d.getTime() < now ? d.toISOString() : minsAgo(15);
})();
const after = (iso: string, seconds: number) =>
  new Date(new Date(iso).getTime() + seconds * 1000).toISOString();

export const INITIAL_USER: User = {
  id: MOCK_IDS.userAmina,
  name: "Amina Yusuf",
  email: "amina@crumbco.com",
  emailVerified: true,
  image: null,
  termsAcceptedAt: daysAgo(14),
  termsAcceptedIp: "127.0.0.1",
  createdAt: daysAgo(14),
  updatedAt: minsAgo(5),
};

export const INITIAL_WORKSPACES: MeWorkspace[] = [
  {
    id: MOCK_IDS.wsCrumb,
    name: "Crumb & Co.",
    slug: "crumb-co",
    plan: "pro",
    role: "owner",
    createdAt: daysAgo(14),
  },
  {
    id: MOCK_IDS.wsStudio,
    name: "Northside Studio",
    slug: "northside-studio",
    plan: "free",
    role: "editor",
    createdAt: daysAgo(7),
  },
];

const CRUMB_BLUEPRINT_V3: Blueprint = BlueprintSchema.parse({
  appName: "Crumb & Co.",
  summary: "Online store with pre-orders, pickup slots and an order dashboard",
  // One line per role, in role order (shown next to each role in the blueprint view)
  targetUsers: ["Amina · full access", "Kitchen team · 2 people", "Signed-in shoppers"],
  stack: {
    frontend: "Next.js",
    backend: "Convex",
    auth: "Clerk",
  },
  pages: [
    {
      name: "Landing page",
      route: "/",
      purpose: "Hero showcase for daily sourdough bakes, reviews, and seasonal box promo.",
      protected: false,
      components: ["HeroBanner", "MetricsStrip", "FeaturedBakesGrid"],
    },
    {
      name: "Menu & prices",
      route: "/menu",
      purpose: "Browse daily inventory, allergens, and add loaves or pastries to cart.",
      protected: false,
      components: ["CategoryFilter", "ProductCardGrid", "CartDrawer"],
    },
    {
      name: "Holiday Box pre-order",
      route: "/holiday-box",
      purpose: "Limited-edition 300-box seasonal pre-order landing page with live counter.",
      protected: false,
      components: ["BoxShowcase", "RemainingQuotaBadge", "PreOrderForm"],
    },
    {
      name: "Checkout & pickup slot",
      route: "/checkout",
      purpose: "Reserve a morning pickup slot or local Brooklyn delivery window.",
      protected: false,
      components: ["PickupSlotPicker", "OrderSummary", "PaymentStep"],
    },
    {
      name: "Order history",
      route: "/account",
      purpose: "Signed-in customers track active orders and repeat past bakery boxes.",
      protected: true,
      components: ["OrderTimeline", "PastOrdersTable"],
    },
    {
      name: "Today's orders",
      route: "/admin/orders",
      purpose: "Live kitchen queue showing pickup status, revenue totals, and SMS triggers.",
      protected: true,
      components: ["RevenueStatsRow", "LiveOrderQueue", "OrderStatusControls"],
    },
    {
      name: "Oven timer board",
      route: "/admin/oven",
      purpose: "Track active dough batches, oven countdowns, and ready-for-pickup alerts.",
      protected: true,
      components: ["ActiveBatchCards", "BatchTimerBar", "NewBatchModal"],
    },
  ],
  dataModel: [
    {
      table: "Order",
      fields: [
        { name: "id", type: "id", required: true, unique: true },
        { name: "customer", type: "id", required: true },
        { name: "items", type: "json", required: true },
        { name: "total", type: "number", required: true },
        { name: "pickupSlot", type: "id", required: true },
        { name: "status", type: "enum", required: true },
      ],
      relations: ["Order.customer -> Customer.id", "Order.pickupSlot -> PickupSlot.id"],
    },
    {
      table: "Product",
      fields: [
        { name: "id", type: "id", required: true, unique: true },
        { name: "name", type: "string", required: true },
        { name: "price", type: "number", required: true },
        { name: "stock", type: "number", required: true },
        { name: "category", type: "string", required: true },
      ],
      relations: ["OvenBatch.product -> Product.id"],
    },
    {
      table: "Customer",
      fields: [
        { name: "id", type: "id", required: true, unique: true },
        { name: "name", type: "string", required: true },
        { name: "email", type: "string", required: true, unique: true },
        { name: "phone", type: "string", required: false },
      ],
      relations: ["Customer has many Orders"],
    },
    {
      table: "PickupSlot",
      fields: [
        { name: "id", type: "id", required: true, unique: true },
        { name: "startsAt", type: "timestamp", required: true },
        { name: "capacity", type: "number", required: true },
        { name: "booked", type: "number", required: true },
      ],
      relations: ["PickupSlot has many Orders"],
    },
    {
      table: "OvenBatch",
      fields: [
        { name: "id", type: "id", required: true, unique: true },
        { name: "product", type: "id", required: true },
        { name: "startedAt", type: "timestamp", required: true },
        { name: "readyAt", type: "timestamp", required: true },
      ],
      relations: ["OvenBatch.product -> Product.id"],
    },
  ],
  roles: [
    {
      name: "Owner",
      permissions: ["All pages", "edit menu", "refunds"],
    },
    {
      name: "Staff",
      permissions: ["Orders", "oven board", "mark ready"],
    },
    {
      name: "Customer",
      permissions: ["Pre-order", "checkout", "own orders"],
    },
  ],
  features: [
    {
      name: "Real-time pickup slot capacity",
      description: "Prevent double-booking morning pickup windows with atomic Convex mutations.",
      priority: "must",
    },
    {
      name: "Kitchen order & oven timer board",
      description: "Live dashboard for bakers showing active batches and upcoming pickup queues.",
      priority: "must",
    },
    {
      name: "Holiday Box limited pre-orders",
      description: "Dedicated seasonal landing page enforcing a hard cap of 300 holiday boxes.",
      priority: "should",
    },
    {
      name: "SMS order-ready alerts",
      description: "Notify customers automatically when their sourdough box leaves the oven.",
      priority: "could",
    },
  ],
  integrations: ["Stripe Checkout", "Twilio SMS", "Clerk Auth", "Convex Realtime"],
  acceptanceCriteria: [
    "Customers can reserve a pickup slot only when booked < capacity.",
    "Protected /admin/* routes redirect unauthenticated or non-staff users.",
    "Oven timer updates propagate to all kitchen tablets in under 1 second.",
    "Holiday Box pre-order closes automatically once 300 orders are confirmed.",
  ],
});

const CRUMB_BLUEPRINT_V2: Blueprint = BlueprintSchema.parse({
  ...CRUMB_BLUEPRINT_V3,
  summary:
    "Online bakery storefront with daily menu ordering, morning pickup slots, and an order dashboard.",
  pages: CRUMB_BLUEPRINT_V3.pages.filter(
    (p) => p.route !== "/holiday-box" && p.route !== "/admin/oven",
  ),
  // In v2 an order could still be placed without a pickup slot
  dataModel: CRUMB_BLUEPRINT_V3.dataModel
    .filter((t) => t.table !== "OvenBatch")
    .map((t) =>
      t.table === "Order"
        ? {
            ...t,
            fields: t.fields.map((f) => (f.name === "pickupSlot" ? { ...f, required: false } : f)),
          }
        : t,
    ),
});

const CRUMB_BLUEPRINT_V1: Blueprint = BlueprintSchema.parse({
  ...CRUMB_BLUEPRINT_V2,
  summary: "Initial bakery storefront and daily menu catalogue for Crumb & Co.",
  pages: CRUMB_BLUEPRINT_V2.pages.slice(0, 3),
});

const FLORIST_BLUEPRINT_V1: Blueprint = BlueprintSchema.parse({
  appName: "Northside Florist",
  summary: "Local flower shop storefront with custom bouquet builder and same-day delivery.",
  targetUsers: ["Local gift buyers", "Event planners", "Shop florists"],
  stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
  pages: [
    {
      name: "Storefront",
      route: "/",
      purpose: "Seasonal bouquets, delivery cutoff timer, and florist story.",
      protected: false,
      components: ["HeroShowcase", "BouquetGrid"],
    },
    {
      name: "Custom Bouquet",
      route: "/builder",
      purpose: "Pick stems, wrap style, and handwritten note.",
      protected: false,
      components: ["StemSelector", "PriceSummary"],
    },
    {
      name: "Delivery Queue",
      route: "/admin/deliveries",
      purpose: "Driver dispatch board with address routes.",
      protected: true,
      components: ["RouteList", "DeliveryStatusBadge"],
    },
  ],
  dataModel: [
    {
      table: "Bouquet",
      fields: [
        { name: "id", type: "id", required: true, unique: true },
        { name: "title", type: "string", required: true },
        { name: "priceCents", type: "number", required: true },
        { name: "inStock", type: "boolean", required: true },
      ],
      relations: ["OrderItem.bouquetId -> Bouquet.id"],
    },
  ],
  roles: [
    { name: "Owner", permissions: ["Manage catalog", "Dispatch deliveries", "View revenue"] },
    { name: "Customer", permissions: ["Order bouquets", "Track delivery"] },
  ],
  features: [
    {
      name: "Same-day delivery cutoff",
      description: "Automatically switches next available delivery date after 2pm.",
      priority: "must",
    },
    {
      name: "Handwritten card message",
      description: "Optional gift note printed for the florist prep station.",
      priority: "should",
    },
  ],
  integrations: ["Stripe Checkout", "Clerk Auth"],
  acceptanceCriteria: [
    "Orders placed before 2pm offer same-day delivery.",
    "Delivery board requires Florist or Owner role.",
  ],
});

export const INITIAL_PROJECTS: Project[] = [
  {
    id: MOCK_IDS.projCrumb,
    workspaceId: MOCK_IDS.wsCrumb,
    name: "Crumb & Co.",
    description: "Bakery storefront with daily pre-orders, pickup slots, and oven board",
    status: "blueprint_ready",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(12),
    updatedAt: minsAgo(2),
  },
  {
    id: MOCK_IDS.projFlorist,
    workspaceId: MOCK_IDS.wsCrumb,
    name: "Northside Florist",
    description: "Flower shop storefront and same-day bouquet delivery queue",
    status: "approved",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(9),
    updatedAt: minsAgo(18),
  },
  {
    id: MOCK_IDS.projYoga,
    workspaceId: MOCK_IDS.wsCrumb,
    name: "Hale Yoga Studio",
    description: "Class booking calendar, drop-in passes, and instructor roster",
    status: "approved",
    createdBy: MOCK_IDS.userSara,
    createdAt: daysAgo(7),
    updatedAt: hoursAgo(1),
  },
  {
    id: MOCK_IDS.projCoffee,
    workspaceId: MOCK_IDS.wsCrumb,
    name: "Ridge Coffee Roasters",
    description: "Weekly roast subscription store — ready for your first prompt",
    status: "draft",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(2),
    updatedAt: hoursAgo(20),
  },
  {
    id: MOCK_IDS.projDental,
    workspaceId: MOCK_IDS.wsCrumb,
    name: "Lumen Dental",
    description: "Clinic appointment site with patient intake and reminders",
    status: "blueprint_ready",
    createdBy: MOCK_IDS.userSara,
    createdAt: daysAgo(5),
    updatedAt: hoursAgo(3),
  },
  {
    id: MOCK_IDS.projGrooming,
    workspaceId: MOCK_IDS.wsCrumb,
    name: "Pawprint Grooming",
    description: "Pet grooming booking portal and retail treat shop",
    status: "approved",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(10),
    updatedAt: daysAgo(4),
  },
];

export const INITIAL_BLUEPRINTS: BlueprintRecord[] = [
  {
    id: MOCK_IDS.bpCrumbV3,
    projectId: MOCK_IDS.projCrumb,
    version: 3,
    status: "draft",
    sourcePrompt:
      "Add the Holiday Box pre-order page and an oven timer board for the kitchen staff, and make pickupSlot required on every order.",
    content: CRUMB_BLUEPRINT_V3,
    createdBy: MOCK_IDS.userAmina,
    createdAt: minsAgo(10),
    approvedAt: null,
  },
  {
    id: MOCK_IDS.bpCrumbV2,
    projectId: MOCK_IDS.projCrumb,
    version: 2,
    status: "superseded",
    sourcePrompt: "Add morning pickup slots and an admin orders queue.",
    content: CRUMB_BLUEPRINT_V2,
    createdBy: MOCK_IDS.userAmina,
    createdAt: hoursAgo(3),
    approvedAt: null,
  },
  {
    id: MOCK_IDS.bpCrumbV1,
    projectId: MOCK_IDS.projCrumb,
    version: 1,
    status: "superseded",
    sourcePrompt: "Build an order dashboard and online storefront for my bakery, Crumb & Co.",
    content: CRUMB_BLUEPRINT_V1,
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(1),
    approvedAt: null,
  },
  {
    id: MOCK_IDS.bpFloristV1,
    projectId: MOCK_IDS.projFlorist,
    version: 1,
    status: "approved",
    sourcePrompt: "Build a flower shop with custom bouquet builder and same-day delivery.",
    content: FLORIST_BLUEPRINT_V1,
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(5),
    approvedAt: daysAgo(4),
  },
  {
    id: MOCK_IDS.bpYogaV1,
    projectId: MOCK_IDS.projYoga,
    version: 1,
    status: "approved",
    sourcePrompt: "Class booking portal for Hale Yoga Studio.",
    content: {
      ...FLORIST_BLUEPRINT_V1,
      appName: "Hale Yoga Studio",
      summary: "Boutique yoga studio schedule, class booking, and membership passes.",
    },
    createdBy: MOCK_IDS.userSara,
    createdAt: daysAgo(4),
    approvedAt: daysAgo(3),
  },
  {
    id: MOCK_IDS.bpDentalV1,
    projectId: MOCK_IDS.projDental,
    version: 1,
    status: "draft",
    sourcePrompt: "Patient appointment booking portal for Lumen Dental.",
    content: {
      ...FLORIST_BLUEPRINT_V1,
      appName: "Lumen Dental",
      summary: "Dental clinic booking portal with hygienist calendars and intake forms.",
    },
    createdBy: MOCK_IDS.userSara,
    createdAt: hoursAgo(4),
    approvedAt: null,
  },
  {
    id: MOCK_IDS.bpGroomingV1,
    projectId: MOCK_IDS.projGrooming,
    version: 1,
    status: "approved",
    sourcePrompt: "Pet grooming booking and treat shop for Pawprint Grooming.",
    content: {
      ...FLORIST_BLUEPRINT_V1,
      appName: "Pawprint Grooming",
      summary: "Pet grooming appointment scheduling and organic treat storefront.",
    },
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(6),
    approvedAt: daysAgo(5),
  },
];

export const INITIAL_THREADS: ChatThread[] = [
  {
    id: MOCK_IDS.threadCrumbMain,
    projectId: MOCK_IDS.projCrumb,
    title: "Crumb & Co. dashboard",
    createdBy: MOCK_IDS.userAmina,
    createdAt: minsAgo(0),
  },
  {
    id: MOCK_IDS.threadCrumbPickup,
    projectId: MOCK_IDS.projCrumb,
    title: "Pickup times page",
    createdBy: MOCK_IDS.userAmina,
    createdAt: hoursAgo(2),
  },
  // Thread titles and ages follow the sidebar in the design exports
  {
    id: MOCK_IDS.threadCrumbSms,
    projectId: MOCK_IDS.projCrumb,
    title: "SMS order alerts",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(1),
  },
  {
    id: MOCK_IDS.threadCrumbHoliday,
    projectId: MOCK_IDS.projCrumb,
    title: "Holiday pre-order form",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(7),
  },
  {
    id: MOCK_IDS.threadCrumbMenu,
    projectId: MOCK_IDS.projCrumb,
    title: "Menu price update",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(12),
  },
  {
    id: MOCK_IDS.threadFloristMain,
    projectId: MOCK_IDS.projFlorist,
    title: "Bouquet storefront blueprint",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(5),
  },
];

const M = SAMPLE_MESSAGE_IDS;

// Sample transcript of the Crumb & Co. dashboard thread: five exchanges, the live build last.
// lib/sample/builder.ts adds the tool steps, cards and chips for these message ids.
const crumbMainMessage = (
  id: string,
  role: ChatMessage["role"],
  content: string,
  createdAt: string,
): ChatMessage => ({
  id,
  threadId: MOCK_IDS.threadCrumbMain,
  role,
  content,
  runId: null,
  attachments: [],
  element: null,
  createdAt,
});

export const INITIAL_MESSAGES: ChatMessage[] = [
  crumbMainMessage(
    M.questionsPrompt,
    "user",
    "I want an online store for Crumb & Co. so people can pre-order our Holiday Box.",
    daysAgo(3),
  ),
  crumbMainMessage(
    M.questionsReply,
    "assistant",
    "Happy to help. Before I build anything, tell me a bit about Crumb & Co. and what you hope this will change for you.",
    after(daysAgo(3), 8),
  ),
  crumbMainMessage(
    M.planPrompt,
    "user",
    "Phone orders eat my mornings. It's me and two staff, and I want pickup slots so the 7am line goes away.",
    after(daysAgo(3), 600),
  ),
  crumbMainMessage(
    M.planReply,
    "assistant",
    "I turned your answers into a plan: 7 pages, 5 data tables and 3 roles. Have a look on the right. Nothing gets built until you approve it.",
    after(daysAgo(3), 640),
  ),
  crumbMainMessage(M.fixPrompt, "user", "Add pickup times to the checkout page", daysAgo(1)),
  crumbMainMessage(
    M.fixReply,
    "assistant",
    "I hit a build error after adding pickup times, so I'm fixing it in the background. You don't need to do anything. I'll stop after 3 tries and roll back if it doesn't work.",
    after(daysAgo(1), 20),
  ),
  crumbMainMessage(M.mobilePrompt, "user", "Make it work on phones too.", hoursAgo(20)),
  crumbMainMessage(
    M.mobileReply,
    "assistant",
    "Your mobile layout is ready: a sticky Order button, larger tap targets and a single-column menu. Rotate the phone to check landscape.",
    after(hoursAgo(20), 30),
  ),
  crumbMainMessage(
    M.dashboardPrompt,
    "user",
    "Build an order dashboard for my bakery, Crumb & Co. Show today's orders, revenue and what's left in the oven. Keep it red and white.",
    todayAt912,
  ),
  crumbMainMessage(
    M.dashboardReply,
    "assistant",
    "On it. I'm building a single-page dashboard with an order queue, today's totals and an oven timer board, priced from your CSV.",
    after(todayAt912, 3),
  ),
  {
    id: "66666666-6666-4666-8666-666666666663",
    threadId: MOCK_IDS.threadCrumbPickup,
    role: "user",
    content: "How should morning pickup slots handle rush hour between 7am and 9am?",
    runId: null,
    attachments: [],
    element: null,
    createdAt: daysAgo(1),
  },
  {
    id: "66666666-6666-4666-8666-666666666664",
    threadId: MOCK_IDS.threadCrumbPickup,
    role: "assistant",
    content:
      "I modeled PickupSlot with a per-slot capacity and booked counter so checkout enforces limits atomically in Convex.",
    runId: null,
    attachments: [],
    element: null,
    createdAt: daysAgo(1),
  },
];

export const INITIAL_MEMBERS: WorkspaceMember[] = [
  {
    id: "77777777-7777-4777-8777-777777777771",
    workspaceId: MOCK_IDS.wsCrumb,
    userId: MOCK_IDS.userAmina,
    role: "owner",
    joinedAt: daysAgo(14),
    user: {
      id: MOCK_IDS.userAmina,
      name: "Amina Yusuf",
      email: "amina@crumbco.com",
      image: null,
    },
  },
  {
    id: "77777777-7777-4777-8777-777777777772",
    workspaceId: MOCK_IDS.wsCrumb,
    userId: MOCK_IDS.userSara,
    role: "editor",
    joinedAt: daysAgo(9),
    user: {
      id: MOCK_IDS.userSara,
      name: "Sara Reyes",
      email: "sara@crumbco.com",
      image: null,
    },
  },
  {
    id: "77777777-7777-4777-8777-777777777773",
    workspaceId: MOCK_IDS.wsCrumb,
    userId: MOCK_IDS.userJon,
    role: "viewer",
    joinedAt: daysAgo(4),
    user: {
      id: MOCK_IDS.userJon,
      name: "Jon Mercer",
      email: "jon@crumbco.com",
      image: null,
    },
  },
];

export const INITIAL_INVITATIONS: WorkspaceInvitation[] = [
  {
    id: "88888888-8888-4888-8888-888888888881",
    workspaceId: MOCK_IDS.wsCrumb,
    email: "nadia@crumbco.com",
    role: "editor",
    status: "pending",
    expiresAt: new Date(now + 6 * 86_400_000).toISOString(),
    inviterId: MOCK_IDS.userAmina,
  },
];

export const INITIAL_CREDENTIALS: ApiCredential[] = [
  {
    id: "99999999-9999-4999-8999-999999999991",
    workspaceId: MOCK_IDS.wsCrumb,
    provider: "OpenRouter",
    label: "Primary blueprint model key",
    last4: "4f2a",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(12),
  },
  {
    id: "99999999-9999-4999-8999-999999999992",
    workspaceId: MOCK_IDS.wsCrumb,
    provider: "Vercel",
    label: "Deployment token",
    last4: "91bd",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(8),
  },
  {
    id: "99999999-9999-4999-8999-999999999993",
    workspaceId: MOCK_IDS.wsCrumb,
    provider: "Clerk",
    label: "Generated app auth secret",
    last4: "c03e",
    createdBy: MOCK_IDS.userAmina,
    createdAt: daysAgo(3),
  },
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
    workspaceId: MOCK_IDS.wsCrumb,
    actorId: MOCK_IDS.userAmina,
    action: "blueprint.generated",
    targetType: "blueprint",
    targetId: MOCK_IDS.bpCrumbV3,
    metadata: { project: "Crumb & Co.", version: 3 },
    timestamp: minsAgo(10),
  },
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2",
    workspaceId: MOCK_IDS.wsCrumb,
    actorId: MOCK_IDS.userAmina,
    action: "credential.created",
    targetType: "api_credential",
    targetId: "99999999-9999-4999-8999-999999999991",
    metadata: { provider: "OpenRouter", last4: "4f2a" },
    timestamp: hoursAgo(2),
  },
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3",
    workspaceId: MOCK_IDS.wsCrumb,
    actorId: MOCK_IDS.userAmina,
    action: "member.invited",
    targetType: "workspace_invitation",
    targetId: "88888888-8888-4888-8888-888888888881",
    metadata: { email: "nadia@crumbco.com", role: "editor" },
    timestamp: hoursAgo(18),
  },
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4",
    workspaceId: MOCK_IDS.wsCrumb,
    actorId: MOCK_IDS.userAmina,
    action: "blueprint.approved",
    targetType: "blueprint",
    targetId: MOCK_IDS.bpFloristV1,
    metadata: { project: "Northside Florist", version: 1 },
    timestamp: daysAgo(4),
  },
];
