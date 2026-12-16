// Two-column sign-up screen matching ui_signup.png with mascots panel, strength meter, and consent.
"use client";

import {
  activateWorkspace,
  createWorkspace,
  getMe,
  queryKeys,
} from "@autobiz/api-client";
import { useWorkspaceSelectionActions } from "@autobiz/stores";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Input, InputWithIcon } from "@/components/ui/input";
import { signUp } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useToastActions } from "@/stores/toast";
import { OAuthButtons } from "./oauth-buttons";
import { SignUpMascotPanel } from "./sign-up-mascot-panel";

const SignUpFormSchema = z.object({
  name: z.string().trim().min(1, "Full name is required").max(120),
  workspaceName: z.string().trim().max(80).optional(),
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  termsAccepted: z.boolean().refine((val) => val === true, {
    message: "You must agree to the Terms of Service and Privacy Policy",
  }),
});

type SignUpFormValues = z.infer<typeof SignUpFormSchema>;

type StrengthDisplay = {
  score: number;
  label: string;
  barClass: string;
  labelClass: string;
};

function getPasswordStrength(password: string): StrengthDisplay {
  if (!password) {
    return {
      score: 0,
      label: "8+ chars",
      barClass: "bg-ab-line",
      labelClass: "text-ab-gray",
    };
  }
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return {
      score: 1,
      label: "Weak",
      barClass: "bg-ab-status-pink",
      labelClass: "text-ab-status-pink",
    };
  }
  if (score === 2) {
    return {
      score: 2,
      label: "Fair",
      barClass: "bg-ab-warning",
      labelClass: "text-ab-warning",
    };
  }
  if (score === 3) {
    return {
      score: 3,
      label: "Good",
      barClass: "bg-ab-accent",
      labelClass: "text-ab-accent",
    };
  }
  return {
    score: 4,
    label: "Strong",
    barClass: "bg-ab-accent",
    labelClass: "text-ab-accent",
  };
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
      workspaceName: "",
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

      // If the founder named their business/workspace, create and activate it right away.
      const customWorkspaceName = values.workspaceName?.trim();
      let targetSlug: string | null = null;

      if (customWorkspaceName) {
        try {
          const created = await createWorkspace({ name: customWorkspaceName });
          await activateWorkspace(created.workspace.id);
          workspaceSelected(created.workspace.id);
          targetSlug = created.workspace.slug;
          await queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
          await queryClient.invalidateQueries({ queryKey: queryKeys.workspace.all });
        } catch {
          // Fall back to the auto-provisioned personal workspace if creation fails.
        }
      }

      if (!targetSlug) {
        const me = await queryClient.fetchQuery({
          queryKey: queryKeys.auth.me(),
          queryFn: () => getMe(),
        });
        const targetWorkspace =
          me.workspaces.find((w) => w.id === me.activeWorkspaceId) ?? me.workspaces[0];

        if (targetWorkspace) {
          workspaceSelected(targetWorkspace.id);
          targetSlug = targetWorkspace.slug;
        }
      }

      toastPushed({ title: "Account created", variant: "success" });
      router.replace(targetSlug ? `/w/${targetSlug}` : "/");
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Could not create your account. Please try again.",
      );
    }
  });

  return (
    <div className="flex min-h-screen w-full bg-ab-bg">
      <div className="flex min-h-screen w-full shrink-0 flex-col justify-between bg-ab-bg px-6 py-[40px] sm:px-[84px] lg:w-[560px] xl:w-[640px]">
        <div className="h-px w-full shrink-0" aria-hidden="true" />

        <main className="flex w-full flex-col gap-[20px]">
          <div className="flex w-full flex-col gap-[8px]">
            <h1 className="text-[30px] font-semibold leading-normal tracking-[-0.6px] text-ab-ink">
              Create your account
            </h1>
            <p className="text-[14px] leading-[21px] text-ab-muted">
              Go from idea to live app, AI video ads, and omnichannel campaigns from one workspace.
            </p>
          </div>

          <OAuthButtons dividerLabel="or sign up with email" />

          {serverError && (
            <div
              role="alert"
              className="rounded-[12px] border border-ab-status-pink/40 bg-ab-status-pink/10 px-3.5 py-2.5 text-[13px] text-ab-status-pink"
            >
              {serverError}
            </div>
          )}

          <form
            id="sign-up-form"
            onSubmit={onSubmit}
            noValidate
            className="flex w-full flex-col gap-[20px]"
          >
            <div className="flex w-full flex-col gap-[14px]">
              <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2">
                <Field
                  label="Full name"
                  htmlFor="sign-up-name"
                  error={form.formState.errors.name?.message}
                >
                  <Input
                    id="sign-up-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Amina Khan"
                    aria-invalid={Boolean(form.formState.errors.name)}
                    {...form.register("name")}
                  />
                </Field>

                <Field
                  label="Business or workspace"
                  htmlFor="sign-up-workspace"
                  error={form.formState.errors.workspaceName?.message}
                >
                  <Input
                    id="sign-up-workspace"
                    type="text"
                    autoComplete="organization"
                    placeholder="Crumb & Co."
                    aria-invalid={Boolean(form.formState.errors.workspaceName)}
                    {...form.register("workspaceName")}
                  />
                </Field>
              </div>

              <Field
                label="Work email"
                htmlFor="sign-up-email"
                error={form.formState.errors.email?.message}
              >
                <InputWithIcon
                  id="sign-up-email"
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
                htmlFor="sign-up-password"
                error={form.formState.errors.password?.message}
              >
                <InputWithIcon
                  id="sign-up-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  icon={<Lock aria-hidden="true" />}
                  placeholder="Create a strong password"
                  aria-invalid={Boolean(form.formState.errors.password)}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="rounded-md p-0.5 text-ab-gray transition-colors hover:text-ab-ink"
                    >
                      {showPassword ? (
                        <Eye className="size-[15px]" aria-hidden="true" />
                      ) : (
                        <EyeOff className="size-[15px]" aria-hidden="true" />
                      )}
                    </button>
                  }
                  {...form.register("password")}
                />

                <div className="flex items-center gap-[10px] pt-[2px]">
                  <div className="grid flex-1 grid-cols-4 gap-[4px]" aria-hidden="true">
                    {[1, 2, 3, 4].map((segment) => (
                      <span
                        key={segment}
                        className={cn(
                          "h-[3px] rounded-[2px] transition-colors",
                          strength.score >= segment ? strength.barClass : "bg-ab-line",
                        )}
                      />
                    ))}
                  </div>
                  <span
                    className={cn(
                      "shrink-0 text-[11px] font-medium transition-colors",
                      strength.labelClass,
                    )}
                  >
                    {strength.label}
                  </span>
                </div>
              </Field>
            </div>

            <Button
              type="submit"
              size="lg"
              aria-label="Create account"
              disabled={form.formState.isSubmitting}
              className="h-[44px] w-full gap-[8px] text-[14px]"
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  <span>Creating account...</span>
                </>
              ) : (
                <>
                  <span>Create free account</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>

          <p className="flex w-full items-center justify-center gap-[6px] text-[13px] text-ab-gray">
            <span>Already have an account?</span>
            <Link href="/sign-in" className="font-semibold text-ab-ink hover:underline">
              Log in
            </Link>
          </p>
        </main>

        <footer className="flex w-full flex-col gap-1.5">
          <label className="flex cursor-pointer items-start gap-[10px] text-[12px] leading-[18px] text-ab-gray select-none">
            <Checkbox
              form="sign-up-form"
              checked={Boolean(termsAccepted)}
              onChange={(e) =>
                form.setValue("termsAccepted", e.target.checked, { shouldValidate: true })
              }
              aria-label="I agree to the Terms of Service and Privacy Policy"
              aria-invalid={Boolean(form.formState.errors.termsAccepted)}
              className="mt-0.5"
            />
            <span>
              By creating an account, you agree to AutoBiz&apos;s Terms of Service and Privacy
              Policy. Your apps and social accounts stay 100% yours.
            </span>
          </label>
          {form.formState.errors.termsAccepted && (
            <p className="text-[12px] text-ab-status-pink">
              {form.formState.errors.termsAccepted.message}
            </p>
          )}
        </footer>
      </div>

      <SignUpMascotPanel />
    </div>
  );
}
