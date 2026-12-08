"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { EDITS } from "@/lib/edits";
import { TYPES } from "@/lib/plans";
import { readStream } from "@/lib/read-stream";
import Diff from "./Diff";
import LiveText from "./LiveText";
import { Dialog } from "./forms";

/** AI changes are suggestions: you see exactly what would change, then accept or throw it away. */
export function Assistant({ selection, body, onAccept, ai }) {
  const [work, setWork] = useState(null);
  const [own, setOwn] = useState("");
  const router = useRouter();

  async function suggest(edit) {
    const part = selection?.text.trim() ? selection : { start: 0, end: body.length, text: body };
    let text = "";
    setWork({ part, text, busy: true });
    try {
      await readStream("/api/edit", { text: part.text, edit, instruction: own }, (line) => {
        text += line.text ?? "";
        setWork({ part, text, busy: true });
      });
      // The AI trims the ends; keep the spaces and line breaks that were there.
      const [, lead, tail] = /^(\s*)[\s\S]*?(\s*)$/.exec(part.text);
      setWork({ part, text: lead + text.trim() + tail, busy: false });
      router.refresh();
    } catch (error) {
      toast.error(error.message);
      setWork(null);
    }
  }

  if (!ai) return <section className="card"><h2 className="mb-2 text-lg">Improve with AI</h2><p className="text-soft">AI is switched off on this site.</p></section>;
  return (
    <section className="card">
      <h2 className="mb-1 flex items-center gap-2 text-lg"><Sparkles size={18} className="text-brand-700" aria-hidden /> Improve with AI</h2>
      <p className="mb-4 text-sm text-soft">{selection?.text.trim() ? "Changes the part you selected." : "Changes the whole draft, or select a part first."} Uses 1 credit.</p>
      <div className="flex flex-wrap gap-2">
        {Object.entries(EDITS).map(([id, edit]) => <button key={id} type="button" className="btn-plain px-3 text-sm" onMouseDown={(event) => event.preventDefault()} onClick={() => suggest(id)}>{edit.name}</button>)}
      </div>
      <form className="mt-3 flex gap-2" onSubmit={(event) => { event.preventDefault(); if (own.trim()) suggest("custom"); }}>
        <input className="input min-w-0" aria-label="Or say what to change" placeholder="Or say what to change" maxLength={200} value={own} onChange={(event) => setOwn(event.target.value)} />
        <button className="btn-plain" disabled={!own.trim()}>Go</button>
      </form>
      {work && (
        <Dialog wide title="Suggested change" onClose={() => setWork(null)}>
          {work.busy ? <LiveText note="Writing…" text={work.text} /> : (
            <>
              <div className="mb-5 max-h-[55vh] overflow-auto rounded-lg border border-line p-4" tabIndex={0} role="region" aria-label="What would change"><Diff before={work.part.text} after={work.text} /></div>
              <div className="flex flex-wrap gap-2">
                <button type="button" autoFocus className="btn-main" onClick={() => { onAccept(work.part, work.text); setWork(null); }}>Use this</button>
                <button type="button" className="btn-plain" onClick={() => setWork(null)}>Keep mine</button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </section>
  );
}

export function TurnInto({ id, type, ai }) {
  const [live, setLive] = useState(null);
  const router = useRouter();
  if (!ai) return null;
  async function turn(next) {
    let text = "";
    setLive("");
    try {
      const saved = await readStream("/api/draft", { sourceId: id, type: next }, (line) => {
        text = line.reset ? "" : text + (line.text ?? "");
        setLive(text);
      });
      router.push(`/app/library/${saved.id}`);
      router.refresh();
    } catch (error) {
      toast.error(error.message);
      setLive(null);
    }
  }
  return (
    <section className="card">
      <h2 className="mb-1 text-lg">Use it somewhere else</h2>
      <p className="mb-4 text-sm text-soft">Makes a new draft from the saved one. This one stays as it is.</p>
      <div className="flex flex-wrap gap-2">
        {Object.entries(TYPES).filter(([other]) => other !== type).map(([other, info]) => <button key={other} type="button" className="btn-plain px-3 text-sm" onClick={() => turn(other)}>{info.name} ({info.credits} {info.credits === 1 ? "credit" : "credits"})</button>)}
      </div>
      {live !== null && <Dialog wide title="Writing your new draft" onClose={() => {}}><LiveText note="It opens when it’s done." text={live} /></Dialog>}
    </section>
  );
}
