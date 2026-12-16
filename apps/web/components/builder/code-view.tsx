// Builder Code tab (CON-4): the site's generated files, read-only. While a build or edit runs,
// app/page.tsx fills in live from the streamed `code` events.
"use client";

import { useSite } from "@autobiz/api-client";
import { Check, Copy, FileCode2, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useLiveCode } from "@/stores/builder";
import { useRunKind, useRunStatus } from "@/stores/chat";
import { useActiveProjectId } from "@/stores/project";
import { useToastActions } from "@/stores/toast";

export function CodeView() {
  const projectId = useActiveProjectId();
  const siteQuery = useSite(projectId, { wake: true });
  const liveCode = useLiveCode();
  const runStatus = useRunStatus();
  const runKind = useRunKind();
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const { toastPushed } = useToastActions();
  const scrollRef = useRef<HTMLDivElement>(null);

  const streaming = runStatus === "running" && runKind !== "blueprint" && Boolean(liveCode);

  // Saved files, with the streamed version of the file being written laid over them
  const files = [...(siteQuery.data?.site.files ?? [])];
  if (liveCode && (streaming || !files.some((f) => f.path === liveCode.path))) {
    const index = files.findIndex((f) => f.path === liveCode.path);
    const live = { path: liveCode.path, content: liveCode.content };
    if (index >= 0) files[index] = live;
    else files.unshift(live);
  }

  const activeFile =
    files.find((f) => f.path === (streaming ? liveCode?.path : selectedPath)) ?? files[0] ?? null;

  // Follow the newest lines while code streams in
  useEffect(() => {
    if (streaming && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [streaming, liveCode?.content]);

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toastPushed({ title: "Could not copy file", variant: "error" });
    }
  };

  if (!activeFile) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 bg-[#141414] p-8 text-center">
        <FileCode2 className="size-6 text-ab-gray" aria-hidden="true" />
        <p className="text-[14px] font-medium text-ab-ink">No code yet</p>
        <p className="max-w-[300px] text-[13px] text-ab-muted">
          Approve the blueprint and Byte writes the site. Its files show up here as they are written.
        </p>
      </div>
    );
  }

  const lines = activeFile.content.split("\n");

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden bg-[#141414]">
      <aside className="hidden w-[220px] shrink-0 flex-col border-r border-ab-line bg-ab-bg p-3 @min-[640px]:flex">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-ab-gray">
            Files
          </span>
          <span className="rounded-full border border-ab-line px-1.5 py-0.5 text-[10px] text-ab-muted">
            Read-only
          </span>
        </div>
        <ul className="flex flex-col gap-0.5 overflow-y-auto">
          {files.map((file) => {
            const active = file.path === activeFile.path;
            return (
              <li key={file.path}>
                <button
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left font-mono text-[12px] transition-colors",
                    active
                      ? "bg-ab-raised text-ab-ink"
                      : "text-ab-muted hover:bg-ab-soft hover:text-ab-ink",
                  )}
                >
                  <FileCode2
                    className={cn("size-3.5 shrink-0", active ? "text-ab-accent" : "text-ab-gray")}
                    aria-hidden="true"
                  />
                  <span className="truncate">{file.path}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex h-[42px] shrink-0 items-center justify-between gap-3 border-b border-ab-line bg-ab-bg/60 px-4">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate font-mono text-[12px] text-ab-body">{activeFile.path}</span>
            {streaming && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#38573F] bg-[#1E2D22] px-2 py-0.5 text-[11px] font-medium text-ab-accent">
                <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                Writing
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-[26px] shrink-0 items-center gap-1.5 rounded-full border border-ab-line px-2.5 text-[11px] font-medium text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
          >
            {copied ? (
              <>
                <Check className="size-3 text-ab-accent" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="size-3" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-auto p-4 font-mono text-[12.5px] leading-[21px]">
          <pre className="m-0">
            {lines.map((line, index) => (
              <div key={index} className="flex">
                <span className="w-8 shrink-0 select-none pr-4 text-right text-ab-gray/60">
                  {index + 1}
                </span>
                <code className="whitespace-pre text-ab-body">{line || " "}</code>
              </div>
            ))}
          </pre>
        </div>
      </div>
    </div>
  );
}
