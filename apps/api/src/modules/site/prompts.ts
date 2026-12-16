// Short prompts for website code (cost rule, SPEC 4): one file, small context, clear limits.
import type { Blueprint, PickedElement } from "@autobiz/types";

export const DOCS_MAX_CHARS = 4_000;
const CODE_RULES =
  'You write app/page.tsx of a Next.js site. Rules: one default-exported React component; Tailwind classes only; icons only from lucide-react; no other imports; <img> only with the listed image paths, otherwise no images (use colour and icons); in-page # links; real-sounding copy, no lorem ipsum; responsive; under 220 lines. Line 1: "// SUMMARY: <what you built or changed, in one short sentence>". Output only code.';

export type PromptFile = { name: string; kind: "document" | "image"; text: string | null };

export function siteSystemPrompt(): string {
  return CODE_RULES;
}

// Document text shared by all files, cut to DOCS_MAX_CHARS in total
export function formatDocuments(files: PromptFile[]): string {
  let budget = DOCS_MAX_CHARS;
  const parts: string[] = [];
  for (const file of files) {
    if (file.kind !== "document" || !file.text || budget <= 0) continue;
    const text = file.text.slice(0, budget);
    budget -= text.length;
    parts.push(`--- ${file.name} ---\n${text}`);
  }
  return parts.join("\n");
}

function formatImages(imagePaths: string[]): string {
  return imagePaths.length > 0 ? `Images you can use: ${imagePaths.slice(0, 12).join(", ")}` : "";
}

function cut(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function buildSitePrompt(input: {
  blueprint: Blueprint;
  request: string | null;
  files: PromptFile[];
  imagePaths: string[];
}): string {
  const { blueprint } = input;
  const sections = blueprint.pages
    .slice(0, 6)
    .map((page) => `- ${page.name}: ${cut(page.purpose, 90)}`)
    .join("\n");
  const features = blueprint.features
    .slice(0, 6)
    .map((feature) => feature.name)
    .join(", ");
  const docs = formatDocuments(input.files);
  return [
    `App: ${blueprint.appName} - ${cut(blueprint.summary, 240)}`,
    `For: ${blueprint.targetUsers.slice(0, 4).join(", ")}`,
    `Show these as sections:\n${sections}`,
    features ? `Key features: ${features}` : "",
    input.request ? `Founder notes: ${cut(input.request, 600)}` : "",
    docs ? `Use facts from these files:\n${docs}` : "",
    formatImages(input.imagePaths),
    "Build one landing page that presents this app.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function buildEditPrompt(input: {
  request: string;
  element: PickedElement | null;
  currentCode: string;
  files: PromptFile[];
  imagePaths: string[];
}): string {
  const docs = formatDocuments(input.files);
  const element = input.element
    ? `Change applies to this element (${input.element.tag}, text "${input.element.text}"):\n${input.element.html}`
    : "";
  return [
    `Change request: ${cut(input.request, 1_000)}`,
    element,
    docs ? `Files:\n${docs}` : "",
    formatImages(input.imagePaths),
    `Current app/page.tsx:\n${input.currentCode}`,
    "Return the full updated file. Keep everything else the same.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function buildRepairPrompt(code: string, error: string): string {
  return `This app/page.tsx fails:\n${cut(error, 1_500)}\n\nFix it and return the full file.\n\n${code}`;
}
