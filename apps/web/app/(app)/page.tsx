import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AppHomePage() {
  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>Workspaces</CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        Workspace routing and onboarding will redirect signed-in founders to their active workspace.
      </CardContent>
    </Card>
  );
}
