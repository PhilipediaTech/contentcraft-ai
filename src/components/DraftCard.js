import Link from "next/link";
import { Star } from "lucide-react";
import { STATUSES, TYPES } from "@/lib/plans";

const preview = (body) => body.replace(/^(#.*|Subject:.*|Hi \[first name\],)$/gim, "").replace(/[#*→]/g, "").replace(/\s+/g, " ").trim().slice(0, 120);

export default function DraftCard({ draft }) {
  return (
    <li className="card relative flex flex-col hover:border-brand-600">
      <p className="mb-1 flex items-center justify-between gap-2 text-sm text-soft">
        <span>{TYPES[draft.type]?.name}{draft.project ? ` · ${draft.project.name}` : ""}{draft.status && draft.status !== "draft" ? ` · ${STATUSES[draft.status]}` : ""}</span>
        {draft.favourite && <Star size={16} className="shrink-0 fill-brand-600 text-brand-600" aria-label="Favourite" />}
      </p>
      <h3 className="mb-2 break-words"><Link className="after:absolute after:inset-0 after:rounded-xl" href={`/app/library/${draft.id}`}>{draft.title}</Link></h3>
      <p className="mb-3 break-words text-sm text-soft">{preview(draft.body)}…</p>
      <p className="mt-auto text-sm text-soft">{draft.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" })}</p>
    </li>
  );
}
