// Authenticated app shell with server-side session verification.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout";
import { isDevMockModeEnabled } from "@/lib/mock-mode";

async function hasValidSession(): Promise<boolean> {
  if (isDevMockModeEnabled()) {
    return true;
  }

  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  if (!cookieHeader) {
    return false;
  }

  const apiUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");

  try {
    const res = await fetch(`${apiUrl}/api/auth/get-session`, {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });

    if (!res.ok) {
      return false;
    }

    const data = (await res.json()) as { session?: unknown; user?: unknown } | null;
    return Boolean(data?.session && data?.user);
  } catch {
    return false;
  }
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  const authenticated = await hasValidSession();
  if (!authenticated) {
    redirect("/sign-in");
  }

  return <AppShell>{children}</AppShell>;
}
