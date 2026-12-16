// Full-bleed dark backdrop for auth routes (centered column or two-column sign-up).
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen w-full bg-ab-bg text-ab-ink">{children}</div>;
}
