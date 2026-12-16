// Marketing Hub screen (ui_mkthub): KPI row, projects table, created video ads, and Bizzy right panel.
"use client";

import {
  ArrowUp,
  Calendar,
  Check,
  ChevronDown,
  Film,
  Play,
  Plus,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { TopBar } from "@/components/layout";
import { ProjectTile } from "@/components/project/project-tile";
import { MascotAvatar } from "@/components/ui/avatar";
import { BrandIcon, BrandIconRow } from "@/components/ui/brand-icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  BIZZY_APPROVAL_QUEUE,
  BIZZY_CONNECTED_ACCOUNTS,
  CREATED_VIDEO_ADS,
  HUB_PROJECT_FILTERS,
  MARKETING_KPIS,
  MARKETING_PROJECTS,
} from "@/lib/sample/marketing";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import {
  useHubComposerDraft,
  useHubComposerMode,
  useHubProjectFilter,
  useHubSearchQuery,
  useHubTableTab,
  useMarketingActions,
} from "@/stores/marketing";
import type { HubTableTab, MarketingProjectStatus } from "@/types/marketing";
import { AutopilotPill, SocialAccountsPill, useMarketingBasePath } from "./marketing-shared";
import { OAuthConnectDialog } from "./oauth-connect-dialog";

const TABLE_TABS: ReadonlyArray<{ value: HubTableTab; label: string }> = [
  { value: "all", label: "All (6)" },
  { value: "live", label: "Live (2)" },
  { value: "ads_ready", label: "Ads Ready (13)" },
  { value: "scheduled", label: "Scheduled" },
];

function HubStatusBadge({ status }: { status: MarketingProjectStatus }) {
  const showGreenDot = status === "Live";
  const showMutedDot = status === "2 Scheduled";

  return (
    <span className="inline-flex h-[24px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ab-line bg-ab-surface px-2.5 text-[11px] font-medium text-ab-body">
      {showGreenDot && (
        <span className="size-1.5 shrink-0 rounded-full bg-[#3fbf74]" aria-hidden="true" />
      )}
      {showMutedDot && (
        <span className="size-1.5 shrink-0 rounded-full bg-ab-gray" aria-hidden="true" />
      )}
      {status}
    </span>
  );
}

function HubKpiRow() {
  return (
    <section
      aria-label="Marketing overview metrics"
      className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4"
    >
      {MARKETING_KPIS.map((kpi) => (
        <div
          key={kpi.id}
          className="flex h-[90px] flex-col justify-between rounded-[14px] border border-ab-line bg-ab-bg px-3.5 py-2.5"
        >
          <span className="truncate text-[10px] font-medium uppercase tracking-[0.04em] text-ab-gray">
            {kpi.label}
          </span>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[22px] font-semibold leading-none tracking-[-0.02em] text-ab-ink">
              {kpi.value}
            </span>
            <span className="inline-flex h-[22px] shrink-0 items-center whitespace-nowrap rounded-full border border-ab-line bg-ab-surface px-2 text-[10.5px] font-medium text-ab-muted">
              {kpi.pill}
            </span>
          </div>
          {kpi.brands ? (
            <BrandIconRow brands={kpi.brands} size={14} className="gap-1.5" />
          ) : (
            <span className="truncate text-[11px] text-ab-gray">{kpi.subtitle}</span>
          )}
        </div>
      ))}
    </section>
  );
}

function HubProjectsTable() {
  const projectFilter = useHubProjectFilter();
  const tableTab = useHubTableTab();
  const searchQuery = useHubSearchQuery();
  const { hubTableTabSelected, hubSearchChanged, postProjectSelected } = useMarketingActions();
  const basePath = useMarketingBasePath();
  const moduleToast = useModuleToast();

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredRows = MARKETING_PROJECTS.filter((row) => {
    if (projectFilter !== "all" && row.filterKey !== projectFilter) return false;
    if (tableTab === "live" && row.status !== "Live") return false;
    if (tableTab === "ads_ready" && row.createdAdsCount === 0) return false;
    if (tableTab === "scheduled" && row.status !== "2 Scheduled") return false;
    if (
      normalizedQuery &&
      !row.name.toLowerCase().includes(normalizedQuery) &&
      !row.category.toLowerCase().includes(normalizedQuery)
    ) {
      return false;
    }
    return true;
  });

  return (
    <section className="flex flex-col overflow-hidden rounded-[14px] border border-ab-line bg-ab-bg">
      <div className="flex flex-wrap items-center gap-2 border-b border-ab-line px-3.5 py-2.5">
        <h2 className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-ab-ink">
          All Projects · Marketing &amp; Social Data
        </h2>
        <div className="flex items-center gap-0.5" role="tablist" aria-label="Filter projects">
          {TABLE_TABS.map((tab) => {
            const active = tab.value === tableTab;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => hubTableTabSelected(tab.value)}
                className={cn(
                  "inline-flex h-[26px] shrink-0 items-center whitespace-nowrap rounded-full px-2 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60",
                  active
                    ? "border border-ab-border-strong bg-ab-soft text-ab-ink"
                    : "border border-transparent text-ab-muted hover:text-ab-ink",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex h-[30px] w-full items-center gap-2 rounded-[8px] border border-ab-line bg-ab-stage px-2.5 text-ab-gray focus-within:border-ab-chip-selected sm:w-[152px] 2xl:w-[200px]">
          <Search className="size-3.5 shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => hubSearchChanged(e.target.value)}
            placeholder="Filter projects..."
            aria-label="Filter projects"
            className="h-full min-w-0 flex-1 bg-transparent text-[12px] text-ab-ink placeholder:text-ab-gray outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[740px]">
          <div className="grid grid-cols-[minmax(160px,1.35fr)_minmax(100px,0.85fr)_minmax(76px,0.65fr)_minmax(96px,0.8fr)_minmax(104px,0.85fr)_168px] items-center border-b border-ab-line px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.04em] text-ab-gray">
            <span>PROJECT</span>
            <span>SOCIAL ACCOUNTS</span>
            <span>CREATED ADS</span>
            <span>30D REACH / CTR</span>
            <span>STATUS</span>
            <span className="text-right">ACTIONS</span>
          </div>

          <div className="divide-y divide-ab-line/80">
            {filteredRows.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12.5px] text-ab-muted">
                No projects match the current filter.
              </div>
            ) : (
              filteredRows.map((row) => (
                <div
                  key={row.id}
                  className="grid h-[49px] grid-cols-[minmax(160px,1.35fr)_minmax(100px,0.85fr)_minmax(76px,0.65fr)_minmax(96px,0.8fr)_minmax(104px,0.85fr)_168px] items-center px-3.5 transition-colors hover:bg-ab-surface/40"
                >
                  <div className="flex min-w-0 items-center gap-2.5 pr-2">
                    <ProjectTile name={row.name} index={row.tileIndex} size={30} />
                    <div className="min-w-0">
                      <div className="truncate text-[12.5px] font-semibold leading-tight text-ab-ink">
                        {row.name}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] leading-tight text-ab-gray">
                        {row.category}
                      </div>
                    </div>
                  </div>

                  <div>
                    <BrandIconRow brands={row.accounts} size={15} className="gap-1.5" />
                  </div>

                  <div className="whitespace-nowrap text-[12px] font-medium text-ab-body">
                    {row.createdAdsLabel}
                  </div>

                  <div className="whitespace-nowrap text-[12px] font-medium text-ab-body tabular-nums">
                    {row.reachCtr}
                  </div>

                  <div>
                    <HubStatusBadge status={row.status} />
                  </div>

                  <div className="flex items-center justify-end gap-1.5">
                    <Link
                      href={`${basePath}/post`}
                      onClick={() => postProjectSelected(row.id)}
                      className="inline-flex h-[27px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-ab-line bg-ab-surface px-2.5 text-[11px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
                    >
                      <Upload className="size-3 shrink-0 text-ab-muted" aria-hidden="true" />
                      <span>Post / Upload</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        moduleToast(
                          "social",
                          `Bizzy AI campaign for ${row.shortName} arrives with Module 10.`,
                        )
                      }
                      className="inline-flex h-[27px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-ab-line bg-ab-surface px-2 text-[11px] font-medium text-ab-body transition-colors hover:bg-ab-raised hover:text-ab-ink"
                    >
                      <Sparkles className="size-3 shrink-0 text-ab-muted" aria-hidden="true" />
                      <span>AI</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function HubVideoAdsSection() {
  const projectFilter = useHubProjectFilter();
  const { postCreativeSelected } = useMarketingActions();
  const basePath = useMarketingBasePath();
  const moduleToast = useModuleToast();

  const visibleAds =
    projectFilter === "all"
      ? CREATED_VIDEO_ADS
      : CREATED_VIDEO_ADS.filter((ad) => ad.projectKey === projectFilter);

  return (
    <section className="flex flex-col gap-3 rounded-[14px] border border-ab-line bg-ab-bg p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-[13.5px] font-semibold text-ab-ink">
            Created Video Ads · Ready to Upload
          </h2>
          <span className="inline-flex h-[22px] items-center rounded-[6px] border border-ab-line bg-ab-surface px-2 text-[11px] font-medium text-ab-muted">
            Synced from Video Studio
          </span>
        </div>
        <Link
          href={`${basePath}/post`}
          className="inline-flex h-[28px] items-center gap-1.5 rounded-[8px] border border-ab-line bg-ab-surface px-2.5 text-[11.5px] font-medium text-ab-body transition-colors hover:bg-ab-raised hover:text-ab-ink"
        >
          <Film className="size-3.5 text-ab-muted" aria-hidden="true" />
          <span>Upload external ad</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visibleAds.map((ad) => (
          <article
            key={ad.id}
            className="flex flex-col overflow-hidden rounded-[12px] border border-ab-line bg-ab-stage"
          >
            <div className="relative h-[208px] w-full overflow-hidden">
              <Image
                src={ad.thumbnail}
                alt={ad.title}
                fill
                sizes="340px"
                className="object-cover"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
                aria-hidden="true"
              />
              <span className="absolute left-2.5 top-2.5 rounded-[5px] bg-black/75 px-1.5 py-0.5 text-[10.5px] font-semibold text-ab-ink">
                {ad.ratio}
              </span>
              <span className="absolute right-2.5 top-2.5 rounded-[5px] bg-black/75 px-1.5 py-0.5 text-[10.5px] font-semibold text-ab-ink tabular-nums">
                {ad.duration}
              </span>
              <span className="absolute bottom-2.5 left-3 text-[11.5px] font-semibold text-white drop-shadow-sm">
                {ad.projectName}
              </span>
              <button
                type="button"
                aria-label={`Preview ${ad.title}`}
                onClick={() =>
                  moduleToast("video", `Video playback for "${ad.title}" arrives with Module 9.`)
                }
                className="absolute bottom-2.5 right-2.5 flex size-[26px] items-center justify-center rounded-full bg-white text-[#111111] shadow-md transition-transform hover:scale-105"
              >
                <Play className="ml-0.5 size-3 fill-current" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-2.5 bg-ab-bg p-2.5 sm:p-3">
              <div className="flex items-center justify-between gap-1.5">
                <h3 className="truncate text-[12px] font-semibold text-ab-ink">{ad.title}</h3>
                <BrandIconRow brands={ad.accounts} size={13} className="shrink-0 gap-1" />
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`${basePath}/post`}
                  onClick={() => postCreativeSelected(ad.id)}
                  className="inline-flex h-[30px] flex-1 items-center justify-center gap-1.5 rounded-full border border-ab-line bg-ab-surface px-3 text-[11.5px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
                >
                  <Upload className="size-3 text-ab-muted" aria-hidden="true" />
                  <span>Upload Ad</span>
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    moduleToast("social", `AI auto-posting "${ad.title}" arrives with Module 10.`)
                  }
                  className="inline-flex h-[30px] shrink-0 items-center gap-1 rounded-full border border-ab-line bg-ab-surface px-3 text-[11.5px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
                >
                  <Sparkles className="size-3 text-ab-muted" aria-hidden="true" />
                  <span>AI Post</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function BizzyRightPanel() {
  const composerDraft = useHubComposerDraft();
  const composerMode = useHubComposerMode();
  const { oauthDialogOpened, hubComposerChanged, hubComposerModeSelected } = useMarketingActions();
  const basePath = useMarketingBasePath();
  const moduleToast = useModuleToast();

  return (
    <aside className="flex w-full shrink-0 flex-col border-t border-ab-line bg-ab-bg xl:w-[296px] xl:border-l xl:border-t-0 2xl:w-[348px]">
      <div className="flex items-center gap-2.5 px-4 pb-3 pt-4">
        <MascotAvatar mascot="bizzy" size={34} />
        <div className="min-w-0">
          <h2 className="text-[13.5px] font-semibold leading-tight text-ab-ink">
            Bizzy · AI Marketer
          </h2>
          <p className="mt-0.5 text-[11.5px] leading-tight text-ab-gray">
            Auto-posts &amp; uploads ads across socials
          </p>
        </div>
      </div>

      <div className="mx-4 mb-3.5 flex flex-col gap-2.5 rounded-[12px] border border-ab-line bg-ab-surface/80 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-semibold uppercase tracking-[0.04em] text-ab-gray">
            CONNECTED SOCIAL ACCOUNTS
          </span>
          <button
            type="button"
            onClick={() => oauthDialogOpened("youtube")}
            className="shrink-0 whitespace-nowrap text-[11.5px] font-medium text-ab-muted transition-colors hover:text-ab-ink"
          >
            + Connect
          </button>
        </div>
        <div className="flex items-center gap-2">
          {BIZZY_CONNECTED_ACCOUNTS.map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => oauthDialogOpened(brand)}
              aria-label={`Manage ${brand} account`}
              className="flex size-[30px] items-center justify-center rounded-full border border-ab-line bg-ab-bg transition-colors hover:border-ab-border-strong"
            >
              <BrandIcon brand={brand} size={15} />
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-0.5">
        <p className="text-[12.5px] leading-[19px] text-ab-body">
          I synced 3 new video ads from Reel. Approve a queued distribution below and I&apos;ll
          tailor captions, hashtags, and upload to each connected account.
        </p>

        {BIZZY_APPROVAL_QUEUE.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-2 rounded-[12px] border border-ab-line bg-ab-surface/55 p-3.5"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[12.5px] font-semibold leading-snug text-ab-ink">{item.title}</h3>
              <span className="inline-flex h-[20px] shrink-0 items-center rounded-[5px] border border-ab-line bg-ab-soft px-1.5 text-[10px] font-medium text-ab-muted">
                {item.badge}
              </span>
            </div>
            <p className="text-[11.5px] leading-tight text-ab-gray">{item.channels}</p>
            <p className="text-[11px] leading-tight text-ab-gray">{item.scheduleSummary}</p>
            <div className="mt-1 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  moduleToast("social", `Approving "${item.title}" arrives with Module 10.`)
                }
                className="inline-flex h-[32px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-ab-border-strong bg-ab-soft px-2.5 text-[11px] font-medium text-ab-ink transition-colors hover:bg-ab-raised"
              >
                <Check className="size-3.5 shrink-0 text-ab-ink" aria-hidden="true" />
                <span>Approve &amp; Auto-Post</span>
              </button>
              <Link
                href={`${basePath}/post`}
                className="inline-flex h-[32px] shrink-0 items-center justify-center rounded-full border border-ab-line bg-transparent px-3 text-[11.5px] font-medium text-ab-body transition-colors hover:bg-ab-soft hover:text-ab-ink"
              >
                Edit
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto p-4">
        <div className="flex flex-col gap-2.5 rounded-[16px] border border-ab-line bg-ab-surface p-3">
          <textarea
            value={composerDraft}
            onChange={(e) => hubComposerChanged(e.target.value)}
            rows={2}
            aria-label="Ask Bizzy to post or schedule"
            className="w-full resize-none bg-transparent text-[12.5px] leading-[18px] text-ab-body placeholder:text-ab-gray outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Attach media"
                onClick={() => moduleToast("social", "Attaching media in Bizzy chat arrives with Module 10.")}
                className="flex size-[28px] items-center justify-center rounded-full border border-ab-line bg-ab-bg text-ab-muted transition-colors hover:text-ab-ink"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-[28px] items-center gap-1 rounded-full border border-ab-line bg-ab-bg px-2.5 text-[11.5px] font-medium text-ab-body transition-colors hover:text-ab-ink"
                  >
                    <span>{composerMode}</span>
                    <ChevronDown className="size-3 text-ab-gray" aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-[160px]">
                  <DropdownMenuItem
                    checked={composerMode === "Auto-Post"}
                    onSelect={() => hubComposerModeSelected("Auto-Post")}
                  >
                    Auto-Post
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    checked={composerMode === "Draft Only"}
                    onSelect={() => hubComposerModeSelected("Draft Only")}
                  >
                    Draft Only
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <button
              type="button"
              aria-label="Send to Bizzy"
              onClick={() => moduleToast("social", "Bizzy prompt execution arrives with Module 10.")}
              className="flex size-[30px] items-center justify-center rounded-full bg-ab-accent text-[#111111] transition-colors hover:bg-ab-accent/90"
            >
              <ArrowUp className="size-4 stroke-[2.2]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function MarketingHubView() {
  const projectFilter = useHubProjectFilter();
  const { hubProjectFiltered } = useMarketingActions();
  const basePath = useMarketingBasePath();

  return (
    <div className="flex h-full min-h-0 flex-col bg-ab-stage text-ab-ink">
      <TopBar
        className="h-[54px] min-h-[54px] bg-ab-bg px-3 sm:px-4"
        left={
          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="shrink-0 whitespace-nowrap text-[14.5px] font-semibold tracking-[-0.01em] text-ab-ink">
              Marketing Hub
            </h1>
            <SegmentedControl
              value={projectFilter}
              onValueChange={hubProjectFiltered}
              options={HUB_PROJECT_FILTERS}
              size="sm"
              className="hidden h-[30px] xl:inline-flex"
              itemClassName="px-2.5 text-[11px]"
              aria-label="Filter by project"
            />
          </div>
        }
        right={
          <div className="flex items-center gap-1.5 sm:gap-2">
            <SocialAccountsPill className="hidden h-[32px] px-2.5 text-[11.5px] lg:inline-flex" />
            <Link
              href={`${basePath}/calendar`}
              className="inline-flex h-[32px] shrink-0 items-center gap-1.5 rounded-full border border-ab-line bg-ab-surface px-2.5 text-[11.5px] font-medium text-ab-ink transition-colors hover:bg-ab-raised sm:px-3"
            >
              <Calendar className="size-3.5 text-ab-muted" aria-hidden="true" />
              <span className="hidden sm:inline">Calendar</span>
            </Link>
            <AutopilotPill className="hidden h-[32px] px-2.5 text-[11.5px] xl:inline-flex" />
            <Button asChild variant="primary" className="h-[32px] px-3 text-[12px] sm:px-3.5">
              <Link href={`${basePath}/post`}>
                <Plus className="size-3.5 stroke-[2.5]" aria-hidden="true" />
                <span>Post / Upload Ad</span>
              </Link>
            </Button>
          </div>
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto xl:flex-row xl:overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col gap-3.5 p-3.5 sm:p-4 xl:overflow-y-auto">
          <HubKpiRow />
          <HubProjectsTable />
          <HubVideoAdsSection />
        </div>
        <BizzyRightPanel />
      </div>

      <OAuthConnectDialog />
    </div>
  );
}
