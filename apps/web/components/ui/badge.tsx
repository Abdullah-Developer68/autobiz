// Small neutral badges: plan badge ("Pro"), count badge, tag chip ("v3", "Staff").
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-medium [&_svg]:size-3",
  {
    variants: {
      variant: {
        // Plan badge in the sidebar user card
        plan: "border border-ab-line bg-ab-soft px-2 py-[3px] text-[11px] font-semibold text-ab-ink",
        // Neutral outlined tag ("Customer", "Staff", "OAuth live")
        outline: "border border-ab-line px-2 py-0.5 text-[11px] text-ab-muted",
        // Filled tag on cards ("14 by AI", "+28.4%")
        secondary: "bg-ab-raised px-2 py-0.5 text-[11px] text-ab-muted",
        // Green version tag ("v3")
        accent:
          "border border-ab-accent/33 bg-ab-accent/10 px-1.5 py-px text-[10px] text-ab-accent",
        // Round count badge
        count: "size-[22px] justify-center bg-ab-ring text-[12px] font-semibold text-ab-ink",
        default: "bg-ab-accent px-2 py-0.5 text-[11px] font-semibold text-[#111111]",
        destructive: "bg-destructive px-2 py-0.5 text-[11px] text-destructive-foreground",
      },
    },
    defaultVariants: {
      variant: "outline",
    },
  },
);

type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
