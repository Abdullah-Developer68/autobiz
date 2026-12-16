// Surface card: #242424 fill, #333 outline, radius 16 (14 for dense settings cards).
import * as React from "react";
import { cn } from "@/lib/utils";

type CardProps = React.ComponentProps<"div"> & {
  radius?: "md" | "lg" | "xl";
  padding?: "none" | "sm" | "md" | "lg";
};

const RADIUS = { md: "rounded-[14px]", lg: "rounded-[16px]", xl: "rounded-[18px]" };
const PADDING = { none: "", sm: "p-3", md: "p-3.5", lg: "p-4" };

export function Card({ className, radius = "lg", padding = "none", ...props }: CardProps) {
  return (
    <div
      className={cn(
        "border border-ab-line bg-ab-surface text-ab-ink",
        RADIUS[radius],
        PADDING[padding],
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex items-center gap-2.5", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 className={cn("text-[14px] font-semibold text-ab-ink", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-[12px] text-ab-muted", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("p-4 pt-0", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex items-center p-4 pt-0", className)} {...props} />;
}
