// Toggle switch: on = white track with dark knob, off = #3A3A3A track with gray knob (settings, calendar).
"use client";

import { Switch as RadixSwitch } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: React.ComponentProps<typeof RadixSwitch.Root>) {
  return (
    <RadixSwitch.Root
      className={cn(
        "peer inline-flex h-5 w-[34px] shrink-0 items-center rounded-full bg-ab-ring p-[3px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-white",
        className,
      )}
      {...props}
    >
      <RadixSwitch.Thumb className="block size-3.5 rounded-full bg-ab-muted transition-transform data-[state=checked]:translate-x-3.5 data-[state=checked]:bg-[#111111]" />
    </RadixSwitch.Root>
  );
}
