// Small removable chips for files and the picked preview element (composer and sent messages).
import { FileText, ImageIcon, Loader2, SquareDashedMousePointer, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function AttachmentChip({
  name,
  kind,
  uploading,
  onRemove,
  className,
}: {
  name: string;
  kind: "document" | "image";
  uploading?: boolean;
  onRemove?: () => void;
  className?: string;
}) {
  const Icon = kind === "image" ? ImageIcon : FileText;
  return (
    <span
      className={cn(
        "inline-flex h-7 max-w-[220px] items-center gap-1.5 rounded-full border border-ab-line bg-ab-surface pl-2.5 text-[12px] text-ab-ink",
        onRemove ? "pr-1" : "pr-2.5",
        className,
      )}
    >
      {uploading ? (
        <Loader2 className="size-3.5 shrink-0 animate-spin text-ab-muted" aria-hidden="true" />
      ) : (
        <Icon
          className={cn("size-3.5 shrink-0", kind === "image" ? "text-ab-blue" : "text-ab-success")}
          aria-hidden="true"
        />
      )}
      <span className="truncate">{name}</span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}

export function ElementChip({
  tag,
  text,
  onRemove,
  className,
}: {
  tag: string;
  text: string;
  onRemove?: () => void;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-7 max-w-[260px] items-center gap-1.5 rounded-full border border-[#38573F] bg-[#1E2D22] pl-2.5 text-[12px] text-ab-ink",
        onRemove ? "pr-1" : "pr-2.5",
        className,
      )}
    >
      <SquareDashedMousePointer className="size-3.5 shrink-0 text-ab-accent" aria-hidden="true" />
      <span className="shrink-0 font-mono text-[11px] text-ab-accent">&lt;{tag}&gt;</span>
      {text && <span className="truncate text-ab-body">{text}</span>}
      {onRemove && (
        <button
          type="button"
          aria-label="Remove picked element"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
