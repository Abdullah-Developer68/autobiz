import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type WorkspaceSettingsPageProps = {
  params: Promise<{ workspaceSlug: string }>;
};

export default async function WorkspaceSettingsPage({ params }: WorkspaceSettingsPageProps) {
  const { workspaceSlug } = await params;

  return (
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <CardTitle>Settings: {workspaceSlug}</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Members &amp; roles, encrypted API-key vault, and workspace audit logs will be rendered
        here.
      </CardContent>
    </Card>
  );
}
