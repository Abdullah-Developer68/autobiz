// Fixed files of every generated site. Only app/page.tsx comes from the model (cost rule, SPEC 4).
export const SITE_ROOT = "/home/daytona/site";
export const SITE_PORT = 3000;
export const PAGE_PATH = "app/page.tsx";

export function sitePreviewPath(projectId: string): string {
  return `/preview/${projectId}`;
}

// Picker script loaded in the site's <head>: hover outline, click to pick, Esc to stop (SPEC 13)
function inspectorScript(webOrigin: string): string {
  return `(function () {
  var parentOrigin = ${JSON.stringify(webOrigin)};
  var on = false, box = null, current = null;
  function ensureBox() {
    if (box) return box;
    box = document.createElement("div");
    box.setAttribute("data-autobiz", "box");
    box.style.cssText = "position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #89C491;background:rgba(137,196,145,.12);border-radius:4px;transition:all .06s;display:none";
    document.body.appendChild(box);
    return box;
  }
  function selectorOf(el) {
    if (el.id) return "#" + el.id;
    var parts = [];
    while (el && el.nodeType === 1 && el !== document.body && parts.length < 5) {
      var tag = el.tagName.toLowerCase(), i = 1, sib = el;
      while ((sib = sib.previousElementSibling)) if (sib.tagName === el.tagName) i++;
      parts.unshift(tag + ":nth-of-type(" + i + ")");
      el = el.parentElement;
    }
    return parts.join(" > ") || "body";
  }
  function move(e) {
    if (!on) return;
    var el = e.target;
    if (!el || el === box) return;
    current = el;
    var r = el.getBoundingClientRect(), b = ensureBox();
    b.style.display = "block";
    b.style.left = r.left + "px"; b.style.top = r.top + "px";
    b.style.width = r.width + "px"; b.style.height = r.height + "px";
  }
  function stop(notify) {
    on = false; current = null;
    if (box) box.style.display = "none";
    document.documentElement.style.cursor = "";
    if (notify) parent.postMessage({ type: "autobiz:pick-ended" }, parentOrigin);
  }
  function pick(e) {
    if (!on || !current) return;
    e.preventDefault(); e.stopPropagation();
    var el = current;
    parent.postMessage({ type: "autobiz:picked", element: {
      selector: selectorOf(el).slice(0, 300),
      tag: el.tagName.toLowerCase(),
      text: (el.innerText || "").replace(/\\s+/g, " ").trim().slice(0, 160),
      html: el.outerHTML.replace(/\\s+/g, " ").slice(0, 600)
    } }, parentOrigin);
    stop(false);
  }
  window.addEventListener("message", function (e) {
    if (e.origin !== parentOrigin || !e.data || e.data.type !== "autobiz:pick") return;
    if (e.data.on) { on = true; document.documentElement.style.cursor = "crosshair"; }
    else stop(false);
  });
  document.addEventListener("mousemove", move, true);
  document.addEventListener("click", pick, true);
  document.addEventListener("keydown", function (e) { if (on && e.key === "Escape") stop(true); });
  parent.postMessage({ type: "autobiz:ready" }, parentOrigin);
})();
`;
}

const PLACEHOLDER_PAGE = `"use client";

export default function Page() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white text-slate-500">
      Building your site...
    </main>
  );
}
`;

export function templateFiles(input: {
  projectId: string;
  siteName: string;
  webOrigin: string;
  apiHost: string;
}): Record<string, string> {
  const basePath = sitePreviewPath(input.projectId);
  return {
    "package.json": JSON.stringify(
      {
        name: "autobiz-site",
        private: true,
        scripts: { dev: `next dev -p ${SITE_PORT} -H 0.0.0.0` },
        dependencies: {
          next: "16.5.2",
          react: "19.3.1",
          "react-dom": "19.3.1",
          "lucide-react": "1.93.0",
        },
      },
      null,
      2,
    ),
    "next.config.mjs": `/** @type {import('next').NextConfig} */
export default {
  basePath: ${JSON.stringify(basePath)},
  devIndicators: false,
  allowedDevOrigins: ${JSON.stringify([input.apiHost, "localhost", "127.0.0.1"])},
};
`,
    "tsconfig.json": JSON.stringify(
      {
        compilerOptions: {
          target: "ES2017",
          lib: ["dom", "dom.iterable", "esnext"],
          jsx: "react-jsx",
          module: "esnext",
          moduleResolution: "bundler",
          strict: false,
          skipLibCheck: true,
          noEmit: true,
          esModuleInterop: true,
          resolveJsonModule: true,
          isolatedModules: true,
          allowJs: true,
          incremental: true,
        },
        include: ["**/*.ts", "**/*.tsx"],
        exclude: ["node_modules"],
      },
      null,
      2,
    ),
    "app/layout.tsx": `export const metadata = { title: ${JSON.stringify(input.siteName)} };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4" />
        <script src="${basePath}/autobiz-inspector.js" defer />
      </head>
      <body>{children}</body>
    </html>
  );
}
`,
    "public/autobiz-inspector.js": inspectorScript(input.webOrigin),
    [PAGE_PATH]: PLACEHOLDER_PAGE,
  };
}
