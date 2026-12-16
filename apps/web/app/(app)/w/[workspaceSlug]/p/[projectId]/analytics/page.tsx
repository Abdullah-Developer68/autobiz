// Project analytics (ui_analytics, ui_presentation).
import { Suspense } from "react";
import { AnalyticsView } from "@/components/analytics";

export default function ProjectAnalyticsPage() {
  return (
    <Suspense fallback={null}>
      <AnalyticsView />
    </Suspense>
  );
}
