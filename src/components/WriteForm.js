"use client";

import { useState } from "react";
import { ActionForm, Field } from "./forms";
import { createDraft } from "@/lib/actions";
import { TONES, TYPES } from "@/lib/plans";

export default function WriteForm({ projects, credits }) {
  const [type, setType] = useState("social");
  const cost = TYPES[type].credits;
  return (
    <ActionForm
      action={createDraft}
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
  );
}
