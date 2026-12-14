// Dialog for creating a new workspace and switching into it.
"use client";

import { useActivateWorkspace, useCreateWorkspace } from "@autobiz/api-client";
import { CreateWorkspaceBodySchema, type CreateWorkspaceBody } from "@autobiz/schemas";
import { useWorkspaceSelectionActions } from "@autobiz/stores";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useLayoutActions, useNewWorkspaceDialogOpen } from "@/stores/layout";
import { useToastActions } from "@/stores/toast";

export function NewWorkspaceDialog() {
  const open = useNewWorkspaceDialogOpen();
  const { newWorkspaceDialogClosed } = useLayoutActions();
  const { workspaceSelected } = useWorkspaceSelectionActions();
  const { toastPushed } = useToastActions();
  const router = useRouter();

  const createWorkspace = useCreateWorkspace();
  const activateWorkspace = useActivateWorkspace();

  const form = useForm<CreateWorkspaceBody>({
    resolver: zodResolver(CreateWorkspaceBodySchema),
    defaultValues: { name: "", slug: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const payload: CreateWorkspaceBody = {
        name: values.name.trim(),
        ...(values.slug?.trim() ? { slug: values.slug.trim() } : {}),
      };
      const created = await createWorkspace.mutateAsync(payload);
      workspaceSelected(created.workspace.id);
      await activateWorkspace.mutateAsync(created.workspace.id);
      toastPushed({ title: `Workspace "${created.workspace.name}" created`, variant: "success" });
      form.reset();
      newWorkspaceDialogClosed();
      router.push(`/w/${created.workspace.slug}`);
    } catch (err) {
      toastPushed({
        title: "Could not create workspace",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !next && newWorkspaceDialogClosed()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create a workspace</DialogTitle>
          <DialogDescription>
            Workspaces group your projects, team roles, API vault keys, and audit trail.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="workspace-name" className="block text-xs font-medium text-ab-body">
              Workspace name
            </label>
            <Input
              id="workspace-name"
              placeholder="Acme Bakery"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="workspace-slug" className="block text-xs font-medium text-ab-body">
              URL slug <span className="text-ab-gray">(optional)</span>
            </label>
            <Input
              id="workspace-slug"
              placeholder="acme-bakery"
              className="font-mono text-xs"
              {...form.register("slug")}
            />
            {form.formState.errors.slug && (
              <p className="text-xs text-destructive">{form.formState.errors.slug.message}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={newWorkspaceDialogClosed}>
              Cancel
            </Button>
            <Button type="submit" disabled={createWorkspace.isPending}>
              {createWorkspace.isPending && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              <span>Create workspace</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
