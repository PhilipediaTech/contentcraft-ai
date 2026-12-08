import OpenAI from "openai";
import { allowed } from "./limits";
import { writeFromTemplate } from "./template-writer";

// The most the whole site will spend on AI in a day, whoever is using it.
const AI_DRAFTS_PER_DAY = 100;

const FORMAT = {
  social: "a social media post of at most 120 words, with short lines and two or three hashtags at the end",
  email: 'an email. The first line must be "Subject: ..." and the rest the message, at most 250 words',
  blog: 'a blog post of 500 to 800 words in Markdown. The first line must be "# " and the title, with "## " headings after it',
};

export const aiConnected = () => /^sk-/.test(process.env.OPENAI_API_KEY?.trim() ?? "");

async function writeWithAi(brief) {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY.trim(), timeout: 45_000, maxRetries: 1 });
  const answer = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    max_completion_tokens: 1600,
    messages: [
      {
        role: "system",
        content: `You write ${FORMAT[brief.type]}. Use plain British English and a ${brief.tone.toLowerCase()} tone. Never invent statistics, quotes, prices or customer stories: leave a [placeholder] instead. Reply with the finished text only.`,
      },
      {
        role: "user",
        content: [`Topic: ${brief.topic}`, brief.audience && `Audience: ${brief.audience}`, brief.points.length && `Points to include:\n- ${brief.points.join("\n- ")}`].filter(Boolean).join("\n"),
      },
    ],
  });
  const text = answer.choices[0]?.message?.content?.trim();
  if (!text) throw new Error("The AI sent back nothing.");
  return text;
}

/** Falls back to a template when AI is off, over its daily limit or failing. */
export async function write(brief) {
  if (aiConnected() && (await allowed("ai", AI_DRAFTS_PER_DAY, 1440))) {
    try {
      return { body: await writeWithAi(brief), source: "ai" };
    } catch (error) {
      console.error("AI draft failed:", error.status ?? "", error.message);
    }
  }
  return { body: writeFromTemplate(brief), source: "template" };
}

export function titleFor(type, body, topic) {
  const found = type === "blog" ? /^#\s+(.+)$/m.exec(body) : type === "email" ? /^Subject:\s*(.+)$/im.exec(body) : null;
  return (found?.[1] ?? topic).trim().slice(0, 120);
}
