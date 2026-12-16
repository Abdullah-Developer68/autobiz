// Daytona sandbox wrapper: create/start, write files, install, run `next dev`, check the page.
import { Daytona, type Sandbox } from "@daytonaio/sdk";
import { env } from "../../config/env";
import { AppError } from "../../middleware/errors";
import { SITE_PORT, SITE_ROOT, sitePreviewPath } from "./template";

const DEV_SESSION = "autobiz-dev";
const DEV_LOG = "/tmp/next-dev.log";
const AUTO_STOP_MINUTES = 15;

let client: Daytona | null = null;

function daytona(): Daytona {
  if (!env.DAYTONA_API_KEY) {
    throw new AppError(500, "SANDBOX_NOT_CONFIGURED", "DAYTONA_API_KEY is not configured");
  }
  client ??= new Daytona({ apiKey: env.DAYTONA_API_KEY });
  return client;
}

// Strips terminal colour codes from command output
function plain(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\u001b\[[0-9;]*[A-Za-z]/g, "");
}

export const sandboxClient = {
  async create(projectId: string): Promise<Sandbox> {
    return daytona().create({
      language: "typescript",
      public: true,
      autoStopInterval: AUTO_STOP_MINUTES,
      labels: { app: "autobiz", project: projectId },
    });
  },

  async get(sandboxId: string): Promise<Sandbox | null> {
    try {
      return await daytona().get(sandboxId);
    } catch {
      return null;
    }
  },

  isRunning(sandbox: Sandbox): boolean {
    return sandbox.state === "started";
  },

  async start(sandbox: Sandbox): Promise<void> {
    if (sandbox.state !== "started") {
      await sandbox.start(120);
    }
  },

  async previewUrl(sandbox: Sandbox): Promise<string> {
    const link = await sandbox.getPreviewLink(SITE_PORT);
    return link.url.replace(/\/+$/, "");
  },

  async writeFiles(sandbox: Sandbox, files: Record<string, string | Buffer>): Promise<void> {
    const uploads = Object.entries(files).map(([path, content]) => ({
      source: typeof content === "string" ? Buffer.from(content, "utf8") : content,
      destination: `${SITE_ROOT}/${path}`,
    }));
    if (uploads.length > 0) {
      await sandbox.fs.uploadFiles(uploads);
    }
  },

  async hasDependencies(sandbox: Sandbox): Promise<boolean> {
    const res = await sandbox.process.executeCommand(
      `test -d node_modules/next && echo yes || echo no`,
      SITE_ROOT,
    );
    return res.result.trim() === "yes";
  },

  async install(sandbox: Sandbox): Promise<void> {
    const res = await sandbox.process.executeCommand(
      "npm install --no-audit --no-fund --loglevel=error 2>&1 | tail -20",
      SITE_ROOT,
      undefined,
      300,
    );
    if (res.exitCode !== 0) {
      throw new AppError(502, "SANDBOX_INSTALL_FAILED", `npm install failed: ${plain(res.result).slice(-400)}`);
    }
  },

  // Names exported by the installed lucide-react, used by the icon guard
  async lucideIconNames(sandbox: Sandbox): Promise<Set<string>> {
    const res = await sandbox.process.executeCommand(
      `node -e "const l=require('lucide-react');console.log(Object.keys(l).filter(k=>/^[A-Z]/.test(k)).join(','))"`,
      SITE_ROOT,
    );
    return new Set(res.result.trim().split(",").filter(Boolean));
  },

  async isServerUp(sandbox: Sandbox, projectId: string): Promise<boolean> {
    const res = await sandbox.process.executeCommand(
      `curl -s -o /dev/null -m 5 -w "%{http_code}" http://localhost:${SITE_PORT}${sitePreviewPath(projectId)}/autobiz-inspector.js`,
    );
    return res.result.trim() === "200";
  },

  async startServer(sandbox: Sandbox): Promise<void> {
    try {
      await sandbox.process.deleteSession(DEV_SESSION);
    } catch {
      // No old session after a fresh start
    }
    await sandbox.process.createSession(DEV_SESSION);
    await sandbox.process.executeSessionCommand(DEV_SESSION, {
      command: `cd ${SITE_ROOT} && npm run dev > ${DEV_LOG} 2>&1`,
      runAsync: true,
    });
    for (let i = 0; i < 30; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const res = await sandbox.process.executeCommand(
        `curl -s -o /dev/null -m 3 -w "%{http_code}" http://localhost:${SITE_PORT}/`,
      );
      if (res.result.trim() !== "000") return;
    }
    throw new AppError(504, "SANDBOX_START_TIMEOUT", "The preview server did not start in time");
  },

  // Loads the page inside the sandbox (this also compiles it). Returns the compile error text, if any.
  async checkPage(sandbox: Sandbox, projectId: string): Promise<{ ok: boolean; error: string | null }> {
    const res = await sandbox.process.executeCommand(
      `curl -s -o /dev/null -m 120 -w "%{http_code}" http://localhost:${SITE_PORT}${sitePreviewPath(projectId)}`,
      undefined,
      undefined,
      130,
    );
    const status = res.result.trim();
    if (status === "200") return { ok: true, error: null };
    const log = await sandbox.process.executeCommand(`tail -n 40 ${DEV_LOG}`);
    const error = plain(log.result)
      .split("\n")
      .filter((line) => !/^\s*(GET|○|✓|▲|- Local|- Network)/.test(line))
      .join("\n")
      .trim()
      .slice(-1500);
    return { ok: false, error: error || `The page answered with HTTP ${status}` };
  },
};
