import { z } from "zod";
import { returnCredits, takeCredits } from "@/lib/credits";
import { EDITS } from "@/lib/edits";
import { optional, parse } from "@/lib/forms";
import { UserError, limit } from "@/lib/limits";
import { readRequest, refuse, streamLines } from "@/lib/stream";
import { aiAllowed, editText } from "@/lib/writer";

export const maxDuration = 60;
const COST = 1;

// Suggests a change to some text. Nothing is saved until the person accepts it.
export async function POST(request) {
  try {
    const { user, values } = await readRequest(request);
    const data = parse({
      text: z.string().trim().min(1, "There is nothing to change.").max(8000, "Select a shorter part first."),
      edit: z.union([z.enum(Object.keys(EDITS)), z.literal("custom")]),
      instruction: optional(200),
    }, values);
    const instruction = data.edit === "custom" ? data.instruction : EDITS[data.edit].ask;
    if (!instruction) throw new UserError("Say what you would like changed.");
    await limit(`write:${user.id}`, 10, 1);
    await takeCredits(user, COST);
    return streamLines(async (send) => {
      try {
        if (!(await aiAllowed())) throw new UserError("AI is having a rest. It has reached today’s limit for this site, or is switched off. You weren’t charged.");
        for await (const text of editText(data.text, instruction, user)) send({ text });
        send({ done: true });
      } catch (error) {
        await returnCredits(user, COST);
        throw error;
      }
    });
  } catch (error) {
    return refuse(error);
  }
}
