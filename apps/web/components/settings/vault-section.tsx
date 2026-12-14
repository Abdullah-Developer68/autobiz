// Owner-only encrypted API key vault section (shows only last4, never full secrets).
"use client";

import { useCreateCredential, useCredentials, useDeleteCredential } from "@autobiz/api-client";
import { CreateCredentialBodySchema, type CreateCredentialBody } from "@autobiz/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Loader2, Plus, ShieldAlert } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelativeTime } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import { useAddKeyDialogOpen, useSettingsActions } from "@/stores/settings";
import { useToastActions } from "@/stores/toast";

const PROVIDERS = ["OpenRouter", "Clerk", "Convex", "Vercel", "Stripe", "Custom"] as const;

export function VaultSection() {
  const { workspace, isOwner } = useActiveWorkspace();
  const dialogOpen = useAddKeyDialogOpen();
  const { addKeyDialogOpened, addKeyDialogClosed } = useSettingsActions();
  const { toastPushed } = useToastActions();

  const workspaceId = workspace?.id ?? "";
  const credentialsQuery = useCredentials(isOwner ? workspaceId : null);
  const createCredential = useCreateCredential(workspaceId);
  const deleteCredential = useDeleteCredential(workspaceId);

  const form = useForm<CreateCredentialBody>({
    resolver: zodResolver(CreateCredentialBodySchema),
    defaultValues: {
      provider: "OpenRouter",
      label: "",
      secret: "",
    },
  });

  if (!isOwner) {
    return (
      <div className="rounded-[16px] border border-ab-line bg-ab-surface p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-ab-warning" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-ab-ink">API key vault</h2>
            <p className="text-sm text-ab-muted">
              Only workspace owners can view or manage encrypted API credentials.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const credentials = credentialsQuery.data?.credentials ?? [];

  const handleAddKey = form.handleSubmit(async (values) => {
    try {
      await createCredential.mutateAsync({
        provider: values.provider.trim(),
        label: values.label.trim(),
        secret: values.secret.trim(),
      });
      toastPushed({ title: `Saved ${values.provider} key`, variant: "success" });
      form.reset({ provider: "OpenRouter", label: "", secret: "" });
      addKeyDialogClosed();
    } catch (err) {
      toastPushed({
        title: "Could not save credential",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  });

  const handleRevoke = async (credentialId: string, label: string) => {
    try {
      await deleteCredential.mutateAsync(credentialId);
      toastPushed({ title: `Revoked "${label}"`, variant: "success" });
    } catch (err) {
      toastPushed({
        title: "Could not revoke key",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  return (
    <div className="rounded-[16px] border border-ab-line bg-ab-surface p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-ab-ink">API key vault</h2>
          <p className="mt-0.5 text-xs text-ab-muted">
            Secrets are encrypted with AES-256-GCM. Only the last 4 characters are ever returned.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addKeyDialogOpened}
          className="shrink-0"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add key</span>
        </Button>
      </div>

      {credentialsQuery.isLoading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : credentials.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[12px] border border-dashed border-ab-line py-8 text-center">
          <KeyRound className="size-5 text-ab-gray" aria-hidden="true" />
          <p className="text-xs text-ab-muted">No API keys stored in this workspace yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-ab-line">
          {credentials.map((cred) => (
            <div
              key={cred.id}
              className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
            >
              <div className="min-w-[160px]">
                <p className="text-sm font-medium text-ab-ink">{cred.provider}</p>
                <p className="text-xs text-ab-muted">{cred.label}</p>
              </div>

              <span className="font-mono text-xs text-ab-muted">
                ••••••••••••{cred.last4}
              </span>

              <div className="flex items-center gap-3">
                <span className="text-xs text-ab-gray">
                  Added {formatRelativeTime(cred.createdAt)}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={deleteCredential.isPending}
                  onClick={() => void handleRevoke(cred.id, cred.label)}
                  className="text-ab-danger-pink hover:border-destructive/50 hover:text-destructive"
                >
                  Revoke
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(next) => !next && addKeyDialogClosed()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add API credential</DialogTitle>
            <DialogDescription>
              Encrypted before storage. You will not be able to view the full key again.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddKey} className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="vault-provider" className="block text-xs font-medium text-ab-body">
                Provider
              </label>
              <select
                id="vault-provider"
                className="h-10 w-full rounded-[11px] border border-ab-line bg-ab-bg px-3 text-sm text-ab-ink focus:border-ab-accent focus:outline-none"
                {...form.register("provider")}
              >
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              {form.formState.errors.provider && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.provider.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="vault-label" className="block text-xs font-medium text-ab-body">
                Label
              </label>
              <Input
                id="vault-label"
                placeholder="Production blueprint key"
                {...form.register("label")}
              />
              {form.formState.errors.label && (
                <p className="text-xs text-destructive">{form.formState.errors.label.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="vault-secret" className="block text-xs font-medium text-ab-body">
                Secret key
              </label>
              <Input
                id="vault-secret"
                type="password"
                autoComplete="off"
                placeholder="sk-..."
                className="font-mono text-xs"
                {...form.register("secret")}
              />
              {form.formState.errors.secret && (
                <p className="text-xs text-destructive">{form.formState.errors.secret.message}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" onClick={addKeyDialogClosed}>
                Cancel
              </Button>
              <Button type="submit" disabled={createCredential.isPending}>
                {createCredential.isPending && (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                <span>Save key</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
