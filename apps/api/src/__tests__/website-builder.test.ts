// Website builder unit tests (SPEC 10): upload parsing, page guards, prompt limits, run-kind choice.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Repositories are mocked so chooseRunKind needs no database
const findByProject = vi.fn();
vi.mock("../modules/site/repository", () => ({ siteRepository: { findByProject } }));

const { classifyUpload, extractDocumentText } = await import("../modules/files/parse");
const { cleanPage } = await import("../modules/site/guards");
const {
  DOCS_MAX_CHARS,
  buildEditPrompt,
  buildSitePrompt,
  formatDocuments,
  siteSystemPrompt,
} = await import("../modules/site/prompts");
const { chooseRunKind } = await import("../modules/agent/service");

const fixture = (name: string) => readFileSync(join(import.meta.dirname, "fixtures", name));

describe("upload parsing (FR3.7)", () => {
  it("classifies by extension and rejects other types", () => {
    expect(classifyUpload("Menu.PDF")).toEqual({ mime: "application/pdf", kind: "document" });
    expect(classifyUpload("notes.md")?.kind).toBe("document");
    expect(classifyUpload("logo.svg")).toEqual({ mime: "image/svg+xml", kind: "image" });
    expect(classifyUpload("run.exe")).toBeNull();
  });

  it("extracts text from PDF, DOCX and plain text", async () => {
    const pdf = await extractDocumentText(fixture("sample.pdf"), "application/pdf");
    expect(pdf).toContain("Bloom menu roses");
    const docx = await extractDocumentText(
      fixture("sample.docx"),
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    expect(docx).toContain("Opening hours 9 to 6");
    const csv = await extractDocumentText(Buffer.from("item,price\nrose,300"), "text/csv");
    expect(csv).toContain("rose,300");
  });
});

describe("page guards", () => {
  const icons = new Set(["Phone", "PhoneIcon", "Flower"]);

  it("strips fences, reads the summary, keeps allowed imports and adds use client", () => {
    const raw = [
      "```tsx",
      "// SUMMARY: Built a florist home page",
      '"use client";',
      'import { Phone, Rocketship as Ship } from "lucide-react";',
      'import axios from "axios";',
      'import Link from "next/link";',
      "export const metadata = {",
      '  title: "x",',
      "};",
      "export default function Page() { return <Phone />; }",
      "```",
    ].join("\n");
    const { code, summary } = cleanPage(raw, icons);
    expect(summary).toBe("Built a florist home page");
    expect(code.startsWith('"use client";')).toBe(true);
    expect(code.match(/use client/g)).toHaveLength(1);
    expect(code).toContain('import { Phone, Sparkles as Ship } from "lucide-react";');
    expect(code).toContain('import Link from "next/link";');
    expect(code).not.toContain("axios");
    expect(code).not.toContain("metadata");
  });

  it("swaps invented image paths but keeps uploaded ones", () => {
    const uploaded = "/preview/p1/uploads/logo.png";
    const raw = `const a = "/images/rose.jpg"; const b = '${uploaded}';\nexport default function P() { return null; }`;
    const { code } = cleanPage(raw, null, [uploaded]);
    expect(code).not.toContain("/images/rose.jpg");
    expect(code).toContain(uploaded);
    expect(code).toContain("data:image/svg+xml");
  });

  it("rejects output without a default export", () => {
    expect(() => cleanPage("const x = 1;", null)).toThrow();
  });
});

describe("prompt limits (cost rule)", () => {
  it("caps document context at DOCS_MAX_CHARS and skips images", () => {
    const text = formatDocuments([
      { name: "a.txt", kind: "document", text: "a".repeat(3_000) },
      { name: "b.txt", kind: "document", text: "b".repeat(3_000) },
      { name: "c.png", kind: "image", text: null },
    ]);
    expect(text.replace(/--- .+ ---\n/g, "").replace(/\n/g, "").length).toBe(DOCS_MAX_CHARS);
    expect(text).not.toContain("c.png");
  });

  it("keeps the system prompt short", () => {
    expect(siteSystemPrompt().split(/\s+/).length).toBeLessThan(120);
  });

  it("sends the picked element with edits", () => {
    const prompt = buildEditPrompt({
      request: "Make it green",
      currentCode: "export default function P() { return <h1>Hi</h1>; }",
      element: { selector: "main > h1", tag: "h1", text: "Hi", html: '<h1 class="x">Hi</h1>' },
      files: [],
      imagePaths: [],
    });
    expect(prompt).toContain('<h1 class="x">Hi</h1>');
    expect(prompt).toContain("Make it green");
  });

  it("builds the site prompt straight from the request, docs and images", () => {
    const prompt = buildSitePrompt({
      request: "Build a bakery with pickup slots",
      files: [{ name: "menu.txt", kind: "document", text: "Croissant 3 dollars" }],
      imagePaths: ["/preview/p1/uploads/logo.png"],
    });
    expect(prompt).toContain("Build this: Build a bakery with pickup slots");
    expect(prompt).toContain("Use facts from these files:");
    expect(prompt).toContain("Croissant 3 dollars");
    expect(prompt).toContain("/preview/p1/uploads/logo.png");
    expect(prompt).toContain("Implement exactly what was asked as app/page.tsx.");
  });
});

describe("chooseRunKind", () => {
  beforeEach(() => {
    findByProject.mockReset();
  });

  it("builds when the project has no site yet", async () => {
    findByProject.mockResolvedValue(null);
    await expect(chooseRunKind("p1")).resolves.toBe("build");
  });

  it("edits once the site has app/page.tsx", async () => {
    findByProject.mockResolvedValue({ files: { "app/page.tsx": "x" } });
    await expect(chooseRunKind("p1")).resolves.toBe("edit");
  });
});
