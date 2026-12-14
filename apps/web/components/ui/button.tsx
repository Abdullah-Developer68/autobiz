import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-ab-accent text-ab-on-ink hover:bg-ab-accent/90",
        blue: "bg-ab-blue text-white hover:bg-ab-blue/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-ab-line bg-ab-surface text-ab-ink hover:bg-ab-raised hover:border-ab-border-strong",
        secondary: "bg-ab-soft text-ab-ink hover:bg-ab-raised border border-ab-line",
        ghost: "text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
        link: "text-ab-accent underline-offset-4 hover:underline rounded-none",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6 text-[15px]",
        icon: "size-9",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { buttonVariants };
