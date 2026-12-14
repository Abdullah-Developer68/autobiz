// Root app route redirecting signed-in founders to their active workspace dashboard.
"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ByteMascot } from "@/components/ui/byte-mascot";
import { Skeleton } from "@/components/ui/skeleton";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useLayoutActions } from "@/stores/layout";

export default function AppHomePage() {
  const router = useRouter();
  const { workspace, isLoading, isError, refetch } = useActiveWorkspace();
  const { newWorkspaceDialogOpened } = useLayoutActions();

  useEffect(() => {
    if (workspace) {
      router.replace(`/w/${workspace.slug}`);
    }
  }, [workspace, router]);

  if (isLoading || workspace) {
    return (
      <div className="flex flex-1 flex-col gap-6 p-8">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Skeleton className="h-32 rounded-[16px]" />
          <Skeleton className="h-32 rounded-[16px]" />
          <Skeleton className="h-32 rounded-[16px]" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-sm text-ab-muted">Could not load your workspaces.</p>
        <Button variant="outline" onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8 text-center">
      <ByteMascot size="lg" />
      <div className="max-w-sm space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-ab-ink">
          Create your first workspace
        </h1>
        <p className="text-sm text-ab-muted">
          Set up a workspace to organize your AutoBiz projects, blueprints, and team members.
        </p>
      </div>
      <Button size="lg" onClick={newWorkspaceDialogOpened}>
        <Plus className="size-4" aria-hidden="true" />
        <span>New workspace</span>
      </Button>
    </div>
  );
}
