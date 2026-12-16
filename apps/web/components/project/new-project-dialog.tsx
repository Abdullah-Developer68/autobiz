// "Set up your project" modal (ui_setup): 3-step stepper, 3-60 project name counter, industry select,
// building-type chips, collaborators token bar from real workspace members, and keyboard hints.
"use client";

import { useCreateProject, useWorkspaceMembers } from "@autobiz/api-client";
import { CreateProjectBodySchema } from "@autobiz/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  ChevronsUpDown,
  CornerDownLeft,
  Globe,
  GraduationCap,
  HeartPulse,
  LayoutDashboard,
  Loader2,
  Monitor,
  ShoppingBag,
  Store,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Stepper } from "@/components/ui/stepper";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useChatActions } from "@/stores/chat";
import {
  useNewProjectDialogOpen,
  useNewProjectSetupPrompt,
  useProjectActions,
} from "@/stores/project";
import { useToastActions } from "@/stores/toast";

type NewProjectFormValues = z.infer<typeof CreateProjectBodySchema>;

const INDUSTRIES: ReadonlyArray<{ id: string; label: string; Icon: LucideIcon }> = [
  { id: "food", label: "Food & beverage", Icon: Utensils },
  { id: "health", label: "Health & wellness", Icon: HeartPulse },
  { id: "retail", label: "Retail & e-commerce", Icon: Store },
  { id: "saas", label: "SaaS & software", Icon: Monitor },
  { id: "services", label: "Professional services", Icon: Briefcase },
  { id: "education", label: "Education", Icon: GraduationCap },
];

const ARCHETYPES: ReadonlyArray<{ id: string; label: string; Icon: LucideIcon }> = [
  { id: "web-app", label: "Web app", Icon: Globe },
  { id: "booking", label: "Booking portal", Icon: CalendarDays },
  { id: "store", label: "Online store", Icon: ShoppingBag },
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!first) return "?";
  if (parts.length === 1 || !last) return first.slice(0, 2).toUpperCase();
  return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}

function shortMemberName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!first || parts.length <= 1 || !last) return name;
  return `${first} ${last[0] ?? ""}.`;
}

function capitalizeRole(role: string): string {
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export function NewProjectDialog() {
  const open = useNewProjectDialogOpen();
  const setupPrompt = useNewProjectSetupPrompt();
  const { newProjectDialogClosed } = useProjectActions();
  const { initialPromptQueued } = useChatActions();
  const { toastPushed } = useToastActions();
  const { workspace, canEdit } = useActiveWorkspace();
  const router = useRouter();

  const [industryId, setIndustryId] = useState<string>("food");
  const [selectedArchetype, setSelectedArchetype] = useState<string>("store");
  const [collabQuery, setCollabQuery] = useState("");

  const createProject = useCreateProject(workspace?.id ?? "");
  const membersQuery = useWorkspaceMembers(workspace?.id ?? null);
  const members = membersQuery.data?.members ?? [];

  const form = useForm<NewProjectFormValues>({
    resolver: zodResolver(CreateProjectBodySchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const nameValue = useWatch({ control: form.control, name: "name" }) ?? "";
  const activeIndustry = INDUSTRIES.find((i) => i.id === industryId) ?? INDUSTRIES[0]!;
  const IndustryIcon = activeIndustry.Icon;

  const onSubmit = form.handleSubmit(async (values) => {
    if (!workspace || !canEdit) return;
    const archetype = ARCHETYPES.find((a) => a.id === selectedArchetype);
    const description =
      values.description?.trim() || `${activeIndustry.label} · ${archetype?.label ?? "Web app"}`;

    try {
      const created = await createProject.mutateAsync({
        name: values.name.trim(),
        description,
      });

      if (setupPrompt?.trim()) {
        initialPromptQueued(created.project.id, setupPrompt.trim());
      }

      toastPushed({
        title: `Created "${created.project.name}"`,
        description: setupPrompt?.trim() ? "Byte is starting your first blueprint." : undefined,
        variant: "success",
      });
      form.reset();
      setCollabQuery("");
      newProjectDialogClosed();
      router.push(`/w/${workspace.slug}/p/${created.project.id}`);
    } catch (err) {
      toastPushed({
        title: "Could not create project",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !next && newProjectDialogClosed()}>
      <DialogContent className="max-w-[560px] rounded-[24px] border-[#3A3A3A] bg-ab-bg p-6">
        <div className="flex flex-col gap-[18px]">
          <div className="flex flex-col gap-1 pr-10">
            <DialogTitle className="text-[20px] font-semibold text-ab-ink">
              Set up your project
            </DialogTitle>
            <DialogDescription className="text-[13px] text-ab-muted">
              Byte uses this to pick the right starting blueprint.
            </DialogDescription>
          </div>

          <Stepper steps={["Details", "Review", "Build"]} current={0} />

          <form onSubmit={onSubmit} className="flex flex-col gap-[16px]">
            {/* Project name */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="new-project-name" className="text-[13px] font-medium text-ab-ink">
                  Project name
                </label>
                <span className="font-mono text-[12px] text-ab-gray">{nameValue.length} / 60</span>
              </div>
              <input
                id="new-project-name"
                type="text"
                placeholder="Crumb & Co."
                maxLength={60}
                autoFocus
                aria-invalid={Boolean(form.formState.errors.name)}
                {...form.register("name")}
                className="h-[44px] w-full rounded-[12px] border border-ab-ring bg-ab-surface px-3.5 text-[14px] text-ab-ink placeholder:text-ab-gray focus:border-white/50 focus:outline-none"
              />
              {form.formState.errors.name && (
                <p className="text-[12px] text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            {/* Industry */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="new-project-industry" className="text-[13px] font-medium text-ab-ink">
                Industry
              </label>
              <div className="relative flex items-center">
                <IndustryIcon
                  className="pointer-events-none absolute left-3.5 size-4 text-ab-muted"
                  aria-hidden="true"
                />
                <select
                  id="new-project-industry"
                  value={industryId}
                  onChange={(e) => setIndustryId(e.target.value)}
                  className="h-[44px] w-full appearance-none rounded-[12px] border border-ab-line bg-ab-surface pl-10 pr-9 text-[14px] text-ab-ink focus:border-ab-ring focus:outline-none"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind.id} value={ind.id} className="bg-ab-bg text-ab-ink">
                      {ind.label}
                    </option>
                  ))}
                </select>
                <ChevronsUpDown
                  className="pointer-events-none absolute right-3.5 size-4 text-ab-gray"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* What are you building? */}
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-ab-ink">What are you building?</span>
              <div className="flex flex-wrap gap-2">
                {ARCHETYPES.map(({ id, label, Icon }) => {
                  const active = selectedArchetype === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedArchetype(id)}
                      className={cn(
                        "inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors",
                        active
                          ? "border-ab-ring bg-ab-raised font-medium text-ab-ink"
                          : "border-ab-line bg-ab-surface text-ab-muted hover:border-ab-ring hover:text-ab-ink",
                      )}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Collaborators */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-ab-ink">Collaborators</span>
                <span className="text-[12px] text-ab-gray">Inherit workspace roles</span>
              </div>
              <div className="flex min-h-[44px] flex-wrap items-center gap-2 rounded-[12px] border border-ab-line bg-ab-surface px-2.5 py-1.5">
                {members.slice(0, 2).map((member) => (
                  <span
                    key={member.userId}
                    className="inline-flex h-[28px] items-center gap-1.5 rounded-full border border-ab-line bg-ab-bg pl-1 pr-2.5 text-[12px]"
                  >
                    <span className="flex size-5 items-center justify-center rounded-full bg-ab-raised text-[10px] font-semibold text-ab-ink">
                      {initialsOf(member.user.name)}
                    </span>
                    <span className="font-medium text-ab-ink">
                      {shortMemberName(member.user.name)}
                    </span>
                    <span className="text-ab-gray">{capitalizeRole(member.role)}</span>
                  </span>
                ))}
                <input
                  type="text"
                  value={collabQuery}
                  onChange={(e) => setCollabQuery(e.target.value)}
                  placeholder="Add by name or email..."
                  aria-label="Filter collaborators"
                  className="min-w-[140px] flex-1 bg-transparent px-1 text-[13px] text-ab-ink placeholder:text-ab-gray focus:outline-none"
                />
              </div>
            </div>

            {/* Keyboard hints row */}
            <div className="flex items-center gap-8 pt-0.5 text-[11.5px] text-ab-gray">
              <span className="inline-flex items-center gap-1.5">
                <kbd className="rounded-[5px] border border-ab-line bg-ab-surface px-1.5 py-0.5 font-mono text-[10.5px] text-ab-muted">
                  Esc
                </kbd>
                <span>close</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="rounded-[5px] border border-ab-line bg-ab-surface px-1.5 py-0.5 font-mono text-[10.5px] text-ab-muted">
                  Tab
                </kbd>
                <span>next field</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="inline-flex items-center rounded-[5px] border border-ab-line bg-ab-surface px-1.5 py-0.5 font-mono text-[10.5px] text-ab-muted">
                  <CornerDownLeft className="size-3" aria-hidden="true" />
                </kbd>
                <span>select</span>
              </span>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 sm:flex-nowrap">
              <span className="text-[12px] text-ab-gray">
                You can change all of this later in chat.
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={newProjectDialogClosed}
                  className="inline-flex h-[38px] shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-ab-line bg-transparent px-4 text-[13.5px] font-medium text-ab-ink transition-colors hover:bg-ab-soft"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  aria-label="Create project"
                  disabled={createProject.isPending || !canEdit}
                  className="inline-flex h-[38px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ab-accent px-4 text-[13.5px] font-semibold text-[#111111] transition-colors hover:bg-ab-accent/90 disabled:opacity-50"
                >
                  {createProject.isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <>
                      <span>Create project</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
