const MAX_CELLS = 4_000_000;

/** Compares two texts word by word: [{ kind: "same" | "add" | "cut", text }]. */
export function diffWords(before, after) {
  // Each word keeps the space after it. Spaces on their own would match everywhere and chop phrases up.
  const words = /^\s+|\S+\s*/g;
  const a = before.match(words) ?? [];
  const b = after.match(words) ?? [];
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) end++;

  const parts = [];
  const push = (kind, text) => {
    if (!text) return;
    if (parts.at(-1)?.kind === kind) parts.at(-1).text += text;
    else parts.push({ kind, text });
  };
  push("same", a.slice(0, start).join(""));
  const x = a.slice(start, a.length - end);
  const y = b.slice(start, b.length - end);
  if (x.length * y.length > MAX_CELLS) {
    push("cut", x.join(""));
    push("add", y.join(""));
  } else {
    // The longest run of words the two have in common, worked out from the end.
    const width = y.length + 1;
    const table = new Uint16Array((x.length + 1) * width);
    for (let i = x.length - 1; i >= 0; i--) {
      for (let j = y.length - 1; j >= 0; j--) {
        table[i * width + j] = x[i] === y[j] ? table[(i + 1) * width + j + 1] + 1 : Math.max(table[(i + 1) * width + j], table[i * width + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    let cut = "";
    let added = "";
    const flush = () => {
      push("cut", cut);
      push("add", added);
      cut = added = "";
    };
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && x[i] === y[j]) { flush(); push("same", x[i]); i++; j++; }
      else if (j >= y.length || (i < x.length && table[(i + 1) * width + j] >= table[i * width + j + 1])) cut += x[i++];
      else added += y[j++];
    }
    flush();
  }
  push("same", a.slice(a.length - end).join(""));
  return parts;
}
