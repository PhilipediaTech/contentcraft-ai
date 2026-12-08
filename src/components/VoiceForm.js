"use client";

import { saveVoice } from "@/lib/actions";
import { ActionForm, Field } from "./forms";

export default function VoiceForm({ voice }) {
  return (
    <ActionForm action={saveVoice} submit="Save">
      <Field name="voiceAbout" label="Who you are" as="textarea" rows={3} maxLength={500} defaultValue={voice.voiceAbout ?? ""} placeholder="A family bakery in Croydon, open since 1998." />
      <Field name="voiceStyle" label="How you like to sound" as="textarea" rows={3} maxLength={500} defaultValue={voice.voiceStyle ?? ""} placeholder="Warm, plain and never pushy." />
      <Field name="voiceAvoid" label="Words you never use" maxLength={300} defaultValue={voice.voiceAvoid ?? ""} placeholder="unlock, game-changer" hint="Put a comma between them. The editor points them out if they slip in." />
    </ActionForm>
  );
}
