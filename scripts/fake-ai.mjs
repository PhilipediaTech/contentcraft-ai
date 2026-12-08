/**
 * Stands in for OpenAI on a developer's computer and in tests, so every AI
 * feature can be used without a key, a connection or a bill. It speaks the same
 * streaming format, and its answers are simple but always the same.
 */
import http from "node:http";

function reply(system, ask) {
  const text = ask.split("Text:\n")[1];
  if (text) {
    if (/half the length/.test(ask)) {
      const parts = text.split(/(?<=[.!?])\s+/);
      return parts.slice(0, Math.max(1, Math.ceil(parts.length / 2))).join(" ");
    }
    return text.replace(/\b(very|really|just|quite) /gi, "").replace(/\butilise\b/g, "use").replace(/\. /, ". In short: ");
  }
  const topic = /Topic: (.+)/.exec(ask)?.[1] ?? "Your news, in a new format";
  const points = [...ask.matchAll(/^- (.+)$/gm)].map((match) => match[1]);
  if (/email/.test(system)) return `Subject: ${topic}\n\nHello,\n\nHere is the short version. ${points.join(". ") || "There is something new to see."}\n\nSee you soon,\n[Your name]`;
  if (/blog/.test(system)) return `# ${topic}\n\nA short introduction.\n\n## Why it matters\n\nBecause it helps people.\n\n## What to do next\n\nStart small today.`;
  return `${topic}! ✨\n\n${points.map((point) => `→ ${point}`).join("\n") || "Come and see."}\n\n#News #Local`;
}

export function startFakeAi(port = 0, delay = 25) {
  const server = http.createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    const { messages } = JSON.parse(body);
    if (messages[1].content.includes("please fail")) return res.writeHead(400, { "Content-Type": "application/json" }).end('{"error":{"message":"Told to fail"}}');
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    for (const word of reply(messages[0].content, messages[1].content).match(/\s*\S+\s*/g)) {
      res.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", choices: [{ index: 0, delta: { content: word } }] })}\n\n`);
      if (messages[1].content.includes("please break")) return res.destroy();
      await new Promise((done) => setTimeout(done, delay));
    }
    res.end("data: [DONE]\n\n");
  });
  return new Promise((done) => server.listen(port, "127.0.0.1", () => done({ url: `http://127.0.0.1:${server.address().port}/v1`, stop: () => server.close() })));
}
