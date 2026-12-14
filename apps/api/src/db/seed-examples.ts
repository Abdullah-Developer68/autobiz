// Six global example blueprints used for pgvector retrieval seeding (SPEC Section 6).
import type { Blueprint } from "@autobiz/types";

export type ExampleBlueprintSeed = {
  sourceId: string;
  samplePrompt: string;
  blueprint: Blueprint;
};

export const EXAMPLE_BLUEPRINT_SEEDS: ExampleBlueprintSeed[] = [
  {
    sourceId: "example:bakery-storefront",
    samplePrompt:
      "Build an online storefront for an artisan neighborhood bakery where customers browse daily pastries, customize celebration cakes, and schedule pickup time slots.",
    blueprint: {
      appName: "CrumbCraft Bakery",
      summary:
        "An artisan bakery storefront enabling customers to browse daily bakes, customize celebration cakes, pay online, and pick scheduled store pickup slots while bakers manage daily inventory.",
      targetUsers: ["Local bakery customers", "Event cake buyers", "Bakery staff and bakers"],
      stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
      pages: [
        {
          name: "Storefront Catalog",
          route: "/",
          purpose: "Showcase featured daily pastries, categories, and pickup availability",
          protected: false,
          components: ["HeroBanner", "CategoryFilter", "ProductGrid", "PickupSlotBadge"],
        },
        {
          name: "Custom Cake Builder",
          route: "/custom-cakes",
          purpose: "Let customers pick cake size, flavor, frosting, inscription, and pickup date",
          protected: false,
          components: ["CakeStepForm", "PriceEstimateCard", "AllergenNotice"],
        },
        {
          name: "Checkout & Pickup",
          route: "/checkout",
          purpose: "Review cart items, pick a 30-minute pickup window, and pay via Stripe",
          protected: true,
          components: ["CartSummary", "PickupSlotPicker", "StripeCheckoutButton"],
        },
        {
          name: "Baker Operations Dashboard",
          route: "/admin/orders",
          purpose: "Track incoming orders, mark batches baked/ready, and toggle sold-out items",
          protected: true,
          components: ["OrderQueueTable", "InventoryToggleList", "DailyBakeSheet"],
        },
      ],
      dataModel: [
        {
          table: "products",
          fields: [
            { name: "name", type: "string", required: true },
            { name: "slug", type: "string", required: true, unique: true },
            { name: "category", type: "string", required: true },
            { name: "priceCents", type: "number", required: true },
            { name: "dailyStock", type: "number", required: true },
            { name: "allergens", type: "array<string>", required: true },
            { name: "available", type: "boolean", required: true },
          ],
          relations: ["hasMany orderItems"],
        },
        {
          table: "orders",
          fields: [
            { name: "customerId", type: "string", required: true },
            { name: "pickupSlot", type: "string", required: true },
            { name: "totalCents", type: "number", required: true },
            { name: "status", type: "string", required: true },
            { name: "stripePaymentIntentId", type: "string", required: false },
          ],
          relations: ["belongsTo user", "hasMany orderItems"],
        },
        {
          table: "orderItems",
          fields: [
            { name: "orderId", type: "id<orders>", required: true },
            { name: "productId", type: "id<products>", required: true },
            { name: "quantity", type: "number", required: true },
            { name: "customNote", type: "string", required: false },
          ],
          relations: ["belongsTo orders", "belongsTo products"],
        },
      ],
      roles: [
        { name: "customer", permissions: ["browse_catalog", "place_order", "view_own_orders"] },
        {
          name: "baker",
          permissions: ["manage_products", "update_daily_stock", "update_order_status"],
        },
      ],
      features: [
        {
          name: "Real-Time Daily Stock",
          description: "Live Convex inventory counts automatically hide sold-out pastries.",
          priority: "must",
        },
        {
          name: "Scheduled Pickup Windows",
          description: "Capacity-limited 30-minute pickup slots prevent front-counter bottlenecks.",
          priority: "must",
        },
        {
          name: "Custom Cake Configurator",
          description: "Interactive form with dynamic pricing for tiered celebration cakes.",
          priority: "should",
        },
        {
          name: "Order Ready SMS/Email",
          description: "Notify customers automatically when bakers mark an order ready.",
          priority: "could",
        },
      ],
      integrations: ["Stripe Checkout", "Resend transactional email"],
      acceptanceCriteria: [
        "Customers can filter pastries by category and add items to cart without signing in.",
        "Checkout blocks selection of pickup windows that have reached max order capacity.",
        "Bakers updating an order status to ready updates the customer's order view in real time.",
      ],
    },
  },
  {
    sourceId: "example:gym-class-booking",
    samplePrompt:
      "Create a boutique gym and fitness studio app where members book spin and yoga classes, join waitlists, track class credits, and coaches view attendance rosters.",
    blueprint: {
      appName: "PulseFit Studio",
      summary:
        "A boutique fitness studio platform for booking scheduled group classes, managing credit packs and memberships, handling waitlists, and letting coaches check in attendees.",
      targetUsers: ["Gym members", "Fitness instructors", "Studio managers"],
      stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
      pages: [
        {
          name: "Weekly Class Schedule",
          route: "/",
          purpose: "Browse upcoming classes by day, modality, and instructor with live seat counts",
          protected: false,
          components: ["WeekDateStrip", "ModalityFilter", "ClassSessionCard"],
        },
        {
          name: "Member Dashboard",
          route: "/dashboard",
          purpose: "View upcoming bookings, waitlist position, and remaining class credits",
          protected: true,
          components: ["CreditBalanceBanner", "UpcomingBookingsList", "AttendanceHistory"],
        },
        {
          name: "Membership & Packs",
          route: "/plans",
          purpose: "Purchase monthly unlimited plans or 5/10/20 class credit packs",
          protected: true,
          components: ["PlanComparisonGrid", "BillingPortalButton"],
        },
        {
          name: "Coach Roster & Check-In",
          route: "/coach/roster",
          purpose: "Check in arriving members and manage late cancellations or walk-ins",
          protected: true,
          components: ["ClassRosterTable", "CheckInToggle", "WaitlistPromoteButton"],
        },
      ],
      dataModel: [
        {
          table: "classSessions",
          fields: [
            { name: "title", type: "string", required: true },
            { name: "modality", type: "string", required: true },
            { name: "instructorId", type: "string", required: true },
            { name: "startsAt", type: "number", required: true },
            { name: "durationMinutes", type: "number", required: true },
            { name: "capacity", type: "number", required: true },
            { name: "bookedCount", type: "number", required: true },
          ],
          relations: ["hasMany bookings"],
        },
        {
          table: "bookings",
          fields: [
            { name: "sessionId", type: "id<classSessions>", required: true },
            { name: "memberId", type: "string", required: true },
            { name: "status", type: "string", required: true },
            { name: "waitlistPosition", type: "number", required: false },
            { name: "checkedInAt", type: "number", required: false },
          ],
          relations: ["belongsTo classSessions", "belongsTo memberProfiles"],
        },
        {
          table: "memberProfiles",
          fields: [
            { name: "clerkUserId", type: "string", required: true, unique: true },
            { name: "creditsRemaining", type: "number", required: true },
            { name: "membershipTier", type: "string", required: true },
          ],
          relations: ["hasMany bookings"],
        },
      ],
      roles: [
        { name: "member", permissions: ["view_schedule", "book_class", "cancel_own_booking"] },
        { name: "coach", permissions: ["view_roster", "check_in_members", "promote_waitlist"] },
        { name: "admin", permissions: ["manage_sessions", "manage_plans", "manage_coaches"] },
      ],
      features: [
        {
          name: "Atomic Seat Booking",
          description: "Convex mutations guarantee no class is overbooked beyond capacity.",
          priority: "must",
        },
        {
          name: "Auto-Promoting Waitlist",
          description: "When a member cancels, the first waitlisted member is promoted automatically.",
          priority: "must",
        },
        {
          name: "Credit Pack Ledger",
          description: "Deducts a credit on booking and refunds it for cancellations 12+ hours ahead.",
          priority: "should",
        },
        {
          name: "Calendar Sync Export",
          description: "Generates ICS invites for booked sessions.",
          priority: "could",
        },
      ],
      integrations: ["Stripe Subscriptions", "Resend booking confirmations"],
      acceptanceCriteria: [
        "Booking a class with available seats decrements credits and increments bookedCount atomically.",
        "Booking a full class places the member on the waitlist in FIFO order.",
        "Coaches can mark members checked in from the roster page with live updates.",
      ],
    },
  },
  {
    sourceId: "example:saas-crm",
    samplePrompt:
      "Build a lightweight B2B SaaS CRM for small sales teams to manage company accounts, contacts, Kanban deal pipelines, activity notes, and revenue forecasts.",
    blueprint: {
      appName: "PipelineFlow CRM",
      summary:
        "A collaborative B2B sales CRM with company and contact directories, a drag-and-drop Kanban deal pipeline, activity timelines, and weighted revenue forecasting.",
      targetUsers: ["Account executives", "Sales managers", "Founders running B2B sales"],
      stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
      pages: [
        {
          name: "Deal Pipeline Board",
          route: "/pipeline",
          purpose: "Drag deals across customizable stages and inspect weighted pipeline value",
          protected: true,
          components: ["StageKanbanBoard", "DealCard", "PipelineForecastBar"],
        },
        {
          name: "Companies & Contacts",
          route: "/contacts",
          purpose: "Search, filter, and create B2B accounts and decision-maker contacts",
          protected: true,
          components: ["ContactSearchTable", "CompanyCreateModal", "CsvImportDrawer"],
        },
        {
          name: "Deal Detail Workspace",
          route: "/deals/[dealId]",
          purpose: "Log calls, emails, tasks, and follow-ups tied to a specific opportunity",
          protected: true,
          components: ["DealSummaryHeader", "ActivityTimeline", "FollowUpTaskForm"],
        },
        {
          name: "Revenue Analytics",
          route: "/analytics",
          purpose: "View win rates, cycle times, and monthly closed-won vs forecast charts",
          protected: true,
          components: ["KpiStatRow", "ForecastChart", "RepLeaderboard"],
        },
      ],
      dataModel: [
        {
          table: "companies",
          fields: [
            { name: "orgId", type: "string", required: true },
            { name: "name", type: "string", required: true },
            { name: "domain", type: "string", required: false },
            { name: "industry", type: "string", required: false },
          ],
          relations: ["hasMany contacts", "hasMany deals"],
        },
        {
          table: "contacts",
          fields: [
            { name: "orgId", type: "string", required: true },
            { name: "companyId", type: "id<companies>", required: true },
            { name: "fullName", type: "string", required: true },
            { name: "email", type: "string", required: true },
            { name: "title", type: "string", required: false },
          ],
          relations: ["belongsTo companies"],
        },
        {
          table: "deals",
          fields: [
            { name: "orgId", type: "string", required: true },
            { name: "companyId", type: "id<companies>", required: true },
            { name: "ownerId", type: "string", required: true },
            { name: "title", type: "string", required: true },
            { name: "stage", type: "string", required: true },
            { name: "valueCents", type: "number", required: true },
            { name: "probability", type: "number", required: true },
            { name: "expectedCloseDate", type: "string", required: false },
          ],
          relations: ["belongsTo companies", "hasMany activities"],
        },
        {
          table: "activities",
          fields: [
            { name: "dealId", type: "id<deals>", required: true },
            { name: "authorId", type: "string", required: true },
            { name: "kind", type: "string", required: true },
            { name: "body", type: "string", required: true },
            { name: "dueAt", type: "number", required: false },
          ],
          relations: ["belongsTo deals"],
        },
      ],
      roles: [
        { name: "sales_rep", permissions: ["manage_own_deals", "manage_contacts", "log_activities"] },
        {
          name: "sales_manager",
          permissions: ["manage_all_deals", "view_team_analytics", "configure_stages"],
        },
      ],
      features: [
        {
          name: "Real-Time Kanban Pipeline",
          description: "Moving a deal between stages updates forecast totals live for the team.",
          priority: "must",
        },
        {
          name: "Unified Activity Timeline",
          description: "Chronological feed of calls, notes, and follow-up tasks per deal.",
          priority: "must",
        },
        {
          name: "Weighted Forecast Dashboard",
          description: "Calculates expected revenue from deal value multiplied by stage probability.",
          priority: "should",
        },
        {
          name: "CSV Contact Importer",
          description: "Bulk upload leads from spreadsheets with duplicate email detection.",
          priority: "could",
        },
      ],
      integrations: ["Clerk Organizations", "Slack deal-won webhook", "Resend reminders"],
      acceptanceCriteria: [
        "All queries are scoped to the signed-in Clerk organization so workspaces never leak data.",
        "Dragging a deal card to a new stage persists the change and recalculates weighted totals.",
        "Users can filter contacts by company or search term in under 200ms.",
      ],
    },
  },
  {
    sourceId: "example:clinic-appointments",
    samplePrompt:
      "Build a clinic appointment booking and patient portal where patients choose a doctor, book time slots, complete intake forms, and receptionists manage daily schedules.",
    blueprint: {
      appName: "CareSlot Clinic",
      summary:
        "A clinic scheduling and patient intake platform allowing patients to browse physicians, book or reschedule appointments, submit intake details, and help front-desk staff run daily schedules.",
      targetUsers: ["Patients", "Doctors and clinicians", "Clinic receptionists"],
      stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
      pages: [
        {
          name: "Doctor Directory & Booking",
          route: "/",
          purpose: "Browse clinicians by specialty and view open appointment slots",
          protected: false,
          components: ["SpecialtyFilter", "DoctorProfileCard", "SlotAvailabilityPicker"],
        },
        {
          name: "Patient Appointments Portal",
          route: "/patient/appointments",
          purpose: "View upcoming visits, complete intake forms, or reschedule/cancel",
          protected: true,
          components: ["AppointmentCardList", "IntakeFormModal", "RescheduleDialog"],
        },
        {
          name: "Clinician Day View",
          route: "/doctor/schedule",
          purpose: "Review today's booked patients, intake summaries, and visit statuses",
          protected: true,
          components: ["DailyAgendaTimeline", "IntakeSummaryDrawer", "VisitStatusControls"],
        },
        {
          name: "Reception Desk Console",
          route: "/admin/desk",
          purpose: "Check in arriving patients, block doctor time off, and book phone-in visits",
          protected: true,
          components: ["MultiDoctorCalendar", "WalkInBookingForm", "CheckInQueue"],
        },
      ],
      dataModel: [
        {
          table: "doctors",
          fields: [
            { name: "clerkUserId", type: "string", required: true, unique: true },
            { name: "fullName", type: "string", required: true },
            { name: "specialty", type: "string", required: true },
            { name: "slotDurationMinutes", type: "number", required: true },
            { name: "active", type: "boolean", required: true },
          ],
          relations: ["hasMany appointments"],
        },
        {
          table: "appointments",
          fields: [
            { name: "doctorId", type: "id<doctors>", required: true },
            { name: "patientUserId", type: "string", required: true },
            { name: "startsAt", type: "number", required: true },
            { name: "endsAt", type: "number", required: true },
            { name: "reasonForVisit", type: "string", required: true },
            { name: "status", type: "string", required: true },
          ],
          relations: ["belongsTo doctors", "hasOne intakeForms"],
        },
        {
          table: "intakeForms",
          fields: [
            { name: "appointmentId", type: "id<appointments>", required: true, unique: true },
            { name: "allergies", type: "string", required: false },
            { name: "medications", type: "string", required: false },
            { name: "insuranceProvider", type: "string", required: false },
            { name: "submittedAt", type: "number", required: true },
          ],
          relations: ["belongsTo appointments"],
        },
      ],
      roles: [
        { name: "patient", permissions: ["book_appointment", "manage_own_visits", "submit_intake"] },
        { name: "doctor", permissions: ["view_assigned_visits", "update_visit_status"] },
        { name: "receptionist", permissions: ["manage_all_visits", "manage_doctor_availability"] },
      ],
      features: [
        {
          name: "Conflict-Free Slot Booking",
          description: "Prevents double-booking any doctor's overlapping time interval.",
          priority: "must",
        },
        {
          name: "Digital Patient Intake",
          description: "Patients submit symptoms, allergies, and insurance details before arrival.",
          priority: "must",
        },
        {
          name: "Appointment Reminders",
          description: "Automated 24-hour email reminders reduce no-shows.",
          priority: "should",
        },
        {
          name: "Self-Service Rescheduling",
          description: "Patients can move visits up to 4 hours prior without calling reception.",
          priority: "could",
        },
      ],
      integrations: ["Resend appointment reminders", "Twilio SMS notifications"],
      acceptanceCriteria: [
        "Two patients attempting to book the same doctor slot simultaneously cannot double-book.",
        "Patients can only view their own appointments and intake forms.",
        "Receptionists can check in a patient and clinicians immediately see the checked-in badge.",
      ],
    },
  },
  {
    sourceId: "example:restaurant-ordering",
    samplePrompt:
      "Create a restaurant online ordering and kitchen queue app with categorized menus, item modifiers, dine-in QR table ordering, pickup checkout, and a live kitchen display screen.",
    blueprint: {
      appName: "BistroDirect",
      summary:
        "A direct restaurant ordering platform supporting customizable menu items, pickup and QR table orders, online checkout, and a real-time kitchen display board for chefs.",
      targetUsers: ["Diners ordering pickup or dine-in", "Kitchen chefs", "Restaurant managers"],
      stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
      pages: [
        {
          name: "Interactive Menu",
          route: "/",
          purpose: "Browse dishes by section, dietary tags, and customize modifiers",
          protected: false,
          components: ["MenuSectionNav", "DietaryTagFilter", "DishCard", "ModifierModal"],
        },
        {
          name: "Cart & Order Status",
          route: "/orders/[orderId]",
          purpose: "Track live kitchen preparation status from received to ready",
          protected: false,
          components: ["OrderProgressStepper", "OrderReceiptCard", "PickupInstructions"],
        },
        {
          name: "Kitchen Display System",
          route: "/kitchen",
          purpose: "Show incoming order tickets sorted by age with one-tap status progression",
          protected: true,
          components: ["KitchenTicketGrid", "TicketTimerBadge", "BumpOrderButton"],
        },
        {
          name: "Menu & Store Admin",
          route: "/admin/menu",
          purpose: "Edit menu prices, 86 unavailable items, and configure prep-time estimates",
          protected: true,
          components: ["MenuItemEditor", "AvailabilitySwitchList", "PrepTimeSetting"],
        },
      ],
      dataModel: [
        {
          table: "menuItems",
          fields: [
            { name: "name", type: "string", required: true },
            { name: "section", type: "string", required: true },
            { name: "description", type: "string", required: true },
            { name: "priceCents", type: "number", required: true },
            { name: "dietaryTags", type: "array<string>", required: true },
            { name: "modifiersJson", type: "string", required: false },
            { name: "inStock", type: "boolean", required: true },
          ],
          relations: ["hasMany orderLines"],
        },
        {
          table: "restaurantOrders",
          fields: [
            { name: "orderNumber", type: "string", required: true, unique: true },
            { name: "orderType", type: "string", required: true },
            { name: "tableCode", type: "string", required: false },
            { name: "customerName", type: "string", required: true },
            { name: "status", type: "string", required: true },
            { name: "totalCents", type: "number", required: true },
          ],
          relations: ["hasMany orderLines"],
        },
        {
          table: "orderLines",
          fields: [
            { name: "orderId", type: "id<restaurantOrders>", required: true },
            { name: "menuItemId", type: "id<menuItems>", required: true },
            { name: "quantity", type: "number", required: true },
            { name: "selectedModifiers", type: "array<string>", required: true },
            { name: "kitchenNote", type: "string", required: false },
          ],
          relations: ["belongsTo restaurantOrders", "belongsTo menuItems"],
        },
      ],
      roles: [
        { name: "diner", permissions: ["browse_menu", "place_order", "track_order"] },
        { name: "kitchen_staff", permissions: ["view_kitchen_queue", "advance_order_status"] },
        { name: "manager", permissions: ["edit_menu", "toggle_item_stock", "view_sales_summary"] },
      ],
      features: [
        {
          name: "Modifier & Dietary Customization",
          description: "Supports add-ons, spice levels, and dietary filters like vegan or gluten-free.",
          priority: "must",
        },
        {
          name: "Live Kitchen Display Board",
          description: "New paid orders appear immediately on the kitchen screen without refresh.",
          priority: "must",
        },
        {
          name: "Live Diner Status Tracker",
          description: "Shows queued, preparing, and ready stages synced in real time via Convex.",
          priority: "should",
        },
        {
          name: "QR Table Ordering Mode",
          description: "Attaches a table code automatically when opened via table QR URL.",
          priority: "could",
        },
      ],
      integrations: ["Stripe Checkout", "Resend order receipts"],
      acceptanceCriteria: [
        "Marking a dish out of stock disables its add-to-cart button on open customer screens.",
        "Advancing a ticket on the kitchen board immediately updates the diner's order tracker.",
        "Modifier surcharges are included accurately in the final order total.",
      ],
    },
  },
  {
    sourceId: "example:freelancer-portfolio",
    samplePrompt:
      "Build a freelancer portfolio and client inquiry platform with filterable project case studies, service packages, a discovery call booking form, and an admin CMS for publishing work.",
    blueprint: {
      appName: "CraftFolio",
      summary:
        "A freelancer portfolio and client booking site showcasing filterable case studies, transparent service packages, an inquiry intake pipeline, and a built-in CMS dashboard.",
      targetUsers: ["Prospective freelance clients", "Freelance designer or developer"],
      stack: { frontend: "Next.js", backend: "Convex", auth: "Clerk" },
      pages: [
        {
          name: "Portfolio Home",
          route: "/",
          purpose: "Present freelancer bio, featured case studies, testimonials, and clear CTA",
          protected: false,
          components: ["HeroIntro", "FeaturedWorkGrid", "TestimonialsStrip", "BookCallCta"],
        },
        {
          name: "Case Study Detail",
          route: "/work/[slug]",
          purpose: "Deep dive into problem, process, deliverables, and measurable results",
          protected: false,
          components: ["CaseStudyHero", "MetricHighlights", "GalleryCarousel", "NextProjectLink"],
        },
        {
          name: "Services & Inquiry",
          route: "/hire",
          purpose: "Display fixed-scope packages and capture qualified client project inquiries",
          protected: false,
          components: ["ServicePackageCards", "InquiryIntakeForm", "AvailabilityBanner"],
        },
        {
          name: "Owner Studio CMS",
          route: "/studio",
          purpose: "Publish or edit case studies and triage incoming client leads",
          protected: true,
          components: ["CaseStudyEditor", "LeadInboxTable", "AvailabilityToggle"],
        },
      ],
      dataModel: [
        {
          table: "caseStudies",
          fields: [
            { name: "slug", type: "string", required: true, unique: true },
            { name: "title", type: "string", required: true },
            { name: "clientName", type: "string", required: true },
            { name: "category", type: "string", required: true },
            { name: "summary", type: "string", required: true },
            { name: "bodyMarkdown", type: "string", required: true },
            { name: "published", type: "boolean", required: true },
          ],
          relations: ["hasMany testimonials"],
        },
        {
          table: "servicePackages",
          fields: [
            { name: "name", type: "string", required: true },
            { name: "startingPriceUsd", type: "number", required: true },
            { name: "timelineWeeks", type: "number", required: true },
            { name: "deliverables", type: "array<string>", required: true },
          ],
          relations: ["hasMany inquiries"],
        },
        {
          table: "inquiries",
          fields: [
            { name: "clientName", type: "string", required: true },
            { name: "clientEmail", type: "string", required: true },
            { name: "packageId", type: "id<servicePackages>", required: false },
            { name: "budgetRange", type: "string", required: true },
            { name: "projectBrief", type: "string", required: true },
            { name: "status", type: "string", required: true },
          ],
          relations: ["belongsTo servicePackages"],
        },
      ],
      roles: [
        { name: "visitor", permissions: ["view_portfolio", "submit_inquiry"] },
        { name: "owner", permissions: ["manage_case_studies", "manage_packages", "triage_inquiries"] },
      ],
      features: [
        {
          name: "Filterable Case Study Showcase",
          description: "Visitors filter published work by category and inspect full project breakdowns.",
          priority: "must",
        },
        {
          name: "Structured Client Inquiry Intake",
          description: "Captures budget, timeline, and brief directly into the owner's lead inbox.",
          priority: "must",
        },
        {
          name: "Built-In Portfolio CMS",
          description: "Create, draft, and publish new case studies without redeploying.",
          priority: "should",
        },
        {
          name: "Live Booking Availability Badge",
          description: "Displays current monthly booking status toggled from the studio dashboard.",
          priority: "could",
        },
      ],
      integrations: ["Resend inquiry notifications", "Cal.com discovery call embed"],
      acceptanceCriteria: [
        "Unpublished draft case studies never appear on public portfolio routes.",
        "Submitting the inquiry form saves the lead in Convex and notifies the owner.",
        "Only the authenticated owner can access /studio and update portfolio records.",
      ],
    },
  },
];

export function serializeExampleForEmbedding(seed: ExampleBlueprintSeed): string {
  return [
    `Sample prompt: ${seed.samplePrompt}`,
    `App: ${seed.blueprint.appName}`,
    `Summary: ${seed.blueprint.summary}`,
    `Pages: ${seed.blueprint.pages.map((p) => `${p.name} (${p.route})`).join(", ")}`,
    `Data model: ${seed.blueprint.dataModel.map((m) => m.table).join(", ")}`,
    `Blueprint JSON:\n${JSON.stringify(seed.blueprint)}`,
  ].join("\n");
}
