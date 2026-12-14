// Programmatic migration runner using the Supabase session pooler (port 5432).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { env } from "../config/env";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsFolder = path.join(__dirname, "migrations");

async function main() {
  const url = env.DATABASE_URL_SESSION ?? env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL_SESSION or DATABASE_URL must be set to run migrations");
  }

  const sql = postgres(url, { max: 1 });
  const db = drizzle(sql);

  try {
    console.log("Running Drizzle migrations from", migrationsFolder);
    await migrate(db, { migrationsFolder });
    console.log("Migrations applied successfully.");
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
