// Right-hand mascots showcase panel on /sign-up (ui_signup.png) with comic speech bubble.
import Image from "next/image";

export function SignUpMascotPanel() {
  return (
    <aside
      aria-label="AutoBiz AI team"
      className="relative hidden min-h-screen flex-1 overflow-hidden bg-[#141615] lg:flex"
    >
      <Image
        src="/images/mascots/mascots-pyramid.webp"
        alt="Byte, Reel, and Bizzy AI mascots"
        fill
        priority
        sizes="(min-width: 1024px) 56vw, 0px"
        className="object-cover object-center"
      />

      <div className="pointer-events-none absolute inset-x-[40px] top-[44px] z-10">
        <div className="relative h-[112px] w-full">
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-[10px] translate-y-[10px] rounded-[24px] bg-ab-accent"
          />

          <div className="relative flex h-full w-full items-center justify-center rounded-[24px] border-[3px] border-[#111111] bg-white px-6">
            <p className="select-none text-center text-[48px] font-extrabold leading-none tracking-[-1.6px] text-[#111111] xl:text-[56px]">
              Build, Film, Sell!
            </p>
          </div>
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 46 34"
          className="relative z-10 mx-auto -mt-[4px] block h-[32px] w-[44px] overflow-visible"
        >
          <path d="M4 0 L22 30 L42 0 Z" fill="#FFFFFF" />
          <path
            d="M4 2 L22 30 L42 2"
            fill="none"
            stroke="#111111"
            strokeWidth="3"
            strokeLinejoin="miter"
            strokeLinecap="square"
          />
        </svg>
      </div>
    </aside>
  );
}
