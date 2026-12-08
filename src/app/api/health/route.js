import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

// The database's own message can contain its address and username, so only the kind of fault is given.
const faults = [
  ["no-address", /Environment variable not found/i],
  ["no-database-name", /database name/i],
  ["bad-address", /must start with the protocol|invalid.*(url|connection string)|error parsing|illegal character|percent/i],
  ["address-not-found", /DNS|no record found/i],
  ["wrong-login", /authentication failed|bad auth|SCRAM/i],
  ["no-permission", /not authorized|not allowed to do action/i],
  ["network-blocked", /server selection timeout|timed out|fatal alert|InternalError/i],
  ["engine-missing", /Query Engine|binaryTargets/i],
];

export async function GET() {
  try {
    await prisma.$runCommandRaw({ ping: 1 });
    await prisma.user.findFirst({ select: { id: true } });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Database check failed:", error);
    const fault = faults.find(([, words]) => words.test(error.message))?.[0] ?? "unknown";
    return Response.json({ ok: false, fault, code: error.errorCode ?? error.code, kind: error.name }, { status: 503 });
  }
}
