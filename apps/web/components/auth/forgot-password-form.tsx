// Password recovery placeholder: step 1 of ui_recovery. E-mail delivery arrives with Module 5 (Resend).
"use client";

import { ArrowLeft, ArrowRight, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, InputWithIcon } from "@/components/ui/input";
import { Stepper } from "@/components/ui/stepper";
import { useModuleToast } from "@/lib/sample/modules";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const moduleToast = useModuleToast();

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 className="text-[30px] font-semibold tracking-[-0.6px] text-ab-ink">
          Reset your password
        </h1>
        <p className="text-[14px] leading-[21px] text-ab-muted">
          Enter your work e-mail and we will send you a 6-digit code.
        </p>
      </div>
      <Stepper steps={["Email", "Verify code", "New password"]} current={0} />
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          moduleToast("email");
        }}
      >
        <Field label="Work email" htmlFor="recovery-email">
          <InputWithIcon
            id="recovery-email"
            type="email"
            icon={<Mail aria-hidden="true" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            required
          />
        </Field>
        <Button type="submit" size="lg" className="w-full">
          Send code <ArrowRight aria-hidden="true" />
        </Button>
      </form>
      <Link
        href="/sign-in"
        className="flex items-center justify-center gap-1.5 text-[13px] text-ab-muted transition-colors hover:text-ab-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" /> Back to log in
      </Link>
    </div>
  );
}
