/** Sends JSON, then calls onLine for each line the server sends back. Returns the last one. */
export async function readStream(path, body, onLine, signal) {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw Object.assign(new Error(problem.error || "Something went wrong. Please try again."), { fields: problem.fields });
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let waiting = "";
  let last;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (waiting + value).split("\n");
    waiting = lines.pop();
    for (const line of lines.filter(Boolean)) {
      last = JSON.parse(line);
      if (last.error) throw new Error(last.error);
      onLine(last);
    }
  }
  // A connection that drops half-way ends without its closing line.
  if (!last?.id && !last?.done) throw new Error("The connection was lost. Look in your library in a minute: your draft may still be there.");
  return last;
}
