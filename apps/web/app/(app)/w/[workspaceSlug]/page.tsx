import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type WorkspacePageProps = {
  params: Promise<{ workspaceSlug: string }>;
};

export default async function WorkspaceDashboardPage({ params }: WorkspacePageProps) {
  const { workspaceSlug } = await params;

  return (
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <CardTitle>Workspace: {workspaceSlug}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Projects list and creation controls for this workspace will be rendered here.
      </CardContent>
    </Card>
  );
}
