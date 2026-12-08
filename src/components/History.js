"use client";

import { useState } from "react";
import Diff from "./Diff";
import { Dialog } from "./forms";

const when = (date) => new Date(date).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });

export default function History({ versions, body, onRestore }) {
  const [open, setOpen] = useState(null);
  return (
    <section className="card">
      <h2 className="mb-2 text-lg">Earlier versions</h2>
      {versions.length === 0 ? <p className="text-sm text-soft">Each time you save a change, the version before it is kept here.</p> : (
        <ul className="max-h-56 overflow-auto">
          {versions.map((version) => <li key={version.id}><button type="button" className="min-h-11 w-full rounded-lg px-2 text-left hover:bg-brand-50" onClick={() => setOpen(version)}>{when(version.createdAt)}</button></li>)}
        </ul>
      )}
      {open && (
        <Dialog wide title={`Before ${when(open.createdAt)}`} onClose={() => setOpen(null)}>
          <p className="mb-3 text-soft">What going back would change:</p>
          <div className="mb-5 max-h-[50vh] overflow-auto rounded-lg border border-line p-4" tabIndex={0} role="region" aria-label="What would change"><Diff before={body} after={open.body} /></div>
          <div className="flex flex-wrap gap-2"><button type="button" className="btn-main" onClick={() => { onRestore(open.body); setOpen(null); }}>Bring this back</button><button type="button" className="btn-plain" onClick={() => setOpen(null)}>Cancel</button></div>
        </Dialog>
      )}
    </section>
  );
}
