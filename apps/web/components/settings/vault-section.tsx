// Owner-only encrypted API key vault section matching ui_settings.png (real list, add, rotate, revoke).
"use client";

import { useCreateCredential, useCredentials, useDeleteCredential } from "@autobiz/api-client";
import { CreateCredentialBodySchema, type CreateCredentialBody } from "@autobiz/schemas";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Loader2, Plus, ShieldAlert } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelativeTime } from "@/lib/format";
import { useActiveWorkspace } from "@/lib/use-active-workspace";
import {
  useAddKeyDialogOpen,
  useRotateKeyTarget,
  useSettingsActions,
} from "@/stores/settings";
import { useToastActions } from "@/stores/toast";

const PROVIDERS = ["OpenRouter", "Vercel", "Clerk", "Convex", "Telegram", "Stripe", "Custom"] as const;

function formatMaskedKey(provider: string, last4: string): string {
  const lower = provider.toLowerCase();
  if (lower.includes("openrouter")) return `sk-or-v1-••••••••••${last4}`;
  if (lower.includes("vercel")) return `vc_••••••••••${last4}`;
  if (lower.includes("telegram")) return `tg_••••••••••${last4}`;
  if (lower.includes("clerk")) return `ck_••••••••••${last4}`;
  if (lower.includes("stripe")) return `sk_live_••••••${last4}`;
  return `sk_••••••••••${last4}`;
}

export function VaultSection() {
  const { workspace, isOwner } = useActiveWorkspace();
  const dialogOpen = useAddKeyDialogOpen();
  const rotateTarget = useRotateKeyTarget();
  const { addKeyDialogOpened, rotateKeyDialogOpened, addKeyDialogClosed } = useSettingsActions();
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

  // Pre-fill provider and label when rotating an existing key.
  useEffect(() => {
    if (!dialogOpen) return;
    if (rotateTarget) {
      form.reset({
        provider: rotateTarget.provider,
        label: rotateTarget.label,
        secret: "",
      });
    } else {
      form.reset({
        provider: "OpenRouter",
        label: "",
        secret: "",
      });
    }
  }, [dialogOpen, rotateTarget, form]);

  if (!isOwner) {
    return (
      <div className="rounded-[14px] border border-ab-line bg-ab-surface p-[14px]">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ab-warning" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-[14px] font-semibold text-ab-ink">API key vault</h2>
            <p className="text-[12px] text-ab-muted">
              Only workspace owners can view or manage encrypted API credentials.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const credentials = credentialsQuery.data?.credentials ?? [];

  const handleSaveKey = form.handleSubmit(async (values) => {
    try {
      await createCredential.mutateAsync({
        provider: values.provider.trim(),
        label: values.label.trim(),
        secret: values.secret.trim(),
      });

      if (rotateTarget) {
        try {
          await deleteCredential.mutateAsync(rotateTarget.credentialId);
        } catch {
          // New key is already saved; keep going if old key removal fails.
        }
        toastPushed({ title: `Rotated ${values.provider} key`, variant: "success" });
      } else {
        toastPushed({ title: `Saved ${values.provider} key`, variant: "success" });
      }

      form.reset({ provider: "OpenRouter", label: "", secret: "" });
      addKeyDialogClosed();
    } catch (err) {
      toastPushed({
        title: rotateTarget ? "Could not rotate key" : "Could not save credential",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  });

  const handleRevoke = async (credentialId: string, provider: string) => {
    try {
      await deleteCredential.mutateAsync(credentialId);
      toastPushed({ title: `Revoked ${provider} key`, variant: "success" });
    } catch (err) {
      toastPushed({
        title: "Could not revoke key",
        description: err instanceof Error ? err.message : undefined,
        variant: "error",
      });
    }
  };

  return (
    <div className="flex w-full flex-col rounded-[14px] border border-ab-line bg-ab-surface px-[14px] py-[12px]">
      <div className="flex w-full items-center justify-between gap-[10px] pb-[8px]">
        <h2 className="text-[14px] font-semibold text-ab-ink">API key vault</h2>

        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={addKeyDialogOpened}
          className="h-[28px] gap-[6px] px-[12px] text-[12px]"
        >
          <Plus className="size-[14px]" aria-hidden="true" />
          <span>Add key</span>
        </Button>
      </div>

      {credentialsQuery.isLoading ? (
        <div className="space-y-2 border-t border-ab-line pt-2.5">
          <Skeleton className="h-9 rounded-[10px]" />
          <Skeleton className="h-9 rounded-[10px]" />
        </div>
      ) : credentials.length === 0 ? (
        <div className="flex flex-col items-center gap-2 border-t border-ab-line py-7 text-center">
          <KeyRound className="size-4 text-ab-gray" aria-hidden="true" />
          <p className="text-[12px] text-ab-muted">No API keys stored in this workspace yet.</p>
        </div>
      ) : (
        <div className="flex w-full flex-col">
          {credentials.map((cred) => (
            <div
              key={cred.id}
              className="flex w-full flex-wrap items-center gap-[10px] border-t border-ab-line py-[9px]"
            >
              <span className="w-[140px] shrink-0 truncate text-[12px] font-medium text-ab-ink">
                {cred.provider}
              </span>

              <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ab-muted">
                {formatMaskedKey(cred.provider, cred.last4)}
              </span>

              <span className="w-[100px] shrink-0 whitespace-nowrap text-[11px] text-ab-gray">
                Added {formatRelativeTime(cred.createdAt)}
              </span>

              <div className="flex shrink-0 items-center gap-[10px]">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={createCredential.isPending || deleteCredential.isPending}
                  onClick={() =>
                    rotateKeyDialogOpened({
                      credentialId: cred.id,
                      provider: cred.provider,
                      label: cred.label,
                    })
                  }
                  className="h-[26px] px-[12px] text-[11px]"
                >
                  Rotate
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={deleteCredential.isPending}
                  onClick={() => void handleRevoke(cred.id, cred.provider)}
                  className="h-[26px] px-[12px] text-[11px] hover:border-ab-status-pink/50 hover:text-ab-status-pink"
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
            <DialogTitle>
              {rotateTarget ? `Rotate ${rotateTarget.provider} key` : "Add API credential"}
            </DialogTitle>
            <DialogDescription>
              Encrypted with AES-256-GCM before storage. Only the last 4 characters are ever shown.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveKey} className="mt-5 space-y-4">
            <Field
              label="Provider"
              htmlFor="vault-provider"
              error={form.formState.errors.provider?.message}
            >
              <select
                id="vault-provider"
                disabled={Boolean(rotateTarget)}
                className="h-[42px] w-full rounded-[11px] border border-ab-input-line bg-ab-surface px-3.5 text-[14px] text-ab-ink outline-none focus:border-ab-chip-selected disabled:opacity-60"
                {...form.register("provider")}
              >
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Label"
              htmlFor="vault-label"
              error={form.formState.errors.label?.message}
            >
              <Input
                id="vault-label"
                placeholder="Primary blueprint model key"
                {...form.register("label")}
              />
            </Field>

            <Field
              label={rotateTarget ? "New secret key" : "Secret key"}
              htmlFor="vault-secret"
              error={form.formState.errors.secret?.message}
            >
              <Input
                id="vault-secret"
                type="password"
                autoComplete="off"
                placeholder="sk-..."
                className="font-mono text-[13px]"
                {...form.register("secret")}
              />
            </Field>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="outline" onClick={addKeyDialogClosed}>
                Cancel
              </Button>
              <Button type="submit" disabled={createCredential.isPending}>
                {createCredential.isPending && (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                <span>{rotateTarget ? "Rotate key" : "Save key"}</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
