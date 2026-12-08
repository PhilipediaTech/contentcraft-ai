"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ActionForm, Field } from "./forms";
import LiveText from "./LiveText";
import { TONES, TYPES } from "@/lib/plans";
import { readStream } from "@/lib/read-stream";

export default function WriteForm({ projects, credits }) {
  const [type, setType] = useState("social");
  const [live, setLive] = useState(null);
  const router = useRouter();
  const cost = TYPES[type].credits;

  async function write(form) {
    let text = "";
    try {
      const saved = await readStream("/api/draft", Object.fromEntries(form), (line) => {
        text = line.reset ? "" : text + (line.text ?? "");
        setLive(text);
      });
      router.push(`/app/library/${saved.id}`);
      router.refresh();
    } catch (error) {
      setLive(null);
      router.refresh();
      return { error: error.message, fields: error.fields };
    }
  }

  return (
    <>
      <ActionForm
        action={write}
        submit="Write my draft"
        busy="Writing…"
        extra={<span className={credits < cost ? "text-danger" : "text-soft"}>Uses {cost} {cost === 1 ? "credit" : "credits"}. You have {credits}.</span>}
      >
        <fieldset>
          <legend className="mb-2 font-medium">Type</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {Object.entries(TYPES).map(([value, info]) => (
              <label key={value} className="cursor-pointer rounded-lg border border-line p-3 has-[:checked]:border-brand-700 has-[:checked]:bg-brand-50 has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
                <span className="flex items-center gap-2 font-semibold"><input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} className="accent-brand-700" /> {info.name}</span>
                <span className="mt-1 block text-sm text-soft">{info.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field name="topic" label="What is it about?" maxLength={200} placeholder="Opening our new bakery in Croydon" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field name="audience" label="Who is it for? (optional)" maxLength={100} placeholder="local families" />
          <Field name="tone" label="Tone" options={TONES.map((tone) => [tone, tone])} />
          <Field name="projectId" label="Project (optional)" options={[["", "None"], ...projects.map((project) => [project.id, project.name])]} />
        </div>
        <Field name="points" label="Points to include (optional)" as="textarea" rows={3} maxLength={1000} placeholder={"Opens Saturday at 8am\nFirst 50 visitors get a free loaf"} hint="One on each line." />
      </ActionForm>
      {live !== null && <div className="mt-5"><LiveText note="Writing your draft. It opens when it’s done." text={live} /></div>}
    </>
  );
}
