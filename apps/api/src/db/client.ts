// Runtime Drizzle client using Supabase transaction pooler (prepare: false).
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../config/env";
import * as schema from "./schema/index";

const connectionString = env.DATABASE_URL ?? "postgresql://localhost:5432/autobiz_placeholder";

// Transaction pooler (PgBouncer port 6543) requires prepare: false.
// Idle connections are closed early: the pooler or the network can drop them silently, and a
// reused dead socket would hang every query that lands on it.
export const queryClient = postgres(connectionString, {
  prepare: false,
  max: env.NODE_ENV === "test" ? 3 : 10,
  idle_timeout: 20,
  max_lifetime: 60 * 10,
  connect_timeout: 15,
});

export const db = drizzle(queryClient, { schema });
export type Database = typeof db;
