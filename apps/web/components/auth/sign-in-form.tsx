// Email + password sign-in screen matching ui_login.png with Better Auth and lockout handling.
"use client";

import { getMe, queryKeys } from "@autobiz/api-client";
import { SignInBodySchema, type SignInBody } from "@autobiz/schemas";
import { useWorkspaceSelectionActions } from "@autobiz/stores";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, InputWithIcon } from "@/components/ui/input";
import { signIn } from "@/lib/auth-client";
import { useToastActions } from "@/stores/toast";
import { AuthCenteredShell } from "./auth-centered-shell";
import { OAuthButtons } from "./oauth-buttons";

type ServerErrorState = {
  locked: boolean;
  message: string;
};

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { workspaceSelected } = useWorkspaceSelectionActions();
  const { toastPushed } = useToastActions();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [serverError, setServerError] = useState<ServerErrorState | null>(null);

  const form = useForm<SignInBody>({
    resolver: zodResolver(SignInBodySchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const result = await signIn.email({
        email: values.email,
        password: values.password,
        rememberMe,
      });

      if (result.error) {
        const isLocked =
          result.error.status === 429 ||
          result.error.code === "ACCOUNT_LOCKED" ||
          /locked|too many/i.test(result.error.message ?? "");

        setServerError({
          locked: isLocked,
          message: isLocked
            ? result.error.message ||
              "Too many failed sign-in attempts. Your account is locked for 15 minutes."
            : result.error.message || "Invalid email or password.",
        });
        return;
      }

      const me = await queryClient.fetchQuery({
        queryKey: queryKeys.auth.me(),
        queryFn: () => getMe(),
      });

      const targetWorkspace =
        me.workspaces.find((w) => w.id === me.activeWorkspaceId) ?? me.workspaces[0];

      if (targetWorkspace) {
        workspaceSelected(targetWorkspace.id);
      }

      toastPushed({ title: "Signed in", variant: "success" });

      const nextPath = searchParams.get("next");
      if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")) {
        router.replace(nextPath);
        return;
      }

      if (targetWorkspace) {
        router.replace(`/w/${targetWorkspace.slug}`);
      } else {
        router.replace("/");
      }
    } catch (err) {
      setServerError({
        locked: false,
        message: err instanceof Error ? err.message : "Could not sign in. Please try again.",
      });
    }
  });

  return (
    <AuthCenteredShell>
      <div className="flex w-full flex-col gap-[8px]">
        <h1 className="text-[30px] font-semibold leading-normal tracking-[-0.6px] text-ab-ink">
          Welcome back
        </h1>
        <p className="text-[14px] leading-[21px] text-ab-muted">
          Sign in to continue building apps, editing AI video ads, and publishing across your
          projects.
        </p>
      </div>

      <OAuthButtons dividerLabel="or sign in with email" />

      {serverError && (
        <div
          role="alert"
          className={
            serverError.locked
              ? "flex items-start gap-2.5 rounded-[12px] border border-ab-warning/40 bg-ab-warning-soft px-3.5 py-2.5 text-[13px] text-ab-warning"
              : "rounded-[12px] border border-ab-status-pink/40 bg-ab-status-pink/10 px-3.5 py-2.5 text-[13px] text-ab-status-pink"
          }
        >
          {serverError.locked && (
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <div className="space-y-0.5">
            {serverError.locked && (
              <p className="font-semibold text-ab-ink">Account temporarily locked</p>
            )}
            <p>{serverError.message}</p>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-[20px]">
        <div className="flex w-full flex-col gap-[14px]">
          <Field
            label="Work email"
            htmlFor="sign-in-email"
            error={form.formState.errors.email?.message}
          >
            <InputWithIcon
              id="sign-in-email"
              type="email"
              autoComplete="email"
              icon={<Mail aria-hidden="true" />}
              placeholder="amina@crumbco.com"
              aria-invalid={Boolean(form.formState.errors.email)}
              {...form.register("email")}
            />
          </Field>

          <Field
            label="Password"
            htmlFor="sign-in-password"
            right={
              <Link
                href="/forgot-password"
                className="text-[12px] font-medium text-ab-accent transition-opacity hover:opacity-80"
              >
                Forgot password?
              </Link>
            }
            error={form.formState.errors.password?.message}
          >
            <InputWithIcon
              id="sign-in-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              icon={<Lock aria-hidden="true" />}
              placeholder="Enter your password"
              aria-invalid={Boolean(form.formState.errors.password)}
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="rounded-md p-0.5 text-ab-gray transition-colors hover:text-ab-ink"
                >
                  {showPassword ? (
                    <EyeOff className="size-[15px]" aria-hidden="true" />
                  ) : (
                    <Eye className="size-[15px]" aria-hidden="true" />
                  )}
                </button>
              }
              {...form.register("password")}
            />
          </Field>

          <label className="flex cursor-pointer items-center gap-[10px] py-[2px] text-[13px] text-ab-body select-none">
            <Checkbox checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
            <span>Keep me signed in for 30 days</span>
          </label>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={form.formState.isSubmitting}
          className="h-[44px] w-full gap-[8px] text-[14px]"
        >
          {form.formState.isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Log in to workspace</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="flex w-full items-center justify-center gap-[6px] text-[13px] text-ab-gray">
        <span>New to AutoBiz?</span>
        <Link href="/sign-up" className="font-semibold text-ab-ink hover:underline">
          Create an account
        </Link>
      </p>
    </AuthCenteredShell>
  );
}
