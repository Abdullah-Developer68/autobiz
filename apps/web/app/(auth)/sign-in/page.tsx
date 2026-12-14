import { Suspense } from "react";
import { SignInForm } from "@/components/auth";

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInForm />
    </Suspense>
  );
}
