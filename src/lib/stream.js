import { UserError } from "./limits";
import { getUser } from "./session";

/** Reads a JSON request from our own pages only, from someone who is signed in. */
export async function readRequest(request) {
  const origin = request.headers.get("origin");
  if (!origin || URL.parse(origin)?.host !== request.headers.get("host")) throw new UserError("This request was not allowed.");
  const user = await getUser();
  if (!user) throw new UserError("Please sign in again.");
  const text = await request.text();
  if (text.length > 60_000) throw new UserError("That is too long.");
  try {
    return { user, values: JSON.parse(text) };
  } catch {
    throw new UserError("This request was not allowed.");
  }
}

export function refuse(error) {
  if (error instanceof UserError) return Response.json({ error: error.message, fields: error.fields }, { status: 400 });
  console.error(error);
  return Response.json({ error: "Something went wrong. Please try again in a minute." }, { status: 500 });
}

/**
 * Sends one JSON object per line as `work` produces them. If the person leaves,
 * `work` still finishes, so what they paid for is saved.
 */
export function streamLines(work) {
  const encoder = new TextEncoder();
  let open = true;
  return new Response(
    new ReadableStream({
      async start(controller) {
        const send = (line) => {
          if (open) controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
        };
        try {
          await work(send);
        } catch (error) {
          if (!(error instanceof UserError)) console.error(error);
          send({ error: error instanceof UserError ? error.message : "Something went wrong. Your credits have been given back." });
        }
        if (open) controller.close();
        open = false;
      },
      cancel() {
        open = false;
      },
    }),
    { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" } },
  );
}
