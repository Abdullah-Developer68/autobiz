// Removes the users and personal workspaces created by e2e runs (emails end with @autobiz.test).
// Runs once after all tests; skipped when no database URL is available (for example in CI).
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import postgres from "postgres";

export default async function globalTeardown(): Promise<void> {
  const envFile = resolve(__dirname, "../../apps/api/.env");
  if (!process.env.DATABASE_URL && existsSync(envFile)) process.loadEnvFile(envFile);
  const url = process.env.DATABASE_URL;
  if (!url) return;

  const sql = postgres(url, { max: 1, prepare: false });
  try {
    // Workspaces owned only by e2e users go first, then the users (sessions and members cascade).
    await sql`
      delete from workspaces w
      where exists (
        select 1 from workspace_members m join users u on u.id = m.user_id
        where m.workspace_id = w.id and m.role = 'owner' and u.email like 'e2e+%@autobiz.test'
      )`;
    await sql`delete from users where email like 'e2e+%@autobiz.test'`;
  } finally {
    await sql.end({ timeout: 5 });
  }
}
