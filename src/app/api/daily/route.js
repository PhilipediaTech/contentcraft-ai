import { prisma } from "@/lib/db";
import { allowed } from "@/lib/limits";

export const dynamic = "force-dynamic";

// Runs every morning. It needs no password: it only removes things that have
// already expired. The visit also stops a free Atlas database being paused.
export async function GET() {
  if (!(await allowed("daily", 6, 60))) return Response.json({ error: "Try again later." }, { status: 429 });
  const past = { lt: new Date() };
  const demos = await prisma.user.deleteMany({ where: { demoUntil: past } });
  await prisma.session.deleteMany({ where: { expiresAt: past } });
  await prisma.hit.deleteMany({ where: { expiresAt: past } });
  return Response.json({ demosDeleted: demos.count });
}
