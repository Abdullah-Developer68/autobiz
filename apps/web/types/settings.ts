// Web-only settings domain types shared across settings components, store, and sample data.
import type { Brand } from "@/components/ui/brand-icons";

export type SettingsSection =
  | "profile"
  | "workspace"
  | "members"
  | "connected"
  | "vault"
  | "notifications"
  | "billing"
  | "security";

export type NotificationPreferenceKey =
  | "buildStatus"
  | "postsApproval"
  | "weeklyAnalytics";

export type ConnectedServiceIcon = "key" | "database" | "triangle" | "sparkles";

export type ConnectedServiceItem = {
  id: string;
  name: string;
  description: string;
  icon: ConnectedServiceIcon;
  account: string;
  meta: string;
  status: "Connected" | "Disconnected";
};

export type SocialAccountChip = {
  brand: Brand;
  label: string;
};

export type MonthlyUsageMetric = {
  id: string;
  label: string;
  valueLabel: string;
  percent: number;
};

export type RotateTarget = {
  credentialId: string;
  provider: string;
  label: string;
};
