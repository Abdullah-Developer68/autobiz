// Creates a new chat thread in a project right away and opens it (sidebar "+" and top-bar New chat).
"use client";

import { useCreateThread } from "@autobiz/api-client";
import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";
import { closeActiveRunSubscription } from "@/lib/use-agent-runner";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useChatActions, useRunStatus } from "@/stores/chat";
import { useLayoutActions } from "@/stores/layout";
import { useToastActions } from "@/stores/toast";

export function useNewThread(projectId: string | null | undefined) {
  const { workspace, canEdit } = useActiveWorkspace();
  const runStatus = useRunStatus();
  const { threadSelected } = useChatActions();
  const { sidebarOverlayClosed } = useLayoutActions();
  const { toastPushed } = useToastActions();
  const router = useRouter();
  const pathname = usePathname();
  const createMutation = useCreateThread(projectId ?? "");

  const projectHref = workspace && projectId ? `/w/${workspace.slug}/p/${projectId}` : null;
  const disabled = !projectId || !canEdit || runStatus === "running" || createMutation.isPending;

  const startNewThread = useCallback(async () => {
    if (disabled || !projectHref) return;
    try {
      const { thread } = await createMutation.mutateAsync({});
      sidebarOverlayClosed();
      if (pathname === projectHref) {
        closeActiveRunSubscription();
        threadSelected(thread.id);
        // Keep ?thread= in step so a reload reopens the new chat
        router.replace(`${projectHref}?thread=${thread.id}`, { scroll: false });
      } else {
        router.push(`${projectHref}?thread=${thread.id}`);
      }
    } catch (err) {
      toastPushed({
        title: "Could not start a new chat",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  }, [
    disabled,
    projectHref,
    createMutation,
    sidebarOverlayClosed,
    pathname,
    threadSelected,
    router,
    toastPushed,
  ]);

  return { startNewThread, disabled, isCreating: createMutation.isPending };
}
