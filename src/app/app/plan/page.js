import Link from "next/link";
import { Check } from "lucide-react";
import PlanButton from "@/components/PlanButton";
import { prisma } from "@/lib/db";
import { PLANS, TYPES, creditsFor, thisMonth } from "@/lib/plans";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Plan and credits" };

export default async function PlanPage() {
  const user = await requireUser();
  const credits = creditsFor(user);
  const percent = Math.round((credits.used / credits.total) * 100);
  const spent = await prisma.content.findMany({ where: { userId: user.id, createdAt: { gte: new Date(`${thisMonth()}-01`) } }, orderBy: { createdAt: "desc" }, take: 10 });
  return (
    <>
      <h1 className="mb-6 text-2xl sm:text-3xl">Plan and credits</h1>
      <section className="card mb-5">
        <div className="mb-2 flex flex-wrap justify-between gap-2"><h2 className="text-lg">This month</h2><span>{credits.used} of {credits.total} credits used</span></div>
        <div role="progressbar" aria-label="Credits used" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2.5 overflow-hidden rounded-full bg-brand-100"><div className="h-full rounded-full bg-brand-600" style={{ width: `${percent}%` }} /></div>
        <p className="mt-2 text-sm text-soft">{Object.values(TYPES).map((type) => `${type.name}: ${type.credits}`).join(" · ")}. Credits start again on the 1st.</p>
      </section>
      <section className="mb-5">
        <h2 className="mb-1 text-xl">Plans</h2>
        <p className="mb-4 text-soft">This is a portfolio project, so you can switch for free. No card is asked for and no money is taken.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {Object.entries(PLANS).map(([id, plan]) => (
            <div key={id} className={`card ${user.plan === id ? "border-brand-700" : ""}`}>
              <h3 className="text-lg">{plan.name}</h3>
              <p className="text-soft">{plan.note}</p>
              <p className="my-3"><span className="text-3xl font-bold">{plan.price}</span> a month</p>
              <p className="mb-4 flex items-center gap-2"><Check size={18} className="text-brand-700" aria-hidden /> {plan.credits} credits each month</p>
              {user.plan === id ? <p className="flex min-h-11 items-center font-semibold text-brand-700">Your plan</p> : <PlanButton plan={id} name={plan.name} />}
            </div>
          ))}
        </div>
      </section>
      <section className="card">
        <h2 className="mb-3 text-lg">Where your credits went</h2>
        {spent.length === 0 && <p className="text-soft">You haven’t used any this month.</p>}
        <ul className="divide-y divide-line">
          {spent.map((draft) => <li key={draft.id} className="flex justify-between gap-4 py-2"><Link className="min-w-0 truncate underline" href={`/app/library/${draft.id}`}>{draft.title}</Link><span className="shrink-0">{draft.credits}</span></li>)}
        </ul>
      </section>
    </>
  );
}
