// Top 4 KPI summary cards on the workspace Home dashboard (ui_dashboard.png).
"use client";

import { useProjects } from "@autobiz/api-client";
import { CalendarDays, Clapperboard, Globe, Layers } from "lucide-react";
import { DASHBOARD_SAMPLE } from "@/lib/sample/dashboard";
import { useActiveWorkspace } from "@/lib/use-active-workspace";

export function DashboardKpiRow() {
  const { workspace, user, isLoading: wsLoading } = useActiveWorkspace();
  const projectsQuery = useProjects(workspace?.id);
  const projects = projectsQuery.data?.projects ?? [];
  const loading = wsLoading || projectsQuery.isLoading;

  const sharedCount = user
    ? projects.filter((project) => project.createdBy !== user.id).length
    : 0;
  const approvedCount = projects.filter((project) => project.status === "approved").length;

  const cards = [
    {
      id: "projects",
      label: "Projects",
      Icon: Layers,
      value: loading ? "–" : String(projects.length),
      delta: `${sharedCount} shared with you`,
    },
    {
      id: "live-apps",
      label: "Live apps",
      Icon: Globe,
      value: loading ? "–" : String(approvedCount),
      delta: DASHBOARD_SAMPLE.kpis.liveAppsDelta,
    },
    {
      id: "scheduled-posts",
      label: "Scheduled posts",
      Icon: CalendarDays,
      value: String(DASHBOARD_SAMPLE.kpis.scheduledPostsCount),
      delta: DASHBOARD_SAMPLE.kpis.scheduledPostsDelta,
    },
    {
      id: "video-reels",
      label: "Video reels",
      Icon: Clapperboard,
      value: String(DASHBOARD_SAMPLE.kpis.videoReelsCount),
      delta: DASHBOARD_SAMPLE.kpis.videoReelsDelta,
    },
  ];

  return (
    <div className="grid w-full grid-cols-2 gap-[12px] md:grid-cols-4">
      {cards.map(({ id, label, Icon, value, delta }) => (
        <div
          key={id}
          className="flex flex-col items-start gap-[6px] rounded-[16px] border border-ab-line bg-ab-surface px-[16px] py-[14px]"
        >
          <div className="flex w-full items-center gap-[8px]">
            <Icon className="size-[14px] shrink-0 text-ab-gray" aria-hidden="true" />
            <span className="truncate text-[12px] text-ab-muted">{label}</span>
          </div>
          <p className="text-[26px] font-bold leading-normal tracking-[-0.5px] text-ab-ink">
            {value}
          </p>
          <p className="truncate text-[11px] text-ab-gray">{delta}</p>
        </div>
      ))}
    </div>
  );
}
