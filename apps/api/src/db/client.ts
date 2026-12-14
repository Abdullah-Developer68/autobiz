// Runtime Drizzle client using Supabase transaction pooler (prepare: false).
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../config/env";
import * as schema from "./schema/index";

const connectionString = env.DATABASE_URL ?? "postgresql://localhost:5432/autobiz_placeholder";

// Transaction pooler (PgBouncer port 6543) requires prepare: false.
export const queryClient = postgres(connectionString, {
  prepare: false,
  max: env.NODE_ENV === "test" ? 3 : 10,
});

export const db = drizzle(queryClient, { schema });
export type Database = typeof db;
