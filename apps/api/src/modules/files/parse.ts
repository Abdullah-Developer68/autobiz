// Upload classification and document text extraction (PDF via unpdf, DOCX via mammoth, text as UTF-8).
import type { ProjectFileKind } from "@autobiz/types";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

// Stored text is capped; prompts cut it again much shorter (see site/prompts.ts)
export const STORED_TEXT_MAX_CHARS = 50_000;

const EXTENSION_MIME: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  md: "text/markdown",
  csv: "text/csv",
  json: "application/json",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

const TEXT_MIMES = new Set(["text/plain", "text/markdown", "text/csv", "application/json"]);

export type UploadType = { mime: string; kind: ProjectFileKind };

// Browsers report odd mime types for .md/.csv, so the file extension decides
export function classifyUpload(fileName: string): UploadType | null {
  const ext = fileName.toLowerCase().split(".").pop() ?? "";
  const mime = EXTENSION_MIME[ext];
  if (!mime) return null;
  return { mime, kind: mime.startsWith("image/") ? "image" : "document" };
}

function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, STORED_TEXT_MAX_CHARS);
}

export async function extractDocumentText(data: Buffer, mime: string): Promise<string> {
  if (mime === "application/pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(data));
    const { text } = await extractText(pdf, { mergePages: true });
    return normalizeText(text);
  }
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const result = await mammoth.extractRawText({ buffer: data });
    return normalizeText(result.value);
  }
  if (TEXT_MIMES.has(mime)) {
    return normalizeText(data.toString("utf8"));
  }
  return "";
}
