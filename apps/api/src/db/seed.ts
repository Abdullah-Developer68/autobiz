// Placeholder seed entry point; feature agents will add the 6 example blueprints + embeddings.
import { env } from "../config/env";

async function main() {
  if (!env.DATABASE_URL) {
    console.log("Skipping seed: DATABASE_URL is not configured.");
    return;
  }
  console.log("Seed placeholder: global example blueprints will be seeded in Module 2.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
