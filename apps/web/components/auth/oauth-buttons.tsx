// Google and GitHub OAuth buttons plus divider row used on /sign-in and /sign-up.
"use client";

import { BrandIcon } from "@/components/ui/brand-icons";
import { useModuleToast } from "@/lib/sample/modules";

type OAuthButtonsProps = {
  dividerLabel: string;
};

export function OAuthButtons({ dividerLabel }: OAuthButtonsProps) {
  const moduleToast = useModuleToast();

  return (
    <>
      <div className="grid w-full grid-cols-1 gap-[10px] sm:grid-cols-2">
        <button
          type="button"
          onClick={() => moduleToast("email", "Google OAuth sign-in arrives in a later module.")}
          className="flex h-[42px] flex-1 items-center justify-center gap-[8px] rounded-[12px] border border-ab-ring bg-ab-surface text-[13px] font-medium text-ab-ink transition-colors hover:bg-ab-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60"
        >
          <BrandIcon brand="google" size={16} />
          <span>Continue with Google</span>
        </button>

        <button
          type="button"
          onClick={() => moduleToast("email", "GitHub OAuth sign-in arrives in a later module.")}
          className="flex h-[42px] flex-1 items-center justify-center gap-[8px] rounded-[12px] border border-ab-ring bg-ab-surface text-[13px] font-medium text-ab-ink transition-colors hover:bg-ab-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ab-blue/60"
        >
          <BrandIcon brand="github" size={16} />
          <span>Continue with GitHub</span>
        </button>
      </div>

      <div className="flex w-full items-center gap-[12px]" aria-hidden="true">
        <span className="h-px flex-1 bg-ab-line" />
        <span className="whitespace-nowrap text-[12px] text-ab-gray">{dividerLabel}</span>
        <span className="h-px flex-1 bg-ab-line" />
      </div>
    </>
  );
}
