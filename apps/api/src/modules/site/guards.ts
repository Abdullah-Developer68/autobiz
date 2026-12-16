// Deterministic clean-up of model-written pages (no extra LLM calls, SPEC 13 "Guards").
import { AppError } from "../../middleware/errors";

const ALLOWED_IMPORTS = new Set(["react", "lucide-react", "next/link"]);
// Used in place of icon names lucide-react does not export
const FALLBACK_ICON = "Sparkles";
// Neutral block shown instead of image files the site does not have
const IMAGE_PLACEHOLDER =
  "data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%224%22%20height=%223%22%3E%3Crect%20width=%224%22%20height=%223%22%20fill=%22%23e5e7eb%22/%3E%3C/svg%3E";
// Quoted image paths or URLs, wherever they appear in the code
const IMAGE_LITERAL = /(["'`])((?:https?:\/\/|\/)[^"'`\s]*\.(?:png|jpe?g|webp|gif|svg|avif))\1/gi;

export type CleanPage = { code: string; summary: string | null };

// Pulls the code out of ``` fences when the model wrapped it
export function stripFences(raw: string): string {
  const text = raw.trim();
  const fenced = text.match(/```[a-zA-Z]*\n([\s\S]*?)(?:\n```|$)/);
  return (fenced ? fenced[1]! : text).trim();
}

// Splits "import { A, B as C } from 'lucide-react'" specifiers into [imported, local] pairs
function parseSpecifiers(list: string): Array<[string, string]> {
  return list
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [imported, local] = part.split(/\s+as\s+/).map((s) => s.trim());
      return [imported!, local ?? imported!];
    });
}

// Swaps invented image paths for a placeholder; only uploaded images are kept
export function replaceUnknownImages(code: string, allowedImages: string[]): string {
  const allowed = new Set(allowedImages);
  return code.replace(IMAGE_LITERAL, (literal: string, quote: string, path: string) =>
    allowed.has(path) ? literal : `${quote}${IMAGE_PLACEHOLDER}${quote}`,
  );
}

export function cleanPage(
  raw: string,
  iconNames: Set<string> | null,
  allowedImages: string[] = [],
): CleanPage {
  let code = stripFences(raw);

  // First-line summary comment requested by the prompt
  let summary: string | null = null;
  code = code.replace(/^\s*\/\/\s*SUMMARY:\s*(.+)\n?/m, (_m, text: string) => {
    summary = text.trim().slice(0, 240);
    return "";
  });

  // Drop directives; "use client" is added back once at the top
  code = code.replace(/^\s*["']use (client|server)["'];?\s*$/gm, "");

  // Keep only allowed imports and fix unknown lucide icons
  code = code.replace(
    /^\s*import\s+([\s\S]*?)\s+from\s+["']([^"']+)["'];?\s*$/gm,
    (statement: string, clause: string, source: string) => {
      if (!ALLOWED_IMPORTS.has(source)) return "";
      if (source !== "lucide-react" || !iconNames) return statement.trim();
      const named = clause.match(/\{([\s\S]*)\}/);
      if (!named) return "";
      const specifiers = parseSpecifiers(named[1]!).map(([imported, local]) => {
        const known = iconNames.has(imported) || iconNames.has(`${imported}Icon`);
        if (known) return imported === local ? imported : `${imported} as ${local}`;
        return `${FALLBACK_ICON} as ${local}`;
      });
      return `import { ${specifiers.join(", ")} } from "lucide-react";`;
    },
  );

  // Metadata cannot be exported from a client page
  code = code.replace(/^export\s+const\s+metadata[\s\S]*?^};?\s*$/m, "");

  code = replaceUnknownImages(code, allowedImages).trim();
  if (!/export\s+default\s+/.test(code)) {
    throw new AppError(502, "SITE_CODE_INVALID", "The AI did not return a page component");
  }
  return { code: `"use client";\n\n${code}\n`, summary };
}
