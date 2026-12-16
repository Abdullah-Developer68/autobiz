// 3-step password recovery flow matching ui_recovery.png (UI only until Resend arrives).
"use client";

import {
  AlarmClock,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, InputWithIcon } from "@/components/ui/input";
import { useModuleToast } from "@/lib/sample/modules";
import { cn } from "@/lib/utils";
import { AuthCenteredShell } from "./auth-centered-shell";

const STEPS = ["Email", "Verify code", "New password"] as const;
const INITIAL_TIMER_SECONDS = 9 * 60 + 42;

function parseStepParam(raw: string | null): 0 | 1 | 2 {
  if (raw === "2" || raw === "verify") return 1;
  if (raw === "3" || raw === "reset") return 2;
  return 0;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const moduleToast = useModuleToast();

  const [step, setStep] = useState<0 | 1 | 2>(() => parseStepParam(searchParams.get("step")));
  const [email, setEmail] = useState("amina@crumbco.com");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_TIMER_SECONDS);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const codeRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Countdown timer runs while viewing step 2 (Verify code).
  useEffect(() => {
    if (step !== 1 || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [step, secondsLeft]);

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      setDigits((prev) => prev.map((d, i) => (i === index ? "" : d)));
      return;
    }

    // Handle multi-digit paste or typing a single digit with auto-advance.
    const next = [...digits];
    let cursor = index;
    for (const ch of cleaned) {
      if (cursor >= 6) break;
      next[cursor] = ch;
      cursor += 1;
    }
    setDigits(next);

    const nextFocus = Math.min(cursor, 5);
    codeRefs.current[nextFocus]?.focus();
  };

  const handleDigitKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      setDigits((prev) => prev.map((d, i) => (i === index - 1 ? "" : d)));
      codeRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      codeRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      codeRefs.current[index + 1]?.focus();
    }
  };

  const handleDigitPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = Array.from({ length: 6 }, (_, i) => pasted[i] ?? "");
    setDigits(next);
    codeRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleResend = () => {
    setSecondsLeft(10 * 60);
    moduleToast("email", "Password recovery e-mail delivery arrives with Resend.");
  };

  const displayEmail = email.trim() || "amina@crumbco.com";

  return (
    <AuthCenteredShell>
      <div className="flex w-full flex-col gap-[8px]">
        <h1 className="text-[30px] font-semibold leading-normal tracking-[-0.6px] text-ab-ink">
          Reset your password
        </h1>
        <p className="text-[14px] leading-[21px] text-ab-muted">
          {step === 0 &&
            "Enter your work email and we'll send a 6-digit verification code to reset your password."}
          {step === 1 &&
            `We sent a 6-digit code to ${displayEmail}. Enter it below to verify it's you.`}
          {step === 2 &&
            `Create a new password for ${displayEmail}. Use at least 8 characters with a number and symbol.`}
        </p>
      </div>

      <ol aria-label="Recovery steps" className="flex w-full items-center gap-1.5 sm:gap-2">
        {STEPS.map((label, index) => {
          const stepIndex = index as 0 | 1 | 2;
          const done = index < step;
          const active = index === step;
          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className={cn("flex items-center gap-1.5 sm:gap-2", index > 0 && "flex-1")}
            >
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-px min-w-2 flex-1 transition-colors sm:min-w-6",
                    index <= step ? "bg-ab-accent" : "bg-ab-line",
                  )}
                />
              )}
              <button
                type="button"
                onClick={() => setStep(stepIndex)}
                className="flex shrink-0 items-center gap-2 rounded-full transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60"
              >
                <span
                  className={cn(
                    "inline-flex size-[22px] shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                    done && "bg-ab-accent text-[#111111]",
                    active && "bg-white text-[#111111]",
                    !done && !active && "border border-ab-ring bg-ab-surface text-ab-muted",
                  )}
                >
                  {done ? <Check className="size-3 stroke-[3]" aria-hidden="true" /> : index + 1}
                </span>
                <span
                  className={cn(
                    "whitespace-nowrap text-[12px] font-medium",
                    done || active ? "text-ab-ink" : "text-ab-gray",
                  )}
                >
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {step === 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            moduleToast("email", "Password recovery e-mail delivery arrives with Resend.");
            setSecondsLeft(INITIAL_TIMER_SECONDS);
            setStep(1);
          }}
          className="flex w-full flex-col gap-[20px]"
        >
          <Field label="Work email" htmlFor="recovery-email">
            <InputWithIcon
              id="recovery-email"
              type="email"
              autoComplete="email"
              icon={<Mail aria-hidden="true" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="amina@crumbco.com"
              required
            />
          </Field>

          <Button type="submit" size="lg" className="h-[44px] w-full gap-[8px] text-[14px]">
            <span>Send code</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </form>
      )}

      {step === 1 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            moduleToast("email", "Code verification arrives with Resend email delivery.");
            setStep(2);
          }}
          className="flex w-full flex-col gap-[20px]"
        >
          <div className="flex w-full flex-col gap-[8px]">
            <label htmlFor="otp-digit-0" className="text-[12px] font-medium text-ab-body">
              Verification code
            </label>

            <div className="grid grid-cols-6 gap-1.5 sm:gap-[8px]">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    codeRefs.current[index] = el;
                  }}
                  id={`otp-digit-${index}`}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  aria-label={`Verification code digit ${index + 1}`}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(index, e)}
                  onPaste={handleDigitPaste}
                  className="h-[48px] w-full rounded-[12px] border border-ab-ring bg-ab-surface text-center text-[18px] font-semibold text-ab-ink outline-none transition-colors focus:border-[1.5px] focus:border-ab-gray sm:h-[56px] sm:text-[22px]"
                />
              ))}
            </div>

            <div className="flex w-full items-center justify-between pt-[2px] text-[12px]">
              <span className="inline-flex items-center gap-[6px] text-ab-gray">
                <AlarmClock className="size-[14px] shrink-0" aria-hidden="true" />
                <span>Code expires in {formatCountdown(secondsLeft)}</span>
              </span>
              <button
                type="button"
                onClick={handleResend}
                className="font-semibold text-ab-ink transition-opacity hover:opacity-80"
              >
                Resend code
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" className="h-[44px] w-full gap-[8px] text-[14px]">
            <span>Verify code</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </form>
      )}

      {step === 2 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            moduleToast("email", "Password reset completion arrives with Resend email delivery.");
          }}
          className="flex w-full flex-col gap-[20px]"
        >
          <div className="flex w-full flex-col gap-[14px]">
            <Field label="New password" htmlFor="recovery-new-password">
              <InputWithIcon
                id="recovery-new-password"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                icon={<Lock aria-hidden="true" />}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create a strong password"
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                    className="rounded-md p-0.5 text-ab-gray transition-colors hover:text-ab-ink"
                  >
                    {showNewPassword ? (
                      <EyeOff className="size-[15px]" aria-hidden="true" />
                    ) : (
                      <Eye className="size-[15px]" aria-hidden="true" />
                    )}
                  </button>
                }
                required
              />
            </Field>

            <Field label="Confirm password" htmlFor="recovery-confirm-password">
              <InputWithIcon
                id="recovery-confirm-password"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                icon={<Lock aria-hidden="true" />}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                required
              />
            </Field>
          </div>

          <Button type="submit" size="lg" className="h-[44px] w-full gap-[8px] text-[14px]">
            <span>Update password</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </form>
      )}

      <div className="flex w-full items-center gap-[12px] rounded-[12px] border border-ab-line bg-ab-surface px-[16px] py-[14px]">
        <ShieldCheck className="size-[16px] shrink-0 text-ab-gray" aria-hidden="true" />
        <p className="text-[12px] leading-[18px] text-ab-muted">
          Codes work once and expire after 10 minutes. We never ask for your password by email.
        </p>
      </div>

      <Link
        href="/sign-in"
        className="flex items-center justify-center gap-[6px] text-[13px] text-ab-muted transition-colors hover:text-ab-ink"
      >
        <ArrowLeft className="size-[14px]" aria-hidden="true" />
        <span>Back to log in</span>
      </Link>
    </AuthCenteredShell>
  );
}
