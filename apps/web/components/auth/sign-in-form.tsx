// Email + password sign-in form wired to Better Auth and workspace redirect.
"use client";

import { getMe, queryKeys } from "@autobiz/api-client";
import { SignInBodySchema, type SignInBody } from "@autobiz/schemas";
import { useWorkspaceSelectionActions } from "@autobiz/stores";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { signIn } from "@/lib/auth-client";
import { useToastActions } from "@/stores/toast";

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { workspaceSelected } = useWorkspaceSelectionActions();
  const { toastPushed } = useToastActions();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);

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
        setServerError(result.error.message || "Invalid email or password.");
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
      setServerError(err instanceof Error ? err.message : "Could not sign in. Please try again.");
    }
  });

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="space-y-2">
        <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ab-ink">
          Welcome back
        </h1>
        <p className="text-sm leading-relaxed text-ab-muted">
          Sign in to continue designing application blueprints and managing your AutoBiz projects.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-[12px] border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <div className="space-y-1.5">
          <label htmlFor="sign-in-email" className="block text-xs font-medium text-ab-body">
            Email
          </label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ab-gray"
            />
            <Input
              id="sign-in-email"
              type="email"
              autoComplete="email"
              placeholder="amina@crumbco.com"
              className="h-11 pl-10"
              aria-invalid={Boolean(form.formState.errors.email)}
              {...form.register("email")}
            />
          </div>
          {form.formState.errors.email && (
            <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="sign-in-password" className="block text-xs font-medium text-ab-body">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-ab-accent transition-opacity hover:opacity-80"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ab-gray"
            />
            <Input
              id="sign-in-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="h-11 pl-10 pr-10"
              aria-invalid={Boolean(form.formState.errors.password)}
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide secret" : "Reveal secret"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ab-gray transition-colors hover:text-ab-ink"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {form.formState.errors.password && (
            <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
          )}
        </div>

        <label className="mt-1 flex cursor-pointer items-center gap-2.5 text-sm text-ab-body select-none">
          <Checkbox checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
          <span>Keep me signed in for 30 days</span>
        </label>

        <Button
          type="submit"
          size="lg"
          disabled={form.formState.isSubmitting}
          className="mt-2 h-12 w-full rounded-full text-[15px] font-medium"
        >
          {form.formState.isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign in</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-ab-muted">
        New to AutoBiz?{" "}
        <Link href="/sign-up" className="font-medium text-ab-ink hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
