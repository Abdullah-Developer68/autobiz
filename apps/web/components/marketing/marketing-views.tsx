// Marketing placeholders; each screen agent replaces one of these with the real view.
"use client";

import { PlaceholderPage } from "@/components/layout";
import { useActiveWorkspace } from "@/lib/use-active-workspace";

function useHubHref() {
  const { workspace } = useActiveWorkspace();
  return workspace ? `/w/${workspace.slug}/marketing` : undefined;
}

export function MarketingHubView() {
  return <PlaceholderPage crumbs={[{ label: "Marketing Hub" }]} designs={["ui_mkthub"]} />;
}

export function MarketingPostView() {
  const hubHref = useHubHref();
  return (
    <PlaceholderPage
      crumbs={[{ label: "Marketing Hub", href: hubHref }, { label: "Post & Upload Ad" }]}
      designs={["ui_post", "ui_oauth"]}
    />
  );
}

export function MarketingCalendarView() {
  const hubHref = useHubHref();
  return (
    <PlaceholderPage
      crumbs={[{ label: "Marketing Hub", href: hubHref }, { label: "Calendar" }]}
      designs={["ui_calendar", "ui_schedule"]}
    />
  );
}
