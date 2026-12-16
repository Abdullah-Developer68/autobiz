// Scaffold for screens another agent will build: correct top bar + a short placeholder body.
"use client";

import type { ReactNode } from "react";
import { MascotAvatar, type Mascot } from "@/components/ui/avatar";
import { Breadcrumb, type Crumb } from "./breadcrumb";
import { TopBar } from "./top-bar";

type PlaceholderPageProps = {
  crumbs: ReadonlyArray<Crumb>;
  // Design exports this route implements (e.g. ["ui_mkthub"])
  designs: ReadonlyArray<string>;
  mascot?: Mascot;
  right?: ReactNode;
  center?: ReactNode;
  rail?: "inline" | "floating" | "none";
};

export function PlaceholderPage({
  crumbs,
  designs,
  mascot = "bizzy",
  right,
  center,
  rail = "inline",
}: PlaceholderPageProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TopBar left={<Breadcrumb items={crumbs} />} center={center} right={right} rail={rail} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <MascotAvatar mascot={mascot} size={72} />
        <div className="space-y-1">
          <p className="text-[16px] font-semibold text-ab-ink">
            {crumbs[crumbs.length - 1]?.label}
          </p>
          <p className="text-[13px] text-ab-muted">This screen is on its way.</p>
          <p className="font-mono text-[11px] text-ab-gray">{designs.join(" · ")}</p>
        </div>
      </div>
    </div>
  );
}
