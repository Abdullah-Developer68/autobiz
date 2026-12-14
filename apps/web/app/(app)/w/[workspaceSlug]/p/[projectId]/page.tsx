// Project builder route rendering chat with Byte and versioned blueprint review.
import { BuilderWorkspace } from "@/components/project/builder-workspace";

export default async function ProjectBuilderPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; projectId: string }>;
}) {
  const { projectId } = await params;

  return <BuilderWorkspace projectId={projectId} />;
}
