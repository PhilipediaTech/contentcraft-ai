"use client";

import { useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck, Copy, Download, Star } from "lucide-react";
import { toast } from "sonner";
import { deleteDraft, saveDraft, setFavourite } from "@/lib/actions";
import { checkDraft, countWords } from "@/lib/checks";
import { STATUSES } from "@/lib/plans";
import { Assistant, TurnInto } from "./Assistant";
import History from "./History";
import Preview from "./Preview";
import { ActionButton, ActionForm, DeleteButton, Field } from "./forms";

function Checks({ type, body, avoid }) {
  return (
    <section className="card" aria-label="Checks">
      <h2 className="mb-3 text-lg">Checks</h2>
      <ul className="space-y-2 text-sm">
        {checkDraft(type, body, avoid).map(({ ok, text }) => {
          const Icon = ok ? CircleCheck : CircleAlert;
          return <li key={text} className="flex gap-2"><Icon size={18} className={`mt-0.5 shrink-0 ${ok ? "text-good" : "text-warn"}`} aria-label={ok ? "Good:" : "To fix:"} /> {text}</li>;
        })}
      </ul>
    </section>
  );
}

export default function Editor({ draft, projects, versions, avoid, ai }) {
  const [body, setBody] = useState(draft.body);
  const [changed, setChanged] = useState(false);
  const [preview, setPreview] = useState(false);
  const [selection, setSelection] = useState(null);
  const latest = useRef(body);

  // Warns before closing the tab with unsaved changes.
  useEffect(() => {
    if (!changed) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  function write(text) {
    latest.current = text;
    setBody(text);
    setChanged(true);
    setSelection(null);
  }
  function replace(text) {
    const before = body;
    write(text);
    toast.success("Changed. Save when you’re happy with it.", { action: { label: "Undo", onClick: () => write(before) } });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(body);
      toast.success("Copied");
    } catch {
      toast.error("Your browser blocked copying. Select the text and copy it instead.");
    }
  }

  function download() {
    const name = draft.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "draft";
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([body], { type: "text/plain" }));
    link.download = `${name}.${draft.type === "blog" ? "md" : "txt"}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  // Typing during a save must not be marked as saved.
  async function save(form) {
    const sent = form.get("body");
    const answer = await saveDraft(draft.id, form);
    if (answer?.ok && latest.current === sent) setChanged(false);
    return answer;
  }

  const tab = (on) => `min-h-11 border-b-2 px-3 font-semibold ${on ? "border-brand-700 text-brand-700" : "border-transparent text-soft hover:text-ink"}`;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap gap-2">
          <button className="btn-plain" onClick={copy}><Copy size={17} aria-hidden /> Copy</button>
          <button className="btn-plain" onClick={download}><Download size={17} aria-hidden /> Download</button>
          <ActionButton aria-pressed={draft.favourite} action={() => setFavourite(draft.id, !draft.favourite)}>
            <Star size={17} aria-hidden className={draft.favourite ? "fill-brand-600 text-brand-600" : ""} /> Favourite
          </ActionButton>
        </div>
        <div className="card" onChange={() => setChanged(true)}>
          <ActionForm action={save} submit="Save changes" extra={<DeleteButton action={deleteDraft.bind(null, draft.id)} />}>
            <div className="flex gap-2 border-b border-line">
              <button type="button" className={tab(!preview)} aria-pressed={!preview} onClick={() => setPreview(false)}>Write</button>
              <button type="button" className={tab(preview)} aria-pressed={preview} onClick={() => setPreview(true)}>Preview</button>
            </div>
            {preview && <div><Preview type={draft.type} body={body} /></div>}
            <Field
              className={preview ? "hidden" : ""} name="body" label="Draft" as="textarea" rows={18} maxLength={20000} value={body}
              onChange={(event) => write(event.target.value)}
              onSelect={({ target }) => setSelection(target.selectionEnd > target.selectionStart ? { start: target.selectionStart, end: target.selectionEnd, text: target.value.slice(target.selectionStart, target.selectionEnd) } : null)}
              hint={`${countWords(body)} words${changed ? ". You have unsaved changes." : ""}`}
            />
            <Field name="title" label="Title in your library" maxLength={120} defaultValue={draft.title} />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field name="projectId" label="Project" options={[["", "None"], ...projects.map((project) => [project.id, project.name])]} defaultValue={draft.projectId ?? ""} />
              <Field name="status" label="Status" options={Object.entries(STATUSES)} defaultValue={draft.status ?? "draft"} />
              <Field name="planDate" label="Publish on" type="date" defaultValue={draft.planDate ?? ""} />
            </div>
          </ActionForm>
        </div>
      </div>
      <div className="space-y-5">
        <Assistant ai={ai} body={body} selection={selection} onAccept={(part, text) => replace(body.slice(0, part.start) + text + body.slice(part.end))} />
        <Checks type={draft.type} body={body} avoid={avoid} />
        <TurnInto id={draft.id} type={draft.type} ai={ai} />
        <History versions={versions} body={body} onRestore={replace} />
      </div>
    </div>
  );
}
