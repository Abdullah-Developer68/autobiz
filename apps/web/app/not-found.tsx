// Branded 404 screen matching the AutoBiz dark studio theme.
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ByteMascot } from "@/components/ui/byte-mascot";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ab-bg px-6 text-center text-ab-ink">
      <div className="flex max-w-md flex-col items-center gap-5">
        <ByteMascot size="lg" />
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-widest text-ab-accent">404</p>
          <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
          <p className="text-sm text-ab-muted">
            The workspace, project, or route you looked for does not exist or you no longer have
            access to it.
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/">
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to workspace</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
