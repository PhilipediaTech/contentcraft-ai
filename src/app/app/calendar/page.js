import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { STATUSES, TYPES } from "@/lib/plans";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Calendar" };

const LOOK = { draft: "border-dashed border-field", ready: "border-brand-600 bg-brand-50", published: "border-line text-soft" };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pad = (n) => String(n).padStart(2, "0");
const move = (month, by) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};

export default async function CalendarPage({ searchParams }) {
  const user = await requireUser();
  const asked = (await searchParams).month;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
  const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) ? asked : today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const [planned, waiting] = await Promise.all([
    prisma.content.findMany({ where: { userId: user.id, planDate: { gte: `${month}-01`, lte: `${month}-31` } }, orderBy: { createdAt: "asc" }, select: { id: true, title: true, type: true, status: true, planDate: true } }),
    prisma.content.findMany({ where: { userId: user.id, OR: [{ planDate: null }, { planDate: { isSet: false } }], NOT: { status: "published" } }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, title: true, type: true } }),
  ]);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const blanks = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const cells = [...Array(blanks).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  const name = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  const full = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const arrow = "grid h-11 w-11 place-items-center rounded-lg border border-line bg-card hover:bg-brand-50";
  const item = (draft) => (
    <Link href={`/app/library/${draft.id}`} className={`block rounded-md border px-2 py-1.5 text-sm hover:border-brand-700 ${LOOK[draft.status ?? "draft"]}`}>
      <span className="line-clamp-2 font-medium">{draft.title}</span>
      <span className="text-xs">{TYPES[draft.type]?.name} · {STATUSES[draft.status ?? "draft"]}</span>
    </Link>
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl">Calendar</h1>
        <div className="flex items-center gap-1">
          <Link className={arrow} aria-label="Month before" href={`?month=${move(month, -1)}`}><ChevronLeft size={18} aria-hidden /></Link>
          <span className="min-w-36 text-center font-medium">{name}</span>
          <Link className={arrow} aria-label="Month after" href={`?month=${move(month, 1)}`}><ChevronRight size={18} aria-hidden /></Link>
        </div>
      </div>
      {planned.length === 0 && <p className="mb-5 rounded-lg border border-line bg-card px-4 py-3">Nothing planned for {name}. Open a draft and choose a date under “Publish on”.</p>}
      {/* A list reads better than a grid on a phone. */}
      <ul className="space-y-3 md:hidden">{planned.toSorted((a, b) => a.planDate.localeCompare(b.planDate)).map((draft) => <li key={draft.id} className="card p-4"><p className="mb-2 text-sm font-semibold">{full(draft.planDate)}</p>{item(draft)}</li>)}</ul>
      <table className="hidden w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-xl border border-line bg-card md:table">
        <thead><tr>{DAYS.map((day) => <th key={day} scope="col" className="border-b border-line p-2 text-left text-sm font-medium text-soft">{day}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, week) => (
            <tr key={week}>
              {cells.slice(week * 7, week * 7 + 7).map((date, i) => (
                <td key={i} className={`h-28 border-b border-line p-1.5 align-top [&:not(:last-child)]:border-r ${date ? "" : "bg-paper"}`}>
                  {date && <p className={`mb-1 grid h-7 w-7 place-items-center rounded-full text-sm ${date === today ? "bg-action font-bold text-white" : "text-soft"}`}>{Number(date.slice(8))}{date === today && <span className="sr-only"> (today)</span>}</p>}
                  <div className="space-y-1">{date && planned.filter((draft) => draft.planDate === date).map((draft) => <div key={draft.id}>{item(draft)}</div>)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {waiting.length > 0 && (
        <section className="mt-8"><h2 className="mb-3 text-xl">Not planned yet</h2><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{waiting.map((draft) => <li key={draft.id}>{item(draft)}</li>)}</ul></section>
      )}
    </>
  );
}
