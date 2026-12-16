// Lucide icons behind the icon names used by tool-step lines and suggestion chips.
import {
  AlarmClock,
  Bell,
  CalendarCheck,
  Check,
  FileText,
  GitBranch,
  Megaphone,
  Search,
  Sparkles,
  Store,
  type LucideIcon,
} from "lucide-react";
import type { ChatIconName } from "@/types/chat";

export const CHAT_ICONS: Record<ChatIconName, LucideIcon> = {
  search: Search,
  branch: GitBranch,
  file: FileText,
  check: Check,
  alarm: AlarmClock,
  bell: Bell,
  store: Store,
  calendar: CalendarCheck,
  megaphone: Megaphone,
  sparkles: Sparkles,
};
