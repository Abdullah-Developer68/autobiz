// Derives the product mode (Build / Video / Marketing) and mode links from the current route.
"use client";

import { usePathname } from "next/navigation";
import type { AppMode } from "@/types/layout";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useLastProjectId } from "@/stores/layout";

export function getAppMode(pathname: string): AppMode {
  if (/^\/w\/[^/]+\/studio(\/|$)/.test(pathname)) return "video";
  if (/^\/w\/[^/]+\/marketing(\/|$)/.test(pathname)) return "marketing";
  return "build";
}

export function useAppMode() {
  const pathname = usePathname();
  const { workspace } = useActiveWorkspace();
  const lastProjectId = useLastProjectId();
  const mode = getAppMode(pathname);
  const base = workspace ? `/w/${workspace.slug}` : "/";

  // Build goes home when already building, otherwise back to the last opened project
  const buildHref =
    mode !== "build" && lastProjectId && workspace ? `${base}/p/${lastProjectId}` : base;

  const hrefs: Record<AppMode, string> = {
    build: buildHref,
    video: workspace ? `${base}/studio` : "/",
    marketing: workspace ? `${base}/marketing` : "/",
  };

  return { mode, hrefs };
}
