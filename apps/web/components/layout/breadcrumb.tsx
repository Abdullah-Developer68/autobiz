// Breadcrumb: muted segments, slash separators, bold current page ("Crumb & Co. workspace / Home").
import Link from "next/link";
import { Fragment } from "react";
import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

export function Breadcrumb({
  items,
  className,
}: {
  items: ReadonlyArray<Crumb>;
  className?: string;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={cn("flex min-w-0 items-center gap-2 text-[14px]", className)}
    >
      {items.map((item, index) => {
        const last = index === items.length - 1;
        return (
          <Fragment key={`${item.label}-${index}`}>
            {index > 0 && (
              <span className="text-ab-gray" aria-hidden="true">
                /
              </span>
            )}
            {last ? (
              <span aria-current="page" className="truncate font-semibold text-ab-ink">
                {item.label}
              </span>
            ) : item.href ? (
              <Link
                href={item.href}
                className="truncate text-ab-muted transition-colors hover:text-ab-ink"
              >
                {item.label}
              </Link>
            ) : (
              <span className="truncate text-ab-muted">{item.label}</span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
