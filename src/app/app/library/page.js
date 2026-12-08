import Link from "next/link";
import DraftCard from "@/components/DraftCard";
import { isId, prisma } from "@/lib/db";
import { TYPES } from "@/lib/plans";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Library" };
const PAGE = 12;
const one = (value) => (typeof value === "string" ? value : "");

export default async function LibraryPage({ searchParams }) {
  const user = await requireUser();
  const params = await searchParams;
  const search = one(params.search).trim().slice(0, 100);
  const type = TYPES[one(params.type)] ? params.type : "";
  const project = isId(params.project) ? params.project : "";
  const favourite = params.favourite === "yes";
  const page = Math.min(1000, Math.max(1, Number.parseInt(one(params.page), 10) || 1));

  // Prisma treats the text as a pattern on MongoDB, so "(" alone would be an error.
  const pattern = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const where = {
    userId: user.id,
    ...(type && { type }),
    ...(project && { projectId: project }),
    ...(favourite && { favourite: true }),
    ...(search && { OR: ["title", "body"].map((field) => ({ [field]: { contains: pattern, mode: "insensitive" } })) }),
  };
  const [drafts, count, projects] = await Promise.all([
    prisma.content.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { project: true } }),
    prisma.content.count({ where }),
    prisma.project.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } }),
  ]);
  const pages = Math.max(1, Math.ceil(count / PAGE));
  const filtered = Boolean(search || type || project || favourite);
  const to = (next) => `/app/library?${new URLSearchParams({ search, type, project, favourite: favourite ? "yes" : "", page: String(next) })}`;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl sm:text-3xl">Library</h1><Link className="btn-main" href="/app">Write something</Link></div>
      <form key={to(1)} className="card mb-5 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div><label htmlFor="search" className="mb-1 block font-medium">Search</label><input id="search" name="search" type="search" className="input" defaultValue={search} maxLength={100} /></div>
        <div><label htmlFor="type" className="mb-1 block font-medium">Type</label><select id="type" name="type" className="input" defaultValue={type}><option value="">All</option>{Object.entries(TYPES).map(([value, info]) => <option key={value} value={value}>{info.plural}</option>)}</select></div>
        <div><label htmlFor="project" className="mb-1 block font-medium">Project</label><select id="project" name="project" className="input" defaultValue={project}><option value="">All</option>{projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
        <div className="flex flex-wrap items-center justify-between gap-3"><label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="favourite" value="yes" defaultChecked={favourite} className="h-5 w-5 accent-brand-700" /> Favourites</label><button className="btn-plain">Show</button></div>
      </form>
      {count === 0 ? (
        <div className="card py-12 text-center">
          <h2 className="mb-1 text-lg">{filtered ? "Nothing matches" : "No drafts yet"}</h2>
          <p className="mb-5 text-soft">{filtered ? "Try a different search." : "Everything you write is kept here."}</p>
          {filtered ? <Link className="btn-plain" href="/app/library">Clear search</Link> : <Link className="btn-main" href="/app">Write something</Link>}
        </div>
      ) : (
        <>
          <p className="mb-3 text-soft">{count} {count === 1 ? "draft" : "drafts"} {filtered && <Link className="link ml-2" href="/app/library">Clear search</Link>}</p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{drafts.map((draft) => <DraftCard key={draft.id} draft={draft} />)}</ul>
        </>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
          {page > 1 ? <Link className="btn-plain" href={to(page - 1)}>Previous page</Link> : <span />}
          <span>Page {page} of {pages}</span>
          {page < pages ? <Link className="btn-plain" href={to(page + 1)}>Next page</Link> : <span />}
        </nav>
      )}
    </>
  );
}
