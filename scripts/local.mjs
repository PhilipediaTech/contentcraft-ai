/**
 * Runs the app against a throwaway database in memory and a stand-in for AI, so
 * nothing here can reach the online database or cost money.
 *
 *   npm run dev           development server
 *   npm run start:local   production build
 */
import { spawn, spawnSync } from "node:child_process";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { startFakeAi } from "./fake-ai.mjs";

const mode = process.argv[2] === "start" ? "start" : "dev";
const port = process.env.PORT || "3000";
const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
const ai = await startFakeAi();
const env = { ...process.env, DATABASE_URL: mongo.getUri("contentcraft_local"), OPENAI_API_KEY: "sk-local", OPENAI_BASE_URL: ai.url };

spawnSync("npx prisma db push --skip-generate", { stdio: "inherit", shell: true, env });
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", mode, "-p", port], { stdio: "inherit", env });
process.on("SIGINT", () => next.kill());
process.on("SIGTERM", () => next.kill());
next.on("exit", async (code) => {
  await mongo.stop();
  process.exit(code ?? 0);
});
