// Real Preview tab (SPEC 12.3 / 13): the project's Daytona site in an iframe, or its build, wake and
// error states. The iframe talks to the inspector script in the site to pick elements for the chat.
"use client";

import { useBuildSite, useSite } from "@autobiz/api-client";
import type { PickedElement } from "@autobiz/types";
import { Loader2, RotateCw } from "lucide-react";
import { useEffect, useRef } from "react";
import { PREVIEW_ORIGIN, previewSrc } from "@/lib/preview";
import { useAgentRunner } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import {
  useBuilderActions,
  useElementSelectActive,
  useLiveSite,
  useSiteFrameKey,
} from "@/stores/builder";
import {
  useActiveThreadId,
  useChatActions,
  useLastPrompt,
  useRunKind,
  useRunStatus,
  useRunSteps,
} from "@/stores/chat";
import { useActiveProjectId } from "@/stores/project";
import { useToastActions } from "@/stores/toast";
import type { SandboxStep } from "@/types/builder";
import { SandboxStateCard, StateCardButton } from "./sandbox-states";

const PREVIEW_HOST = new URL(PREVIEW_ORIGIN).host;

// Site status as the Preview tab should show it: live SSE status first, then the API
export function useStageState() {
  const projectId = useActiveProjectId();
  const liveSite = useLiveSite();
  const siteQuery = useSite(projectId, { wake: true }, {
    // Poll while a stopped sandbox wakes up or a build runs elsewhere
    refetchInterval: (query) => {
      const status = query.state.data?.site.status;
      return status === "starting" || status === "building" ? 3000 : false;
    },
  });
  const site = siteQuery.data?.site ?? null;
  const status = liveSite?.status ?? site?.status ?? "none";
  return { site, status, liveMessage: liveSite?.message ?? null, isLoading: siteQuery.isLoading };
}

// The site iframe; also used inside the phone frame
export function SiteFrame({ className }: { className?: string }) {
  const { site, status } = useStageState();
  const frameKey = useSiteFrameKey();
  const selectActive = useElementSelectActive();
  const { elementSelectEnded } = useBuilderActions();
  const { elementPicked } = useChatActions();
  const { toastPushed } = useToastActions();
  const frameRef = useRef<HTMLIFrameElement>(null);

  // Turn picking on or off inside the site
  useEffect(() => {
    frameRef.current?.contentWindow?.postMessage(
      { type: "autobiz:pick", on: selectActive },
      PREVIEW_ORIGIN,
    );
  }, [selectActive, frameKey]);

  // Messages from the inspector script (only from the preview origin)
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== PREVIEW_ORIGIN || !event.data || typeof event.data !== "object") return;
      const data = event.data as { type?: string; element?: PickedElement };
      if (data.type === "autobiz:ready") {
        frameRef.current?.contentWindow?.postMessage(
          { type: "autobiz:pick", on: selectActive },
          PREVIEW_ORIGIN,
        );
      } else if (data.type === "autobiz:picked" && data.element) {
        elementPicked(data.element);
        elementSelectEnded();
        toastPushed({
          title: "Element added to chat",
          description: "Describe the change you want and send.",
          variant: "success",
        });
      } else if (data.type === "autobiz:pick-ended") {
        elementSelectEnded();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [selectActive, elementPicked, elementSelectEnded, toastPushed]);

  if (!site?.previewPath) return null;
  const updating = status === "building";

  return (
    <div className={cn("relative flex min-h-0 flex-1 flex-col bg-white", className)}>
      <iframe
        key={frameKey}
        ref={frameRef}
        title="Site preview"
        src={previewSrc(site.previewPath)}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        className="min-h-0 w-full flex-1 border-0 bg-white"
      />
      {updating && (
        <span className="pointer-events-none absolute left-1/2 top-3 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#111111]/85 px-3 py-1.5 text-[12px] font-medium text-white shadow-lg">
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          Byte is updating the page
        </span>
      )}
      {selectActive && (
        <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#111111]/85 px-3 py-1.5 text-[12px] text-white shadow-lg">
          Click an element to add it to the chat · Esc to stop
        </span>
      )}
    </div>
  );
}

function useBuildSteps(): SandboxStep[] {
  const steps = useRunSteps();
  const kind = useRunKind();
  if (kind === "blueprint" || kind === null) return [];
  return steps.flatMap((step): SandboxStep[] => {
    if (step.status === "completed") {
      return [{ label: step.message ? `${step.label} · ${step.message}` : step.label, state: "done" }];
    }
    if (step.status === "started" || step.status === "retrying") {
      return [{ label: step.message ?? step.label, state: "running" }];
    }
    return [];
  });
}

function RebuildButton({ label }: { label: string }) {
  const projectId = useActiveProjectId();
  const threadId = useActiveThreadId();
  const lastPrompt = useLastPrompt();
  const runStatus = useRunStatus();
  const { canEdit } = useActiveWorkspace();
  const { followRun } = useAgentRunner();
  const { toastPushed } = useToastActions();
  const buildMutation = useBuildSite(projectId ?? "");

  const rebuild = async () => {
    try {
      const run = await buildMutation.mutateAsync({
        threadId: threadId ?? undefined,
        ...(lastPrompt ? { prompt: lastPrompt } : {}),
      });
      followRun({
        runId: run.runId,
        threadId: run.threadId,
        prompt: lastPrompt ?? "Rebuild the site",
        kind: "build",
      });
    } catch (err) {
      toastPushed({
        title: "Could not start the build",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  return (
    <StateCardButton
      icon={buildMutation.isPending ? <Loader2 className="animate-spin" /> : <RotateCw />}
      onClick={() => {
        if (canEdit && runStatus !== "running") void rebuild();
      }}
    >
      {label}
    </StateCardButton>
  );
}

// Preview tab body: the project's live site or its build, wake and error states
export function SiteStage() {
  const { site, status, liveMessage, isLoading } = useStageState();
  const buildSteps = useBuildSteps();
  const hasPage = (site?.files.length ?? 0) > 0;

  const card = (content: React.ReactNode) => (
    <div className="flex flex-1 items-center justify-center overflow-y-auto p-6">{content}</div>
  );

  if (isLoading && !site) {
    return card(<Loader2 className="size-5 animate-spin text-ab-muted" aria-hidden="true" />);
  }

  // Once a site was built, edits and rebuilds keep the running page on screen
  if (status === "ready" || (status === "building" && hasPage && site?.builtAt)) {
    return <SiteFrame />;
  }

  if (status === "building") {
    return card(
      <SandboxStateCard
        className="w-full max-w-[440px]"
        host={PREVIEW_HOST}
        label="Building"
        state={{
          kind: "building",
          title: "Building your site",
          body: "Byte is writing the page and starting a Daytona sandbox. Watch the code appear in the Code tab.",
          steps: buildSteps.length > 0 ? buildSteps : [{ label: "Working", state: "running" }],
        }}
      />,
    );
  }

  if (status === "starting" || status === "stopped") {
    return card(
      <SandboxStateCard
        className="w-full max-w-[440px]"
        host={PREVIEW_HOST}
        label="Waking up"
        state={{
          kind: "suspended",
          title: "Waking the sandbox",
          body: "The sandbox stopped after 15 idle minutes. It is starting again with your last version.",
          steps: [{ label: "Starting the preview server", state: "running" }],
        }}
      />,
    );
  }

  if (status === "error") {
    return card(
      <SandboxStateCard
        className="w-full max-w-[440px]"
        host={PREVIEW_HOST}
        label="Needs attention"
        state={{
          kind: "needs-attention",
          title: "The build did not finish",
          body: liveMessage ?? site?.error ?? "Something went wrong while building the site.",
        }}
        actions={<RebuildButton label="Rebuild site" />}
      />,
    );
  }

  return card(
    <SandboxStateCard
      className="w-full max-w-[440px]"
      host={PREVIEW_HOST}
      label="Not built"
      state={{
        kind: "suspended",
        title: "Nothing built yet",
        body: "Describe what you want in the chat. Byte builds it and shows it here.",
      }}
    />,
  );
}
