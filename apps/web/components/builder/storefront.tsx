// Sample generated storefront shown in the desktop preview (ui_builder wide, ui_expanded narrow).
// Sizes follow the browser window through container queries.
import {
  AlarmClock,
  ArrowRight,
  ArrowUpRight,
  PackageOpen,
  ShoppingBag,
  Star,
} from "lucide-react";
import Image from "next/image";
import { STOREFRONT } from "@/lib/sample/builder";
import { cn } from "@/lib/utils";

export function Storefront() {
  const s = STOREFRONT;
  return (
    <div className="flex w-full flex-col bg-ab-stage">
      <div className="flex h-[34px] items-center justify-center gap-2.5 border-b border-ab-line bg-ab-bg px-4">
        <span className="flex h-[18px] items-center rounded-full border border-ab-border-strong px-[7px] text-[10px] font-medium text-ab-ink">
          New
        </span>
        <span className="truncate text-[12px] text-ab-muted">
          <span className="hidden @min-[900px]:inline">{s.announcement.long}</span>
          <span className="@min-[900px]:hidden">{s.announcement.short}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-[12px] font-medium text-ab-ink">
          {s.announcement.link}
          <ArrowRight className="size-3" aria-hidden="true" />
        </span>
      </div>

      <nav className="flex h-16 items-center gap-4 px-5 @min-[700px]:gap-7 @min-[700px]:px-8 @min-[900px]:px-12">
        <span className="shrink-0 text-[17px] font-bold tracking-[-0.4px] text-ab-ink">
          {s.name}
        </span>
        <span className="hidden items-center gap-5 @min-[540px]:flex @min-[760px]:gap-6">
          {s.nav.map((link) => (
            <span
              key={link.label}
              className={cn(
                "whitespace-nowrap text-[13px]",
                link.active ? "font-medium text-ab-ink" : "text-ab-muted",
                link.wideOnly && "hidden @min-[900px]:inline",
              )}
            >
              {link.label}
            </span>
          ))}
        </span>
        <span className="flex-1" />
        <span className="hidden whitespace-nowrap text-[13px] text-ab-muted @min-[420px]:inline">
          Sign in
        </span>
        <span className="flex h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ab-ring bg-ab-soft px-3.5 text-[13px] font-medium text-ab-ink">
          <ShoppingBag className="size-3.5" aria-hidden="true" />
          Order now
        </span>
      </nav>

      <section className="flex flex-col items-stretch gap-7 px-5 pb-8 pt-6 @min-[620px]:flex-row @min-[620px]:items-center @min-[700px]:gap-8 @min-[700px]:px-8 @min-[700px]:pb-9 @min-[700px]:pt-10 @min-[900px]:gap-10 @min-[900px]:px-12">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <span className="flex h-7 w-fit items-center gap-2 rounded-full border border-ab-line bg-ab-surface px-3">
            <span className="size-1.5 rounded-full bg-ab-accent" />
            <span className="text-[12px] font-medium text-ab-body">{s.eyebrow}</span>
          </span>
          <h1 className="text-[32px] font-bold leading-[36px] tracking-[-1.2px] text-ab-ink @min-[700px]:text-[38px] @min-[700px]:leading-[42px] @min-[900px]:text-[44px] @min-[900px]:leading-[48px] @min-[900px]:tracking-[-1.4px]">
            {s.headline}
          </h1>
          <p className="text-[14px] leading-[22px] text-ab-muted @min-[900px]:text-[15px] @min-[900px]:leading-[23px]">
            {s.subtext}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1.5">
            <span className="flex h-[42px] shrink-0 items-center gap-2 rounded-full bg-ab-accent px-[18px] text-[14px] font-semibold text-[#0F1A11]">
              {s.primaryCta}
              <ArrowRight className="size-[15px]" aria-hidden="true" />
            </span>
            <span className="flex h-[42px] shrink-0 items-center gap-2 rounded-full border border-ab-ring px-4 text-[14px] font-medium text-ab-ink">
              <PackageOpen className="size-[15px]" aria-hidden="true" />
              <span className="hidden @min-[900px]:inline">{s.secondaryCta.long}</span>
              <span className="@min-[900px]:hidden">{s.secondaryCta.short}</span>
            </span>
          </div>
          <div className="flex items-center gap-3 pt-2">
            <span className="flex items-center">
              {s.reviewAvatars.map((src, i) => (
                <Image
                  key={src}
                  src={src}
                  alt=""
                  width={26}
                  height={26}
                  className={cn(
                    "size-[26px] rounded-full object-cover outline-2 -outline-offset-1 outline-ab-stage",
                    i > 0 && "-ml-2",
                  )}
                />
              ))}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-0.5 text-ab-ink">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="size-3" aria-hidden="true" />
                ))}
              </span>
              <span className="text-[12px] text-ab-muted">{s.rating}</span>
            </span>
          </div>
        </div>

        <div className="relative h-[260px] w-full shrink-0 @min-[620px]:h-[calc(24.2cqw+155px)] @min-[620px]:w-[calc(46cqw-76px)] @min-[900px]:w-[calc(52.4cqw-109px)] @min-[620px]:max-w-[480px]">
          <Image
            src={s.heroImage}
            alt="Country sourdough loaf"
            fill
            sizes="420px"
            priority
            className="rounded-[20px] border border-ab-line object-cover"
          />
          <div className="absolute right-[18px] top-5 flex flex-col gap-0.5 rounded-[14px] border border-ab-line bg-[#1C1C1CEE] px-3.5 py-2.5 shadow-[0_10px_24px_#00000080]">
            <span className="text-[20px] font-bold tracking-[-0.4px] text-ab-ink">
              {s.price.value}
            </span>
            <span className="text-[11px] text-ab-muted">{s.price.sub}</span>
          </div>
          <div className="absolute bottom-4 left-4 flex items-center gap-2.5 rounded-[14px] border border-ab-line bg-[#1C1C1CEE] px-3.5 py-2.5 shadow-[0_10px_24px_#00000080] @min-[620px]:-left-7 @min-[620px]:bottom-[62px]">
            <span className="flex size-[30px] items-center justify-center rounded-full bg-ab-soft text-ab-ink">
              <AlarmClock className="size-[15px]" aria-hidden="true" />
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="whitespace-nowrap text-[13px] font-medium text-ab-ink">
                {s.pickup.title}
              </span>
              <span className="whitespace-nowrap text-[11px] text-ab-muted">{s.pickup.sub}</span>
            </span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 px-5 @min-[540px]:grid-cols-4 @min-[700px]:px-8 @min-[900px]:px-12">
        {s.stats.map((stat) => (
          <div
            key={stat.label}
            className="flex min-w-0 flex-col gap-1 rounded-[14px] border border-ab-line bg-ab-surface px-3.5 py-3 @min-[820px]:px-4 @min-[820px]:py-3.5"
          >
            <span className="text-[22px] font-bold tracking-[-0.5px] text-ab-ink">{stat.value}</span>
            <span className="truncate text-[11.5px] text-ab-muted @min-[820px]:text-[12px]">
              {stat.label}
            </span>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-4 px-5 pb-10 pt-9 @min-[700px]:px-8 @min-[700px]:pt-11 @min-[900px]:px-12">
        <div className="flex items-end">
          <div className="flex flex-1 flex-col gap-1.5">
            <span className="text-[11px] font-semibold tracking-[1.2px] text-ab-gray">
              {s.box.kicker}
            </span>
            <span className="text-[22px] font-bold tracking-[-0.6px] text-ab-ink @min-[700px]:text-[26px]">
              {s.box.title}
            </span>
          </div>
          <span className="flex shrink-0 items-center gap-1 pb-1 text-[13px] font-medium text-ab-muted">
            {s.box.link}
            <ArrowUpRight className="size-[13px]" aria-hidden="true" />
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 @min-[540px]:grid-cols-3">
          {s.box.cards.map((card) => (
            <div
              key={card.title}
              className="flex min-w-0 flex-col overflow-hidden rounded-[16px] border border-ab-line bg-ab-surface"
            >
              <div className="relative h-[150px] w-full">
                <Image src={card.image} alt="" fill sizes="320px" className="object-cover" />
              </div>
              <div className="flex flex-col gap-[3px] px-3.5 py-3">
                <span className="truncate text-[14px] font-medium text-ab-ink">{card.title}</span>
                <span className="truncate text-[12px] text-ab-muted">{card.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
