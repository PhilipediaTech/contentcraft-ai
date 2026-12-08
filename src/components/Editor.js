"use client";

import { useEffect, useState } from "react";
import { Copy, Download, Star } from "lucide-react";
import { toast } from "sonner";
import { deleteDraft, saveDraft, setFavourite } from "@/lib/actions";
import { ActionButton, ActionForm, DeleteButton, Field } from "./forms";

const words = (text) => text.trim().split(/\s+/).filter(Boolean).length;

export default function Editor({ draft, projects }) {
  const [body, setBody] = useState(draft.body);
  const [changed, setChanged] = useState(false);

  // Warns before closing the tab with unsaved changes.
  useEffect(() => {
    if (!changed) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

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

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <button className="btn-plain" onClick={copy}><Copy size={17} aria-hidden /> Copy</button>
        <button className="btn-plain" onClick={download}><Download size={17} aria-hidden /> Download</button>
        <ActionButton aria-pressed={draft.favourite} action={() => setFavourite(draft.id, !draft.favourite)}>
          <Star size={17} aria-hidden className={draft.favourite ? "fill-brand-600 text-brand-600" : ""} /> Favourite
        </ActionButton>
      </div>
      <div className="card" onChange={() => setChanged(true)}>
        <ActionForm action={saveDraft.bind(null, draft.id)} submit="Save changes" onDone={() => setChanged(false)} extra={<DeleteButton action={deleteDraft.bind(null, draft.id)} />}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field className="sm:col-span-2" name="title" label="Title in your library" maxLength={120} defaultValue={draft.title} />
            <Field name="projectId" label="Project" options={[["", "None"], ...projects.map((project) => [project.id, project.name])]} defaultValue={draft.projectId ?? ""} />
          </div>
          <Field name="body" label="Draft" as="textarea" rows={20} maxLength={20000} value={body} onChange={(event) => setBody(event.target.value)} hint={`${words(body)} words${changed ? ". You have unsaved changes." : ""}`} />
        </ActionForm>
      </div>
    </>
  );
}
