// Progress card (ui_chatonly "Building your app 3 / 5", ui_builder "First, a little about what you want"):
// title row with count, green bar, then rows with a dashed circle and done / current / queued states.
import { Check, Hammer, Loader2, MessageCircle, Pencil, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProgressCardKind, ProgressRow } from "@/types/chat";

type ProgressCardProps = {
  kind: ProgressCardKind;
  title: string;
  rows: ReadonlyArray<ProgressRow>;
  // Label of the current row ("Building", "Working"); questions use "Your turn"
  currentLabel?: string;
  className?: string;
};

export function ProgressCard({
  kind,
  title,
  rows,
  currentLabel = "Building",
  className,
}: ProgressCardProps) {
  const done = rows.filter((r) => r.state === "done").length;
  const active = rows.some((r) => r.state === "current" || r.state === "retrying");
  const count = Math.min(rows.length, done + (active ? 1 : 0));
  const TitleIcon = kind === "questions" ? MessageCircle : Hammer;

  return (
    <div
      aria-label={title}
      className={cn(
        "w-full overflow-hidden rounded-[18px] border border-ab-line bg-ab-surface",
        className,
      )}
    >
      <div className="flex flex-col gap-2.5 border-b border-ab-line px-3.5 py-3">
        <div className="flex items-center gap-2">
          <TitleIcon className="size-3.5 shrink-0 text-ab-ink" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ab-ink">
            {title}
          </span>
          <span className="shrink-0 text-[12px] font-semibold text-ab-muted">
            {count} / {rows.length}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={rows.length}
          aria-valuenow={done}
          className="relative h-1.5 w-full overflow-hidden rounded-[3px] bg-ab-accent-soft"
        >
          <div
            className="absolute inset-y-0 left-0 rounded-[3px] bg-ab-accent transition-[width] duration-300"
            style={{ width: `${(done / Math.max(1, rows.length)) * 100}%` }}
          />
        </div>
      </div>

      <ul className="flex flex-col p-1.5">
        {rows.map((row) => {
          const isCurrent = row.state === "current" || row.state === "retrying";
          const isQueued = row.state === "queued";
          // Build cards show done rows in white; the questions card greys out answered ones
          const dim = isQueued || (kind === "questions" && row.state === "done");
          return (
            <li
              key={row.id}
              className={cn(
                "flex items-center gap-2.5 rounded-[10px] px-2 py-[7px]",
                isCurrent && (kind === "questions" ? "bg-ab-soft" : "bg-ab-accent-soft"),
                row.state === "retrying" && "bg-ab-warning-soft",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-3.5 shrink-0 rounded-full border-[1.5px] border-dashed",
                  dim
                    ? "border-[#C3C9D3]"
                    : isCurrent && kind === "build"
                      ? "border-ab-accent"
                      : "border-white",
                )}
              />
              <span
                className={cn(
                  "min-w-0 flex-1 text-[13px] leading-4",
                  dim ? "text-ab-gray" : "text-ab-ink",
                  isCurrent && (kind === "questions" ? "font-semibold" : "font-medium"),
                )}
              >
                {row.label}
              </span>
              {row.state === "done" && (
                <span className="flex shrink-0 items-center gap-1 text-[12px] text-ab-gray">
                  <Check className="size-3 text-ab-accent" aria-hidden="true" />
                  {row.meta}
                </span>
              )}
              {row.state === "current" &&
                (kind === "questions" ? (
                  <span className="flex shrink-0 items-center gap-[5px] text-[12px] font-medium text-ab-ink">
                    <Pencil className="size-3" aria-hidden="true" />
                    Your turn
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center gap-[5px] text-[12px] text-ab-accent">
                    <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                    {currentLabel}
                  </span>
                ))}
              {row.state === "retrying" && (
                <span className="flex shrink-0 items-center gap-[5px] text-[12px] text-ab-warning">
                  <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
                  Repairing
                </span>
              )}
              {isQueued && <span className="shrink-0 text-[11px] text-ab-gray">Queued</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
