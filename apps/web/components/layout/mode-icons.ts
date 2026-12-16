// Icons and labels for the three product modes.
import { Clapperboard, Layers, Megaphone, type LucideIcon } from "lucide-react";
import type { AppMode } from "@/types/layout";

export const MODE_ORDER: ReadonlyArray<AppMode> = ["build", "video", "marketing"];

export const MODE_META: Record<AppMode, { label: string; Icon: LucideIcon }> = {
  build: { label: "Build", Icon: Layers },
  video: { label: "Video", Icon: Clapperboard },
  marketing: { label: "Marketing", Icon: Megaphone },
};
