import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    // Migrations run over the Supabase session pooler (port 5432).
    url: process.env.DATABASE_URL_SESSION ?? process.env.DATABASE_URL ?? "",
  },
  strict: true,
  verbose: true,
});
