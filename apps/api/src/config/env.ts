// Environment loading and Zod validation for the API server.
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(__dirname, "../..");

dotenv.config({ path: path.join(apiRoot, ".env") });

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  API_PUBLIC_URL: z.string().url().default("http://localhost:4000"),
  WEB_ORIGIN: z.string().url().default("http://localhost:3000"),
  // Generated sites are served from their own origin so their code never runs on the API origin
  PREVIEW_PORT: z.coerce.number().int().positive().default(4100),
  PREVIEW_PUBLIC_URL: z.string().url().default("http://localhost:4100"),

  DATABASE_URL: z.string().min(1).optional(),
  DATABASE_URL_SESSION: z.string().min(1).optional(),

  BETTER_AUTH_SECRET: z.string().min(16).default("dev-only-secret-change-in-production-0000"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:4000"),

  VAULT_ENCRYPTION_KEY: z.string().min(1).optional(),

  OPENROUTER_API_KEY: z.string().min(1).optional(),
  OPENROUTER_CHAT_MODEL: z.string().default("meta/muse-ember-1.1"),
  // Model that writes website code (SPEC 4 and 13)
  OPENROUTER_SITE_MODEL: z.string().default("meta/muse-ember-1.1"),
  // Fast, cheap fallbacks for code when the site model is region-blocked or busy
  OPENROUTER_SITE_FALLBACK_MODELS: z
    .string()
    .default("z-ai/glm-5.3,nvidia/nemotron-3.5-super-vl:free"),
  OPENROUTER_FALLBACK_MODELS: z
    .string()
    .default("nvidia/nemotron-3.5-super-vl:free,z-ai/glm-5.3:free"),
  OPENROUTER_EMBED_MODEL: z.string().default("nvidia/nemotron-3.5-embed-1b:free"),
  EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(1024),

  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),

  JOB_DISPATCH: z.enum(["qstash", "inline"]).default("qstash"),
  QSTASH_URL: z.string().url().optional(),
  QSTASH_TOKEN: z.string().min(1).optional(),
  QSTASH_CURRENT_SIGNING_KEY: z.string().min(1).optional(),
  QSTASH_NEXT_SIGNING_KEY: z.string().min(1).optional(),

  POSTHOG_PROJECT_TOKEN: z.string().min(1).optional(),
  POSTHOG_HOST: z.string().url().default("https://eu.i.posthog.com"),

  DAYTONA_API_KEY: z.string().min(1).optional(),
});

// Treat blank strings in .env files as undefined so optional fields validate cleanly.
function cleanEnv(raw: NodeJS.ProcessEnv): Record<string, string | undefined> {
  const result: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw)) {
    result[key] = value === "" ? undefined : value;
  }
  return result;
}

const parsed = EnvSchema.safeParse(cleanEnv(process.env));

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error("Environment validation failed");
}

export const env = parsed.data;
export type AppEnv = typeof env;
