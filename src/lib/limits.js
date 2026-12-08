import { headers } from "next/headers";
import { prisma } from "./db";

export class UserError extends Error {
  constructor(message, fields) {
    super(message);
    this.fields = fields;
  }
}

export async function clientIp() {
  const list = await headers();
  return list.get("x-real-ip") || list.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

/** True while `key` has been used `max` times or fewer in the current window. */
export async function allowed(key, max, minutes) {
  const length = minutes * 60_000;
  const slot = Math.floor(Date.now() / length);
  // One database step, so many requests at once are still all counted.
  const result = await prisma.$runCommandRaw({
    findAndModify: "Hit",
    query: { _id: `${key}:${slot}` },
    update: { $inc: { count: 1 }, $set: { expiresAt: { $date: new Date((slot + 2) * length).toISOString() } } },
    upsert: true,
    new: true,
  });
  return result.value.count <= max;
}

export async function limit(key, max, minutes) {
  if (!(await allowed(key, max, minutes))) throw new UserError("Too many tries. Please wait a few minutes.");
}
