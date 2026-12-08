import ProjectList from "@/components/ProjectList";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const user = await requireUser();
  const projects = await prisma.project.findMany({ where: { userId: user.id }, orderBy: { name: "asc" }, include: { _count: { select: { contents: true } } } });
  return <ProjectList projects={projects.map((project) => ({ id: project.id, name: project.name, count: project._count.contents }))} />;
}
