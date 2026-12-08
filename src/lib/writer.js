import OpenAI from "openai";
import { allowed } from "./limits";
import { writeFromTemplate } from "./template-writer";

// The most the whole site will spend on AI in a day, whoever is using it.
const AI_CALLS_PER_DAY = 100;

const FORMAT = {
  social: "a social media post of at most 120 words, with short lines and two or three hashtags at the end",
  email: 'an email. The first line must be "Subject: ..." and the rest the message, at most 250 words',
  blog: 'a blog post of 500 to 800 words in Markdown. The first line must be "# " and the title, with "## " headings after it',
};
const HONEST = "Use plain British English. Never invent statistics, quotes, prices or customer stories: leave a [placeholder] instead.";

export const aiConnected = () => /^sk-/.test(process.env.OPENAI_API_KEY?.trim() ?? "");
export const aiAllowed = async () => aiConnected() && (await allowed("ai", AI_CALLS_PER_DAY, 1440));

async function* ask(messages, maxTokens) {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim(), timeout: 45_000, maxRetries: 1 });
  const stream = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    max_completion_tokens: maxTokens,
    stream: true,
    messages: messages.map((content, i) => ({ role: i ? "user" : "system", content })),
  });
  let empty = true;
  for await (const part of stream) {
    const text = part.choices[0]?.delta?.content;
    if (!text) continue;
    empty = false;
    yield text;
  }
  if (empty) throw new Error("The AI sent back nothing.");
}

/** How this person likes to sound, added to every request. */
function voiceOf(user) {
  return [
    user.voiceAbout && `About the writer: ${user.voiceAbout}`,
    user.voiceStyle && `How they like to sound: ${user.voiceStyle}`,
    user.voiceAvoid && `Never use these words: ${user.voiceAvoid}`,
  ].filter(Boolean).join("\n");
}

function draftMessages(brief, user) {
  const system = [`You write ${FORMAT[brief.type]}. Use a ${brief.tone.toLowerCase()} tone. ${HONEST} Reply with the finished text only.`, voiceOf(user)].filter(Boolean).join("\n");
  if (brief.original) return [system, `Rewrite this for its new format. Keep every fact and add none:\n\n${brief.original}`];
  return [system, [`Topic: ${brief.topic}`, brief.audience && `Audience: ${brief.audience}`, brief.points.length && `Points to include:\n- ${brief.points.join("\n- ")}`].filter(Boolean).join("\n")];
}

/**
 * Yields { text } as the draft is written, and { source } once it is known to be
 * complete. If AI fails part-way, { reset } says to clear the screen before the
 * template takes over.
 */
export async function* writeDraft(brief, user) {
  if (await aiAllowed()) {
    try {
      for await (const text of ask(draftMessages(brief, user), 1600)) yield { text };
      return yield { source: "ai" };
    } catch (error) {
      console.error("AI draft failed:", error.status ?? "", error.message);
      yield { reset: true };
    }
  }
  if (brief.original) throw new Error("AI is needed to rewrite a draft.");
  yield { text: writeFromTemplate(brief) };
  yield { source: "template" };
}

export function editText(text, instruction, user) {
  const system = [`You edit text. ${HONEST} Keep Markdown, hashtags and line breaks in the same style. Reply with the edited text only, with no introduction.`, voiceOf(user)].filter(Boolean).join("\n");
  return ask([system, `Instruction: ${instruction}\n\nText:\n${text}`], 2500);
}

export function titleFor(type, body, topic) {
  const found = type === "blog" ? /^#\s+(.+)$/m.exec(body) : type === "email" ? /^Subject:\s*(.+)$/im.exec(body) : null;
  return (found?.[1] ?? topic).trim().slice(0, 120);
}
