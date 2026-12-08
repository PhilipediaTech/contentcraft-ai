// Lays out a first draft without AI, for when no AI key is connected. It never
// invents anything: what it can't know is left as a [note] to fill in.

const TONE = {
  Friendly: { open: (t) => `Here’s something we’re happy to share: ${t}.`, close: "We’d love to hear what you think.", mark: "👋 ", signOff: "Warm wishes" },
  Professional: { open: (t) => `${t}: a short summary of what matters.`, close: "For more information, please get in touch.", mark: "", signOff: "Kind regards" },
  Playful: { open: (t) => `Drop everything (gently). ${t}!`, close: "That’s all. You may pick everything back up.", mark: "✨ ", signOff: "Cheers" },
  Direct: { open: (t) => `${t}. Here’s what you need to know.`, close: "Questions? Get in touch.", mark: "", signOff: "Thanks" },
};

const NOTES = [
  (who) => `[Add two or three sentences: what should ${who} know about this? Give a real example.]`,
  () => "[Add the practical details: when, where, how much, or what to do first.]",
  () => "[Add a photo, a quote or a short story that shows it.]",
];

const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const inline = (text) => (/^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);
const bare = (text) => text.trim().replace(/[.!?]+$/, "");
const hashtag = (text) => "#" + text.split(/\s+/).map((word) => upper(word.replace(/[^\p{L}\p{N}]/gu, ""))).join("");

export function writeFromTemplate({ type, topic, audience, tone, points }) {
  const voice = TONE[tone] ?? TONE.Friendly;
  const subject = upper(bare(topic));
  const who = audience ? inline(bare(audience)) : "your readers";
  const given = points.map(bare).filter(Boolean).map(upper);
  const list = given.length ? given : ["[First point]", "[Second point]", "[Third point]"];

  if (type === "social") {
    const tags = [hashtag(subject.split(/\s+/).slice(0, 3).join(" ")), audience && hashtag(bare(audience))];
    return [
      voice.mark + voice.open(subject),
      list.map((point) => `→ ${point}`).join("\n"),
      voice.close,
      [...new Set(tags)].filter((tag) => tag?.length > 1).join(" "),
    ].filter(Boolean).join("\n\n");
  }
  if (type === "email") {
    return [
      `Subject: ${subject}`,
      "Hi [first name],",
      voice.open(subject),
      list.map((point) => `- ${point}`).join("\n"),
      "[Say what you would like people to do next, with a link.]",
      voice.close,
      `${voice.signOff},\n[Your name]`,
    ].join("\n\n");
  }
  return [
    `# ${subject}`,
    voice.open(subject),
    `[Add one sentence on why this matters to ${who}.]`,
    ...list.flatMap((point, i) => [`## ${point}`, NOTES[i % NOTES.length](who)]),
    "## What to do next",
    "[Say the one thing people should do now, with a link.]",
    voice.close,
  ].join("\n\n");
}
