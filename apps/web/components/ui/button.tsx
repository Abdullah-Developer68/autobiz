// Pill and circle buttons matching the design canvas (everything interactive is a pill or a circle).
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Green #89C491 pill with dark text ("New project", "Create project", "Approve and build")
        primary: "bg-ab-accent font-semibold text-[#111111] hover:bg-ab-accent/90",
        default: "bg-ab-accent font-semibold text-[#111111] hover:bg-ab-accent/90",
        // Transparent pill with a #3A3A3A ring ("Cancel", "Back", "Regenerate scenes")
        outline: "border border-ab-ring text-ab-ink hover:bg-ab-soft",
        // Filled #262626 pill with ring ("Edit", "Rotate", "Grid")
        secondary: "border border-ab-ring bg-ab-soft text-ab-ink hover:bg-ab-raised",
        // Solid white pill with dark text ("Allow & connect", "Fix with Byte", "Wake up preview")
        white: "bg-white font-semibold text-[#111111] hover:bg-white/90",
        ghost: "text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
        blue: "bg-ab-blue text-white hover:bg-ab-blue/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        // Text-only actions
        link: "h-auto rounded-none px-0 text-ab-ink underline-offset-4 hover:underline",
        danger: "h-auto rounded-none px-0 text-ab-status-pink hover:underline underline-offset-4",
      },
      size: {
        xs: "h-7 px-2.5 text-[12px] [&_svg]:size-3.5",
        sm: "h-8 px-3 text-[13px] [&_svg]:size-3.5",
        default: "h-9 px-3.5 text-[13px] [&_svg]:size-4",
        md: "h-10 px-4 text-[14px] [&_svg]:size-4",
        lg: "h-11 px-5 text-[15px] [&_svg]:size-4",
        xl: "h-12 px-6 text-[15px] [&_svg]:size-4",
        // Circles: 28 / 32 / 36 / 40
        "icon-xs": "size-7 [&_svg]:size-3.5",
        "icon-sm": "size-8 [&_svg]:size-4",
        icon: "size-9 [&_svg]:size-4",
        "icon-lg": "size-10 [&_svg]:size-[17px]",
      },
    },
    compoundVariants: [
      { variant: "link", className: "h-auto px-0" },
      { variant: "danger", className: "h-auto px-0" },
    ],
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      type={asChild ? undefined : (type ?? "button")}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

// Round icon-only button used in top bars: 32px with a ring and surface fill (history, new chat, share).
type IconButtonProps = React.ComponentProps<"button"> & {
  label: string;
  size?: "xs" | "sm" | "md" | "lg";
  tone?: "ring" | "plain" | "raised";
  asChild?: boolean;
};

const ICON_BUTTON_SIZES = {
  xs: "size-7 [&_svg]:size-3.5",
  sm: "size-8 [&_svg]:size-4",
  md: "size-9 [&_svg]:size-4",
  lg: "size-10 [&_svg]:size-[17px]",
};

const ICON_BUTTON_TONES = {
  ring: "border border-ab-line bg-ab-surface text-ab-ink hover:bg-ab-raised",
  plain: "text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
  raised:
    "border border-ab-ring bg-ab-surface text-ab-ink shadow-[0_4px_7px_#00000066] hover:bg-ab-raised",
};

export function IconButton({
  label,
  size = "sm",
  tone = "ring",
  className,
  asChild = false,
  type,
  ...props
}: IconButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      type={asChild ? undefined : (type ?? "button")}
      aria-label={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60 disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
        ICON_BUTTON_SIZES[size],
        ICON_BUTTON_TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

export { buttonVariants };
