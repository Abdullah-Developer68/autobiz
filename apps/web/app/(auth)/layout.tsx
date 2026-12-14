import { Lock } from "lucide-react";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-ab-bg px-6 py-10 text-ab-ink">
      <div className="h-4" aria-hidden="true" />
      <main className="mx-auto flex w-full max-w-[440px] flex-1 items-center justify-center py-8">
        {children}
      </main>
      <footer className="flex items-center justify-center gap-2 text-xs text-ab-gray">
        <Lock className="size-3.5" aria-hidden="true" />
        <span>Protected by encrypted sessions and AES-256-GCM credential storage.</span>
      </footer>
    </div>
  );
}
