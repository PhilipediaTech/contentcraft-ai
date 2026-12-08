import Link from "next/link";
import { notFound } from "next/navigation";
import Editor from "@/components/Editor";
import { isId, prisma } from "@/lib/db";
import { TYPES } from "@/lib/plans";
import { requireUser } from "@/lib/session";
import { aiConnected } from "@/lib/writer";

export const metadata = { title: "Draft" };

const SOURCE = {
  ai: "written by AI. Check the facts before you use it.",
  template: "laid out from a template. Fill in the notes in [brackets].",
  example: "an example to look around with",
};

export default async function DraftPage({ params }) {
  const user = await requireUser();
  const { id } = await params;
  const draft = isId(id) && (await prisma.content.findFirst({ where: { id, userId: user.id } }));
  if (!draft) notFound();
  const [projects, versions] = await Promise.all([
    prisma.project.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.version.findMany({ where: { contentId: id }, orderBy: { createdAt: "desc" }, select: { id: true, body: true, createdAt: true } }),
  ]);
  const { title, body, favourite, projectId, status, planDate } = draft;
  return (
    <>
      <p className="mb-3"><Link className="link" href="/app/library">Library</Link></p>
      <h1 className="mb-1 break-words text-2xl sm:text-3xl">{title}</h1>
      <p className="mb-5 text-soft">{TYPES[draft.type]?.name}, {SOURCE[draft.source]}</p>
      <Editor key={draft.id} draft={{ id, title, body, favourite, projectId, status, planDate, type: draft.type }} projects={projects} versions={versions} avoid={user.voiceAvoid ?? ""} ai={aiConnected()} />
    </>
  );
}
