// Centered single-column shell shared by /sign-in and /forgot-password (640px column, 472px form).
import { Lock } from "lucide-react";
import type { ReactNode } from "react";

export function AuthCenteredShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen w-full justify-center bg-ab-bg">
      <div className="flex min-h-screen w-full max-w-[640px] flex-col justify-between px-6 py-[40px] sm:px-[84px]">
        <div className="h-px w-full shrink-0" aria-hidden="true" />
        <main className="flex w-full flex-col gap-[20px]">{children}</main>
        <footer className="flex w-full items-center gap-[8px] text-[12px] text-ab-gray">
          <Lock className="size-[14px] shrink-0" aria-hidden="true" />
          <span>Protected by encrypted sessions and scoped OAuth tokens.</span>
        </footer>
      </div>
    </div>
  );
}
