// Tabs: pill tab list (segmented look) or underline list, radix underneath for keyboard support.
"use client";

import { Tabs as RadixTabs } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

export const Tabs = RadixTabs.Root;
export const TabsContent = RadixTabs.Content;

type ListProps = React.ComponentProps<typeof RadixTabs.List> & { variant?: "pill" | "underline" };

const ListVariantContext = React.createContext<"pill" | "underline">("pill");

export function TabsList({ className, variant = "pill", ...props }: ListProps) {
  return (
    <ListVariantContext.Provider value={variant}>
      <RadixTabs.List
        className={cn(
          variant === "pill"
            ? "inline-flex h-[34px] items-center gap-0.5 rounded-full border border-ab-line bg-ab-stage p-[3px]"
            : "flex items-center gap-5 border-b border-ab-line",
          className,
        )}
        {...props}
      />
    </ListVariantContext.Provider>
  );
}

export function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof RadixTabs.Trigger>) {
  const variant = React.useContext(ListVariantContext);
  return (
    <RadixTabs.Trigger
      className={cn(
        "inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-medium text-ab-muted transition-colors outline-none hover:text-ab-ink focus-visible:ring-2 focus-visible:ring-ab-blue/60 [&_svg]:size-[15px]",
        variant === "pill"
          ? "h-full rounded-full border border-transparent px-3 text-[12px] data-[state=active]:border-ab-border-strong data-[state=active]:bg-ab-soft data-[state=active]:text-ab-ink"
          : "-mb-px h-9 border-b-2 border-transparent text-[13px] data-[state=active]:border-ab-ink data-[state=active]:text-ab-ink",
        className,
      )}
      {...props}
    />
  );
}
