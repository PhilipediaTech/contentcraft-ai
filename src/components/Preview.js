import Markdown from "react-markdown";

/** Roughly how the draft will look where it is going. */
export default function Preview({ type, body }) {
  if (type === "blog") return <article className="article mx-auto max-w-prose py-4"><Markdown>{body}</Markdown></article>;
  if (type === "email") {
    const [, subject = "No subject", message = body] = /^Subject:\s*(.*)\n+([\s\S]*)$/i.exec(body.trim()) ?? [];
    return (
      <div className="rounded-xl border border-line">
        <div className="flex gap-3 border-b border-line p-4">
          <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-800">Y</span>
          <div className="min-w-0"><p className="break-words font-bold">{subject}</p><p className="text-sm text-soft">You, to your readers</p></div>
        </div>
        <div className="article break-words p-4"><Markdown>{message}</Markdown></div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-md rounded-xl border border-line p-4">
      <div className="mb-3 flex items-center gap-3"><span aria-hidden className="grid h-11 w-11 place-items-center rounded-full bg-brand-100 font-bold text-brand-800">Y</span><p><strong className="block">You</strong><span className="text-sm text-soft">Just now</span></p></div>
      <p className="whitespace-pre-wrap break-words">{body.split(/(#[\p{L}\p{N}_]+)/u).map((part, i) => (i % 2 ? <span key={i} className="text-brand-700">{part}</span> : part))}</p>
    </div>
  );
}
