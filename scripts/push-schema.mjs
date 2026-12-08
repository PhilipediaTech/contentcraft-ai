// Creates the database's unique indexes when the live site is built. If the
// database can't be reached the site still builds, and says so here.
import { spawnSync } from "node:child_process";

if (process.env.VERCEL_ENV === "production" && process.env.DATABASE_URL) {
  const { status } = spawnSync("npx prisma db push --skip-generate", { stdio: "inherit", shell: true, timeout: 60_000 });
  if (status !== 0) console.warn("WARNING: could not reach the database to prepare it. Check DATABASE_URL.");
}
