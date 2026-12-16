// Read-only sample file tree and code viewer for the Builder's Code tab (CON-4).
"use client";

import { Check, Copy, FileCode2 } from "lucide-react";
import { useState } from "react";
import { CODE_FILES } from "@/lib/sample/builder";
import { cn } from "@/lib/utils";
import { useToastActions } from "@/stores/toast";

export function CodeView() {
  const [selectedPath, setSelectedPath] = useState(CODE_FILES[0]?.path ?? "");
  const [copied, setCopied] = useState(false);
  const { toastPushed } = useToastActions();

  const activeFile = CODE_FILES.find((f) => f.path === selectedPath) ?? CODE_FILES[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toastPushed({ title: "Could not copy file", variant: "error" });
    }
  };

  if (!activeFile) return null;

  const lines = activeFile.code.split("\n");

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden bg-[#141414]">
      <aside className="flex w-[220px] shrink-0 flex-col border-r border-ab-line bg-ab-bg p-3">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-ab-gray">
            Files
          </span>
          <span className="rounded-full border border-ab-line px-1.5 py-0.5 text-[10px] text-ab-muted">
            Read-only
          </span>
        </div>
        <ul className="flex flex-col gap-0.5 overflow-y-auto">
          {CODE_FILES.map((file) => {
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
        <div className="flex h-[42px] shrink-0 items-center justify-between border-b border-ab-line bg-ab-bg/60 px-4">
          <span className="truncate font-mono text-[12px] text-ab-body">{activeFile.path}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-[26px] items-center gap-1.5 rounded-full border border-ab-line px-2.5 text-[11px] font-medium text-ab-muted transition-colors hover:bg-ab-soft hover:text-ab-ink"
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

        <div className="flex-1 overflow-auto p-4 font-mono text-[12.5px] leading-[21px]">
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
