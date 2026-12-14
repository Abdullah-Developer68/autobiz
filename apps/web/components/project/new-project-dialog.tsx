// New project setup modal matching new-project-setup.png with optional initial Byte prompt.
"use client";

import { useCreateProject } from "@autobiz/api-client";
import { CreateProjectBodySchema, PROMPT_MAX_LENGTH } from "@autobiz/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  CalendarDays,
  Globe,
  LayoutDashboard,
  Loader2,
  ShoppingBag,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { cn } from "@/lib/utils";
import { useChatActions } from "@/stores/chat";
import { useNewProjectDialogOpen, useProjectActions } from "@/stores/project";
import { useToastActions } from "@/stores/toast";

const NewProjectFormSchema = CreateProjectBodySchema.extend({
  initialPrompt: z.string().max(PROMPT_MAX_LENGTH).optional(),
});

type NewProjectFormValues = z.infer<typeof NewProjectFormSchema>;

const ARCHETYPES = [
  { id: "web-app", label: "Web app", Icon: Globe },
  { id: "booking", label: "Booking portal", Icon: CalendarDays },
  { id: "store", label: "Online store", Icon: ShoppingBag },
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
] as const;

export function NewProjectDialog() {
  const open = useNewProjectDialogOpen();
  const { newProjectDialogClosed } = useProjectActions();
  const { initialPromptQueued } = useChatActions();
  const { toastPushed } = useToastActions();
  const { workspace, canEdit } = useActiveWorkspace();
  const router = useRouter();
  const [selectedArchetype, setSelectedArchetype] = useState<string>("store");

  const createProject = useCreateProject(workspace?.id ?? "");

  const form = useForm<NewProjectFormValues>({
    resolver: zodResolver(NewProjectFormSchema),
    defaultValues: {
      name: "",
      description: "",
      initialPrompt: "",
    },
  });

  const nameValue = useWatch({ control: form.control, name: "name" }) ?? "";

  const onSubmit = form.handleSubmit(async (values) => {
    if (!workspace || !canEdit) return;
    try {
      const created = await createProject.mutateAsync({
        name: values.name.trim(),
        description: values.description?.trim() ? values.description.trim() : undefined,
      });

      const prompt = values.initialPrompt?.trim();
      if (prompt) {
        initialPromptQueued(created.project.id, prompt);
      }

      toastPushed({
        title: `Created "${created.project.name}"`,
        description: prompt ? "Byte is starting your first blueprint." : undefined,
        variant: "success",
      });
      form.reset();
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
      <DialogContent className="max-w-[540px]">
        <DialogHeader>
          <DialogTitle>Set up your project</DialogTitle>
          <DialogDescription>Byte uses this to pick the right starting blueprint.</DialogDescription>
        </DialogHeader>

        {/* 3-step indicator matching new-project-setup.png */}
        <div className="mt-4 flex items-center gap-3 text-xs">
          <div className="flex items-center gap-2 font-medium text-ab-ink">
            <span className="flex size-5 items-center justify-center rounded-full bg-ab-ink text-[11px] font-semibold text-ab-on-ink">
              1
            </span>
            <span>Details</span>
          </div>
          <div className="h-px flex-1 bg-ab-line" />
          <div className="flex items-center gap-2 text-ab-gray">
            <span className="flex size-5 items-center justify-center rounded-full border border-ab-line text-[11px]">
              2
            </span>
            <span>Blueprint</span>
          </div>
          <div className="h-px flex-1 bg-ab-line" />
          <div className="flex items-center gap-2 text-ab-gray">
            <span className="flex size-5 items-center justify-center rounded-full border border-ab-line text-[11px]">
              3
            </span>
            <span>Approve</span>
          </div>
        </div>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="new-project-name" className="text-xs font-medium text-ab-body">
                Project name
              </label>
              <span className="font-mono text-[11px] text-ab-gray">{nameValue.length} / 100</span>
            </div>
            <Input
              id="new-project-name"
              placeholder="Crumb & Co."
              maxLength={100}
              autoFocus
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="new-project-description" className="text-xs font-medium text-ab-body">
              Description <span className="text-ab-gray">(optional)</span>
            </label>
            <Input
              id="new-project-description"
              placeholder="Bakery storefront with morning pickup slots and oven board"
              {...form.register("description")}
            />
            {form.formState.errors.description && (
              <p className="text-xs text-destructive">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-ab-body">What are you building?</span>
            <div className="flex flex-wrap gap-2">
              {ARCHETYPES.map(({ id, label, Icon }) => {
                const active = selectedArchetype === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedArchetype(id)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors",
                      active
                        ? "border-ab-border-strong bg-ab-raised font-medium text-ab-ink"
                        : "border-ab-line bg-ab-bg text-ab-muted hover:border-ab-border-strong hover:text-ab-ink",
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="new-project-prompt" className="text-xs font-medium text-ab-body">
              First prompt for Byte <span className="text-ab-gray">(optional)</span>
            </label>
            <Textarea
              id="new-project-prompt"
              rows={3}
              placeholder="Build an online bakery store with daily bake inventory, morning pickup slots, and an order dashboard..."
              {...form.register("initialPrompt")}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-ab-gray">You can change all of this later in chat.</span>
            <div className="flex items-center gap-2.5">
              <Button type="button" variant="outline" onClick={newProjectDialogClosed}>
                Cancel
              </Button>
              <Button type="submit" disabled={createProject.isPending || !canEdit}>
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
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
