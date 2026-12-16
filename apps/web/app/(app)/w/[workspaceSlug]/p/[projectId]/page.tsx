// Project builder route rendering chat with Byte and versioned blueprint review.
import { Suspense } from "react";
import { BuilderWorkspace } from "@/components/project/builder-workspace";

export default async function ProjectBuilderPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; projectId: string }>;
}) {
  const { projectId } = await params;

  // Suspense boundary for useSearchParams (?thread=)
  return (
    <Suspense>
      <BuilderWorkspace projectId={projectId} />
    </Suspense>
  );
}
