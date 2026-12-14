// Email + password sign-up form with mandatory terms consent and password strength meter.
"use client";

import { getMe, queryKeys } from "@autobiz/api-client";
import { useWorkspaceSelectionActions } from "@autobiz/stores";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useToastActions } from "@/stores/toast";

const SignUpFormSchema = z.object({
  name: z.string().trim().min(1, "Full name is required").max(120),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  termsAccepted: z.boolean().refine((val) => val === true, {
    message: "You must agree to the Terms of Service and Privacy Policy",
  }),
});

type SignUpFormValues = z.infer<typeof SignUpFormSchema>;

function getPasswordStrength(password: string): { score: number; label: string } {
  if (!password) return { score: 0, label: "At least 8 characters with a number and a symbol" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak · add uppercase letters, numbers, and a symbol" };
  if (score === 2) return { score: 2, label: "Fair · add a number and a symbol" };
  if (score === 3) return { score: 3, label: "Good · strong enough for production workspaces" };
  return { score: 4, label: "Strong · at least 8 characters with a number and a symbol" };
}

export function SignUpForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { workspaceSelected } = useWorkspaceSelectionActions();
  const { toastPushed } = useToastActions();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(SignUpFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      termsAccepted: false,
    },
  });

  const passwordValue = useWatch({ control: form.control, name: "password" }) ?? "";
  const termsAccepted = useWatch({ control: form.control, name: "termsAccepted" }) ?? false;
  const strength = getPasswordStrength(passwordValue);

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try {
      const payload = {
        name: values.name,
        email: values.email,
        password: values.password,
        termsAccepted: true as const,
      };

      const result = await signUp.email(payload as Parameters<typeof signUp.email>[0]);

      if (result.error) {
        setServerError(result.error.message || "Could not create your account.");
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

      toastPushed({ title: "Account created", variant: "success" });

      if (targetWorkspace) {
        router.replace(`/w/${targetWorkspace.slug}`);
      } else {
        router.replace("/");
      }
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Could not create your account. Please try again.",
      );
    }
  });

  return (
    <div className="flex w-full flex-col gap-6">
      <div className="space-y-2">
        <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ab-ink">
          Create your account
        </h1>
        <p className="text-sm leading-relaxed text-ab-muted">
          Start free with structured app blueprints, Byte AI orchestration, and team workspaces. No
          credit card required.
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
          <label htmlFor="sign-up-name" className="block text-xs font-medium text-ab-body">
            Full name
          </label>
          <div className="relative">
            <UserIcon
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ab-gray"
            />
            <Input
              id="sign-up-name"
              type="text"
              autoComplete="name"
              placeholder="Amina Yusuf"
              className="h-11 pl-10"
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
          </div>
          {form.formState.errors.name && (
            <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="sign-up-email" className="block text-xs font-medium text-ab-body">
            Email
          </label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ab-gray"
            />
            <Input
              id="sign-up-email"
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
          <label htmlFor="sign-up-password" className="block text-xs font-medium text-ab-body">
            Password
          </label>
          <div className="relative">
            <Lock
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ab-gray"
            />
            <Input
              id="sign-up-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a strong password"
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
          {/* 4-segment password strength indicator */}
          <div className="grid grid-cols-4 gap-1.5 pt-1" aria-hidden="true">
            {[1, 2, 3, 4].map((segment) => (
              <span
                key={segment}
                className={cn(
                  "h-1 rounded-full transition-colors",
                  strength.score >= segment ? "bg-ab-accent" : "bg-ab-line",
                )}
              />
            ))}
          </div>
          <p className="text-xs text-ab-gray">{strength.label}</p>
          {form.formState.errors.password && (
            <p className="text-xs text-destructive">{form.formState.errors.password.message}</p>
          )}
        </div>

        <div className="space-y-1.5 pt-1">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ab-body select-none">
            <Checkbox
              checked={Boolean(termsAccepted)}
              onChange={(e) =>
                form.setValue("termsAccepted", e.target.checked, { shouldValidate: true })
              }
              aria-invalid={Boolean(form.formState.errors.termsAccepted)}
            />
            <span>I agree to the Terms of Service and Privacy Policy</span>
          </label>
          {form.formState.errors.termsAccepted && (
            <p className="text-xs text-destructive">
              {form.formState.errors.termsAccepted.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={form.formState.isSubmitting}
          className="mt-2 h-12 w-full rounded-full text-[15px] font-medium"
        >
          {form.formState.isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <span>Create account</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="text-center text-sm text-ab-muted">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-ab-ink hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
