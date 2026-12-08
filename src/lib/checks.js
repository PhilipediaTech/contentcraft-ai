// Checks a draft without AI, so they are instant, free and the same every time.

const SUBJECT = /^Subject:\s*(.*)$/im;

export const countWords = (text) => text.trim().split(/\s+/).filter(Boolean).length;

function syllables(word) {
  const clean = word.toLowerCase().replace(/[^a-z]/g, "").replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  return Math.max(1, clean.match(/[aeiouy]{1,2}/g)?.length ?? 1);
}

const plain = (text) => text.replace(SUBJECT, "").replace(/#\w+/g, "").replace(/^#+\s.*$/gm, "").replace(/[*_`>→]/g, "");
export function sentences(text) {
  return plain(text).split(/(?<=[.!?])\s+|\n+/).map((part) => part.replace(/^\s*[-•]\s*/, "").trim()).filter((part) => countWords(part) > 2);
}

/** Flesch reading ease: higher is easier. Below 30 words it means little, so it is null. */
export function readingEase(text) {
  const list = sentences(text);
  const words = list.flatMap((sentence) => sentence.split(/\s+/)).filter((word) => /[a-z]/i.test(word));
  if (words.length < 30) return null;
  const score = 206.835 - 1.015 * (words.length / list.length) - 84.6 * (words.reduce((sum, word) => sum + syllables(word), 0) / words.length);
  return Math.round(Math.min(100, Math.max(0, score)));
}

const s = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** A list of { ok, text }, with the things to fix first. */
export function checkDraft(type, body, avoid = "") {
  const results = [];
  const add = (ok, text) => results.push({ ok, text });

  const notes = body.match(/\[[^\]\n]{2,}\](?!\()/g)?.length ?? 0;
  add(notes === 0, notes ? `${s(notes, "note")} in [brackets] still to fill in` : "No notes left to fill in");

  const ease = readingEase(body);
  if (ease !== null) add(ease >= 60, ease >= 60 ? `Easy to read (${ease} out of 100)` : `${ease >= 40 ? "Quite hard" : "Hard"} to read (${ease} out of 100). Try shorter words and sentences`);
  const long = sentences(body).filter((sentence) => countWords(sentence) > 25).length;
  if (long) add(false, `${s(long, "sentence")} over 25 words`);

  const banned = avoid.split(/[,\n]/).map((word) => word.trim()).filter(Boolean)
    .filter((word) => new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(body));
  if (banned.length) add(false, `Words you avoid: ${banned.join(", ")}`);

  if (type === "email") {
    const subject = SUBJECT.exec(body)?.[1].trim();
    if (!subject) add(false, "No subject line. Start with “Subject: …”");
    else add(subject.length <= 60, subject.length <= 60 ? "The subject fits on a phone" : `The subject is ${subject.length} characters. Phones cut it off after about 60`);
  }
  if (type === "social") {
    const size = [...body.trim()].length;
    add(size <= 3000, size <= 3000 ? `Fits LinkedIn (${size} of 3,000 characters)` : `Too long for LinkedIn (${size} of 3,000 characters)`);
    if (size <= 280) add(true, `Fits X (${size} of 280 characters)`);
    const tags = body.match(/(?<!\S)#[\p{L}\p{N}_]+/gu)?.length ?? 0;
    if (tags > 5) add(false, `${tags} hashtags. Three is plenty`);
  }
  if (type === "blog") {
    add(/^#\s+\S/m.test(body), /^#\s+\S/m.test(body) ? "Has a title" : "No title. Start a line with “# ”");
    const headings = body.match(/^##\s+\S/gm)?.length ?? 0;
    add(headings >= 2, headings >= 2 ? `${headings} headings to break it up` : "Add a few headings. Start each with “## ”");
  }
  return results.sort((a, b) => Number(a.ok) - Number(b.ok));
}
