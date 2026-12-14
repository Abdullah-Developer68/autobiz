import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ProjectBuilderPageProps = {
  params: Promise<{ workspaceSlug: string; projectId: string }>;
};

export default async function ProjectBuilderPage({ params }: ProjectBuilderPageProps) {
  const { workspaceSlug, projectId } = await params;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Byte Chat</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Streaming conversation thread for project {projectId} in {workspaceSlug}.
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>App Blueprint</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Structured blueprint versions and approval workflow for project {projectId}.
        </CardContent>
      </Card>
    </div>
  );
}
