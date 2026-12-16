// Workspace Settings layout matching ui_settings.png (8-item left nav, main column, right rail).
"use client";

import {
  Bell,
  Building2,
  CreditCard,
  KeyRound,
  Plug,
  ScrollText,
  Shield,
  User,
  Users,
} from "lucide-react";
import { Breadcrumb, TopBar } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useSettingsActions, useSettingsSection } from "@/stores/settings";
import type { SettingsSection } from "@/types/settings";
import { AuditLogSection } from "./audit-log-section";
import { ConnectedServicesSection } from "./connected-services-section";
import { MembersSection } from "./members-section";
import {
  BillingUsageSection,
  NotificationsSettingsSection,
  ProfileSettingsSection,
  SecuritySettingsSection,
  WorkspaceOverviewSection,
} from "./other-sections";
import { SettingsRightRail } from "./settings-right-rail";
import { VaultSection } from "./vault-section";

const NAV_ITEMS: ReadonlyArray<{
  id: SettingsSection;
  label: string;
  Icon: typeof Plug;
}> = [
  { id: "profile", label: "Profile", Icon: User },
  { id: "workspace", label: "Workspace", Icon: Building2 },
  { id: "members", label: "Members & roles", Icon: Users },
  { id: "connected", label: "Connected services", Icon: Plug },
  { id: "vault", label: "API keys", Icon: KeyRound },
  { id: "notifications", label: "Notifications", Icon: Bell },
  { id: "billing", label: "Billing & usage", Icon: CreditCard },
  { id: "security", label: "Security", Icon: Shield },
];

export function WorkspaceSettingsView() {
  const { workspace } = useActiveWorkspace();
  const activeSection = useSettingsSection();
  const { sectionSelected } = useSettingsActions();

  const handleAuditButtonClick = () => {
    if (activeSection !== "connected" && activeSection !== "security") {
      sectionSelected("connected");
    }
    window.requestAnimationFrame(() => {
      document.getElementById("audit-log-card")?.scrollIntoView({ behavior: "smooth" });
    });
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-ab-bg">
      <TopBar
        left={
          <Breadcrumb
            items={[
              {
                label: `${workspace?.name ?? "Crumb & Co."} workspace`,
                href: workspace ? `/w/${workspace.slug}` : undefined,
              },
              { label: "Settings" },
            ]}
          />
        }
        right={
          <Button
            variant="outline"
            size="sm"
            onClick={handleAuditButtonClick}
            className="h-[32px] gap-[6px] px-[12px] text-[13px]"
          >
            <ScrollText className="size-[14px]" aria-hidden="true" />
            <span>Audit log</span>
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto">
        <div className="flex w-full flex-col gap-[16px] px-4 py-4 sm:px-[20px] sm:py-[20px] lg:flex-row lg:items-start">
          <nav
            aria-label="Settings sections"
            className="flex shrink-0 gap-[2px] overflow-x-auto pb-1 lg:w-[168px] lg:flex-col lg:pb-0"
          >
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => sectionSelected(id)}
                  className={cn(
                    "flex shrink-0 items-center gap-[10px] rounded-[10px] border px-[10px] py-[8px] text-left text-[13px] transition-colors",
                    active
                      ? "border-ab-line bg-ab-soft font-semibold text-ab-ink"
                      : "border-transparent font-normal text-ab-muted hover:bg-ab-soft/60 hover:text-ab-ink",
                  )}
                >
                  <Icon className="size-[15px] shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex min-w-0 flex-1 flex-col gap-[16px]">
            {activeSection === "connected" && (
              <>
                <ConnectedServicesSection />
                <VaultSection />
                <AuditLogSection />
              </>
            )}

            {activeSection === "profile" && <ProfileSettingsSection />}
            {activeSection === "workspace" && <WorkspaceOverviewSection />}
            {activeSection === "members" && <MembersSection />}
            {activeSection === "vault" && (
              <>
                <div className="flex flex-col gap-[4px]">
                  <h1 className="text-[20px] font-semibold leading-normal text-ab-ink">API keys</h1>
                  <p className="text-[13px] text-ab-muted">
                    Encrypted workspace API keys stored with AES-256-GCM.
                  </p>
                </div>
                <VaultSection />
              </>
            )}
            {activeSection === "notifications" && <NotificationsSettingsSection />}
            {activeSection === "billing" && <BillingUsageSection />}
            {activeSection === "security" && <SecuritySettingsSection />}
          </div>

          <SettingsRightRail />
        </div>
      </div>
    </div>
  );
}
