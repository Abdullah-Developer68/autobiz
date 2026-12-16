// Text inputs: 42px field (#242424 fill, #363636 ring, radius 11), icon variant and search pill.
import * as React from "react";
import { cn } from "@/lib/utils";

const FIELD =
  "h-[42px] w-full rounded-[11px] border border-ab-input-line bg-ab-surface text-[14px] text-ab-ink placeholder:text-ab-gray transition-colors outline-none focus-visible:border-ab-chip-selected disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-ab-status-pink/60";

export function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return <input type={type} className={cn(FIELD, "px-3.5", className)} {...props} />;
}

type InputWithIconProps = React.ComponentProps<"input"> & {
  icon?: React.ReactNode;
  // Right slot: eye toggle, count, kbd hint
  trailing?: React.ReactNode;
  containerClassName?: string;
  // "field" = 42px form input, "search" = 34px pill (top bars), "compact" = 34px radius 10 (popover search)
  variant?: "field" | "search" | "compact";
};

const WRAP = {
  field: "h-[42px] rounded-[11px] px-3.5 gap-2.5 [&_svg]:size-[15px]",
  search: "h-[34px] rounded-full px-3 gap-2 [&_svg]:size-3.5",
  compact: "h-[34px] rounded-[10px] px-2.5 gap-2 [&_svg]:size-3.5",
};

const TEXT = { field: "text-[14px]", search: "text-[12px]", compact: "text-[13px]" };

export function InputWithIcon({
  icon,
  trailing,
  className,
  containerClassName,
  variant = "field",
  ...props
}: InputWithIconProps) {
  return (
    <div
      className={cn(
        "flex w-full items-center border border-ab-input-line bg-ab-surface text-ab-gray transition-colors focus-within:border-ab-chip-selected [&_svg]:shrink-0",
        variant === "compact" && "border-ab-ring",
        variant === "search" && "border-ab-line",
        WRAP[variant],
        containerClassName,
      )}
    >
      {icon}
      <input
        className={cn(
          "h-full min-w-0 flex-1 bg-transparent text-ab-ink placeholder:text-ab-gray outline-none disabled:cursor-not-allowed",
          TEXT[variant],
          className,
        )}
        {...props}
      />
      {trailing}
    </div>
  );
}

// Label row above a field: label left, optional counter / action right.
export function Field({
  label,
  htmlFor,
  right,
  error,
  className,
  children,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  right?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2.5">
        <label htmlFor={htmlFor} className="text-[12px] font-medium text-ab-body">
          {label}
        </label>
        {right}
      </div>
      {children}
      {error && <p className="text-[12px] text-ab-status-pink">{error}</p>}
    </div>
  );
}

// "12 / 60" counter for the right side of a Field label row.
export function FieldCounter({ value, max }: { value: number; max: number }) {
  return (
    <span className={cn("text-[11px]", value > max ? "text-ab-status-pink" : "text-ab-gray")}>
      {value} / {max}
    </span>
  );
}
