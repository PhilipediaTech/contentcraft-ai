// Creates the database's unique indexes when the live site is built. If the
// database can't be reached the site still builds, and says so here.
import { spawnSync } from "node:child_process";
import { databaseUrl } from "../src/lib/database-url.mjs";

if (process.env.VERCEL_ENV === "production" && process.env.DATABASE_URL) {
  const { status } = spawnSync("npx prisma db push --skip-generate", { env: { ...process.env, DATABASE_URL: databaseUrl() }, stdio: "inherit", shell: true, timeout: 60_000 });
  if (status !== 0) console.warn("WARNING: could not reach the database to prepare it. Check DATABASE_URL.");
}
