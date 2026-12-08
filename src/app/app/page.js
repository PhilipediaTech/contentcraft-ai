import Link from "next/link";
import WriteForm from "@/components/WriteForm";
import DraftCard from "@/components/DraftCard";
import { prisma } from "@/lib/db";
import { creditsFor } from "@/lib/plans";
import { requireUser } from "@/lib/session";
import { aiConnected } from "@/lib/writer";

export const metadata = { title: "Write" };

export default async function WritePage() {
  const user = await requireUser();
  const [projects, recent] = await Promise.all([
    prisma.project.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.content.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 3, include: { project: true } }),
  ]);
  return (
    <>
      <h1 className="mb-6 text-2xl sm:text-3xl">What would you like to write?</h1>
      {!aiConnected() && (
        <p className="mb-5 rounded-lg border border-line bg-white px-4 py-3">
          <strong>Template mode.</strong> AI is switched off on this site, so you get an outline to fill in instead of finished text. Everything else works the same.
        </p>
      )}
      <section className="card mb-8"><WriteForm projects={projects} credits={creditsFor(user).left} /></section>
      {recent.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-xl">Recent drafts</h2><Link className="link" href="/app/library">See all</Link></div>
          <ul className="grid gap-4 md:grid-cols-3">{recent.map((draft) => <DraftCard key={draft.id} draft={draft} />)}</ul>
        </section>
      )}
    </>
  );
}
