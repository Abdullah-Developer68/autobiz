// Select-style trigger: value (or placeholder) + up/down chevrons ("Select a project", "Industry").
import { ChevronsUpDown } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

type SelectButtonProps = React.ComponentProps<"button"> & {
  icon?: React.ReactNode;
  placeholder?: string;
  // "sm" = 34px radius 10 (sidebar), "md" = 42px radius 11 (dialog fields)
  size?: "sm" | "md";
  chevron?: React.ReactNode;
};

export function SelectButton({
  icon,
  placeholder,
  size = "sm",
  chevron,
  className,
  children,
  type,
  ...props
}: SelectButtonProps) {
  const empty = children === undefined || children === null || children === "";
  return (
    <button
      type={type ?? "button"}
      className={cn(
        "flex w-full items-center border bg-ab-surface text-left transition-colors outline-none hover:border-ab-border-strong focus-visible:ring-2 focus-visible:ring-ab-blue/60 data-[state=open]:border-ab-border-strong [&_svg]:shrink-0",
        size === "sm"
          ? "h-[34px] gap-2 rounded-[10px] border-ab-line px-2.5 text-[13px]"
          : "h-[42px] gap-2.5 rounded-[11px] border-ab-input-line px-3.5 text-[14px]",
        className,
      )}
      {...props}
    >
      {icon && <span className="text-ab-muted [&_svg]:size-[15px]">{icon}</span>}
      <span className={cn("min-w-0 flex-1 truncate", empty ? "text-ab-gray" : "text-ab-ink")}>
        {empty ? placeholder : children}
      </span>
      {chevron ?? <ChevronsUpDown className="size-3.5 text-ab-gray" aria-hidden="true" />}
    </button>
  );
}
