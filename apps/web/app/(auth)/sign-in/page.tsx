import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SignInPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-xl">Sign in to AutoBiz</CardTitle>
          <Badge variant="secondary">Foundation</Badge>
        </div>
        <CardDescription>
          Authentication screens are wired by the Auth feature module.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        <p>Email + password sign-in powered by Better Auth will appear here.</p>
      </CardContent>
      <CardFooter className="justify-between">
        <span className="text-xs text-muted-foreground">Need an account?</span>
        <Button asChild variant="outline" size="sm">
          <Link href="/sign-up">Create account</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
