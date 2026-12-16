// Menu (ui_video "Insert generated clip", workspace switcher): popover look, 10px-radius items, check on current.
"use client";

import { Check } from "lucide-react";
import { DropdownMenu as RadixMenu } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

export const DropdownMenu = RadixMenu.Root;
export const DropdownMenuTrigger = RadixMenu.Trigger;
export const DropdownMenuGroup = RadixMenu.Group;
export const DropdownMenuRadioGroup = RadixMenu.RadioGroup;

export function DropdownMenuContent({
  className,
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof RadixMenu.Content>) {
  return (
    <RadixMenu.Portal>
      <RadixMenu.Content
        sideOffset={sideOffset}
        className={cn(
          "z-50 min-w-[220px] overflow-hidden rounded-[14px] border border-ab-popover-line bg-ab-popover p-1.5 text-ab-ink shadow-[0_16px_42px_#00000099] outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
          className,
        )}
        {...props}
      />
    </RadixMenu.Portal>
  );
}

// Section label ("Insert generated clip", "Workspaces")
export function DropdownMenuLabel({
  className,
  ...props
}: React.ComponentProps<typeof RadixMenu.Label>) {
  return (
    <RadixMenu.Label
      className={cn("px-2.5 pb-1.5 pt-1 text-[11px] font-medium text-ab-gray", className)}
      {...props}
    />
  );
}

type ItemProps = React.ComponentProps<typeof RadixMenu.Item> & {
  icon?: React.ReactNode;
  description?: React.ReactNode;
  checked?: boolean;
  tone?: "default" | "danger";
};

export function DropdownMenuItem({
  className,
  icon,
  description,
  checked,
  tone = "default",
  children,
  ...props
}: ItemProps) {
  return (
    <RadixMenu.Item
      className={cn(
        "flex w-full cursor-pointer select-none items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] outline-none transition-colors data-[highlighted]:bg-ab-soft data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
        checked && "bg-ab-soft",
        tone === "danger" ? "text-ab-status-pink" : "text-ab-ink",
        className,
      )}
      {...props}
    >
      {icon && <span className={cn(tone === "danger" ? "" : "text-ab-muted")}>{icon}</span>}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{children}</span>
        {description && <span className="truncate text-[11px] text-ab-gray">{description}</span>}
      </span>
      {checked && <Check className="text-ab-ink" aria-hidden="true" />}
    </RadixMenu.Item>
  );
}

export function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof RadixMenu.Separator>) {
  return (
    <RadixMenu.Separator className={cn("-mx-1.5 my-1.5 h-px bg-ab-line", className)} {...props} />
  );
}
