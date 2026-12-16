// Secondary left-nav settings sections (Profile, Workspace, Notifications, Billing & usage, Security).
"use client";

import { CheckCircle2, LogOut, Moon, Plus, Shield, ShieldAlert, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Avatar, DEFAULT_AVATAR_SRC } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatusPill } from "@/components/ui/status-pill";
import { Switch } from "@/components/ui/switch";
import { signOut } from "@/lib/auth-client";
import { useModuleToast } from "@/lib/sample/modules";
import { SETTINGS_SAMPLE } from "@/lib/sample/settings";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useLayoutActions } from "@/stores/layout";
import { useNotificationPref, useSettingsActions } from "@/stores/settings";
import { useToastActions } from "@/stores/toast";
import type { NotificationPreferenceKey } from "@/types/settings";
import { AuditLogSection } from "./audit-log-section";

export function ProfileSettingsSection() {
  const { user } = useActiveWorkspace();
  const { toastPushed } = useToastActions();
  const [displayName, setDisplayName] = useState(user?.name ?? "");

  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="text-[20px] font-semibold leading-normal text-ab-ink">Profile</h1>
        <p className="text-[13px] text-ab-muted">
          Personal details shown to teammates in your AutoBiz workspaces.
        </p>
      </div>

      <div className="flex flex-col gap-[16px] rounded-[14px] border border-ab-line bg-ab-surface p-[16px]">
        <div className="flex items-center gap-3.5">
          <Avatar src={user?.image ?? DEFAULT_AVATAR_SRC} name={user?.name} size={48} />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-ab-ink">
              {user?.name ?? "AutoBiz Founder"}
            </p>
            <p className="truncate text-[12px] text-ab-muted">{user?.email ?? "—"}</p>
          </div>
          {user?.emailVerified && (
            <StatusPill
              label="Verified"
              tone="green"
              icon={<CheckCircle2 className="size-3" aria-hidden="true" />}
              className="ml-auto"
            />
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            toastPushed({ title: "Profile preferences updated locally", variant: "success" });
          }}
          className="grid grid-cols-1 gap-[14px] border-t border-ab-line pt-[14px] sm:grid-cols-2"
        >
          <Field label="Full name" htmlFor="settings-profile-name">
            <Input
              id="settings-profile-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={user?.name ?? "Amina Yusuf"}
            />
          </Field>

          <Field label="Work email" htmlFor="settings-profile-email">
            <Input
              id="settings-profile-email"
              value={user?.email ?? ""}
              disabled
              readOnly
            />
          </Field>

          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" size="sm">
              Save profile
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function WorkspaceOverviewSection() {
  const { workspace } = useActiveWorkspace();
  const { newWorkspaceDialogOpened } = useLayoutActions();
  const { theme, setTheme } = useTheme();
  const { toastPushed } = useToastActions();
  const [nameDraft, setNameDraft] = useState(workspace?.name ?? "");

  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="text-[20px] font-semibold leading-normal text-ab-ink">Workspace</h1>
        <p className="text-[13px] text-ab-muted">
          General workspace identity, theme preferences, and team isolation.
        </p>
      </div>

      <div className="flex flex-col gap-[16px] rounded-[14px] border border-ab-line bg-ab-surface p-[16px]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold text-ab-ink">Workspace details</h2>
            <p className="mt-0.5 text-[12px] text-ab-muted">
              Projects, vault keys, and members are scoped to this workspace.
            </p>
          </div>
          <StatusPill label={(workspace?.plan ?? "pro").toUpperCase()} tone="green" />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            toastPushed({ title: "Workspace name saved locally", variant: "success" });
          }}
          className="grid grid-cols-1 gap-[14px] sm:grid-cols-2"
        >
          <Field label="Workspace name" htmlFor="settings-workspace-name">
            <Input
              id="settings-workspace-name"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder={workspace?.name ?? "Crumb & Co."}
            />
          </Field>

          <Field label="Workspace slug" htmlFor="settings-workspace-slug">
            <Input
              id="settings-workspace-slug"
              value={workspace?.slug ?? ""}
              disabled
              readOnly
              className="font-mono text-[13px]"
            />
          </Field>

          <div className="flex items-center justify-between border-t border-ab-line pt-[14px] sm:col-span-2">
            <div>
              <p className="text-[13px] font-medium text-ab-ink">Appearance</p>
              <p className="text-[11px] text-ab-muted">
                Dark studio is the default AutoBiz workspace theme.
              </p>
            </div>
            <div className="inline-flex rounded-full border border-ab-line bg-ab-stage p-[3px]">
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors",
                  theme !== "light"
                    ? "border border-ab-border-strong bg-ab-soft text-ab-ink"
                    : "text-ab-muted hover:text-ab-ink",
                )}
              >
                <Moon className="size-3.5" aria-hidden="true" />
                <span>Dark</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors",
                  theme === "light"
                    ? "border border-ab-border-strong bg-ab-soft text-ab-ink"
                    : "text-ab-muted hover:text-ab-ink",
                )}
              >
                <Sun className="size-3.5" aria-hidden="true" />
                <span>Light</span>
              </button>
            </div>
          </div>

          <div className="flex justify-end sm:col-span-2">
            <Button type="submit" size="sm">
              Save workspace
            </Button>
          </div>
        </form>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-[14px] border border-ab-line bg-ab-surface p-[16px]">
        <div>
          <h2 className="text-[14px] font-semibold text-ab-ink">Create another workspace</h2>
          <p className="mt-0.5 text-[12px] text-ab-muted">
            Separate client projects, permissions, and encrypted API keys.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={newWorkspaceDialogOpened}>
          <Plus className="size-3.5" aria-hidden="true" />
          <span>New workspace</span>
        </Button>
      </div>
    </div>
  );
}

const NOTIFICATION_ITEMS: ReadonlyArray<{
  key: NotificationPreferenceKey;
  title: string;
  description: string;
}> = [
  {
    key: "buildStatus",
    title: "Build finished or failed",
    description: "Get notified when Byte finishes a blueprint or hits an error.",
  },
  {
    key: "postsApproval",
    title: "Posts waiting for approval",
    description: "Alerts when Bizzy schedules drafts that need sign-off.",
  },
  {
    key: "weeklyAnalytics",
    title: "Weekly analytics report",
    description: "Monday summary of app visits, reels, and campaign conversions.",
  },
];

function NotificationPrefRow({
  prefKey,
  title,
  description,
}: {
  prefKey: NotificationPreferenceKey;
  title: string;
  description: string;
}) {
  const checked = useNotificationPref(prefKey);
  const { notificationToggled } = useSettingsActions();

  return (
    <div className="flex items-center justify-between gap-4 border-t border-ab-line py-[12px] first:border-t-0 first:pt-0 last:pb-0">
      <div>
        <label
          htmlFor={`main-notify-${prefKey}`}
          className="cursor-pointer text-[13px] font-medium text-ab-ink"
        >
          {title}
        </label>
        <p className="mt-0.5 text-[12px] text-ab-muted">{description}</p>
      </div>
      <Switch
        id={`main-notify-${prefKey}`}
        checked={checked}
        onCheckedChange={(next) => notificationToggled(prefKey, next)}
      />
    </div>
  );
}

export function NotificationsSettingsSection() {
  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="text-[20px] font-semibold leading-normal text-ab-ink">Notifications</h1>
        <p className="text-[13px] text-ab-muted">
          Choose which workspace updates reach your inbox and bell menu.
        </p>
      </div>

      <div className="flex flex-col rounded-[14px] border border-ab-line bg-ab-surface p-[16px]">
        {NOTIFICATION_ITEMS.map((item) => (
          <NotificationPrefRow
            key={item.key}
            prefKey={item.key}
            title={item.title}
            description={item.description}
          />
        ))}
        <div className="mt-3 flex items-center gap-[6px] border-t border-ab-line pt-3 text-[11px] text-ab-gray">
          <ShieldAlert className="size-[13px] shrink-0" aria-hidden="true" />
          <span>Security alerts are always sent, even when muted.</span>
        </div>
      </div>
    </div>
  );
}

export function BillingUsageSection() {
  const { workspace } = useActiveWorkspace();
  const moduleToast = useModuleToast();

  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="text-[20px] font-semibold leading-normal text-ab-ink">
          Billing &amp; usage
        </h1>
        <p className="text-[13px] text-ab-muted">
          Track monthly AI build quotas, sandbox hours, and workspace plan limits.
        </p>
      </div>

      <div className="flex flex-col gap-[14px] rounded-[14px] border border-ab-line bg-ab-surface p-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-semibold capitalize text-ab-ink">
                {workspace?.plan ?? SETTINGS_SAMPLE.billingPlan.name} plan
              </h2>
              <StatusPill label="Active" tone="green" />
            </div>
            <p className="mt-1 text-[12px] text-ab-muted">
              {SETTINGS_SAMPLE.billingPlan.price} · {SETTINGS_SAMPLE.billingPlan.renewal}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => moduleToast("deploy", "Plan billing upgrades arrive in a later module.")}
          >
            Manage plan
          </Button>
        </div>

        <div className="space-y-3 border-t border-ab-line pt-3">
          {SETTINGS_SAMPLE.monthlyUsage.map((metric) => (
            <div key={metric.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-ab-muted">{metric.label}</span>
                <span className="font-medium text-ab-ink">{metric.valueLabel}</span>
              </div>
              <ProgressBar value={metric.percent} tone="green" track="soft" height={6} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SecuritySettingsSection() {
  const router = useRouter();
  const { user } = useActiveWorkspace();
  const { toastPushed } = useToastActions();

  const handleSignOut = async () => {
    await signOut();
    toastPushed({ title: "Signed out" });
    router.replace("/sign-in");
  };

  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="flex flex-col gap-[4px]">
        <h1 className="text-[20px] font-semibold leading-normal text-ab-ink">Security</h1>
        <p className="text-[13px] text-ab-muted">
          Session protection, credential encryption, and workspace audit trail.
        </p>
      </div>

      <div className="flex flex-col gap-[14px] rounded-[14px] border border-ab-line bg-ab-surface p-[16px]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] border border-ab-line bg-ab-soft">
              <Shield className="size-4 text-ab-accent" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-[14px] font-semibold text-ab-ink">Active session</h2>
              <p className="mt-0.5 text-[12px] text-ab-muted">
                Signed in as {user?.email ?? "—"} · HTTP-only cookie with 5-attempt lockout protection.
              </p>
            </div>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={() => void handleSignOut()}>
            <LogOut className="size-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </div>

      <AuditLogSection />
    </div>
  );
}
