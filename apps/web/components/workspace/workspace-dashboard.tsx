// Workspace Home dashboard matching ui_dashboard.png with real projects, KPIs, and activity rail.
"use client";

import { Bell, Plus, Search } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Breadcrumb, TopBar } from "@/components/layout";
import { Button, IconButton } from "@/components/ui/button";
import { InputWithIcon } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getFirstName } from "@/lib/format";
import { DASHBOARD_SAMPLE } from "@/lib/sample/dashboard";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import {
  useDashboardActions,
  useDashboardHasUnreadNotifications,
  useDashboardNotificationsOpen,
} from "@/stores/dashboard";
import { useProjectActions, useProjectSearchQuery } from "@/stores/project";
import { DashboardKpiRow } from "./dashboard-kpi-row";
import { DashboardProjectsSection } from "./dashboard-projects-section";
import { DashboardRightRail } from "./dashboard-right-rail";
import { DashboardUpcomingCard } from "./dashboard-upcoming-card";

function getTimeOfDayGreeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const subscribeNoop = () => () => {};
const getServerGreeting = () => "Good morning";
const getClientGreeting = () => getTimeOfDayGreeting(new Date().getHours());

export function WorkspaceDashboard() {
  const { workspace, user, canEdit } = useActiveWorkspace();
  const searchQuery = useProjectSearchQuery();
  const { searchQueryChanged, newProjectDialogOpened } = useProjectActions();
  const notificationsOpen = useDashboardNotificationsOpen();
  const hasUnread = useDashboardHasUnreadNotifications();
  const { notificationsToggled, notificationsMarkedRead } = useDashboardActions();

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const greeting = useSyncExternalStore(subscribeNoop, getClientGreeting, getServerGreeting);

  // Wire Cmd/Ctrl+K to focus the top bar search field.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-ab-bg">
      <TopBar
        left={
          <Breadcrumb
            items={[{ label: `${workspace?.name ?? "Crumb & Co."} workspace` }, { label: "Home" }]}
          />
        }
        right={
          <>
            <InputWithIcon
              ref={searchInputRef}
              variant="search"
              type="search"
              icon={<Search aria-hidden="true" />}
              trailing={<Kbd>⌘K</Kbd>}
              value={searchQuery}
              onChange={(e) => searchQueryChanged(e.target.value)}
              placeholder="Search projects, posts, reels"
              aria-label="Search projects"
              containerClassName="hidden w-[220px] md:flex xl:w-[280px]"
            />

            <Popover
              open={notificationsOpen}
              onOpenChange={(open) => {
                notificationsToggled(open);
                if (open && hasUnread) notificationsMarkedRead();
              }}
            >
              <PopoverTrigger asChild>
                <IconButton label="Notifications" size="sm" tone="plain" className="relative">
                  <Bell className="size-4" aria-hidden="true" />
                  {hasUnread && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[20px] top-[6px] size-[7px] rounded-full bg-ab-status-pink"
                    />
                  )}
                </IconButton>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-[300px] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-ab-ink">Notifications</span>
                  <span className="text-[11px] text-ab-gray">Recent</span>
                </div>
                <div className="divide-y divide-ab-line">
                  {DASHBOARD_SAMPLE.notifications.map((item) => (
                    <div key={item.id} className="py-2 first:pt-0 last:pb-0">
                      <p className="text-[12px] font-medium text-ab-ink">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-ab-gray">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <Button
              size="sm"
              onClick={newProjectDialogOpened}
              disabled={!canEdit}
              title={!canEdit ? "Viewers cannot create projects" : undefined}
              className="gap-[6px] px-[14px]"
            >
              <Plus className="size-[14px]" aria-hidden="true" />
              <span>New project</span>
            </Button>
          </>
        }
      />

      <div className="flex-1 overflow-y-auto">
        <div className="flex w-full flex-col gap-[20px] px-4 py-5 sm:px-[28px] sm:py-[24px] xl:flex-row xl:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-[20px]">
            <div className="flex w-full flex-col gap-[4px]">
              <h1 className="text-[26px] font-semibold leading-normal tracking-[-0.5px] text-ab-ink">
                {greeting}, {getFirstName(user?.name)}
              </h1>
              <p className="text-[14px] leading-normal text-ab-muted">
                Here is what Byte, Reel and Bizzy did while you were away.
              </p>
            </div>

            <DashboardKpiRow />
            <DashboardProjectsSection />
            <DashboardUpcomingCard />
          </div>

          <DashboardRightRail />
        </div>
      </div>
    </div>
  );
}
