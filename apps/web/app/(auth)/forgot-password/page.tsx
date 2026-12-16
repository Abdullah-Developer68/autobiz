// Password recovery route (ui_recovery): 3-step stepper with Suspense for step query param.
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/auth";

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
