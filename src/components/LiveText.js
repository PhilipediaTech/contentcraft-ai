/** Text as it arrives, with a blinking mark at the end. */
export default function LiveText({ text, note }) {
  return (
    <div className="rounded-lg bg-brand-50 p-4">
      <p role="status" className="mb-2 text-sm font-semibold text-brand-800">{note}</p>
      <p className="whitespace-pre-wrap break-words">{text}<span aria-hidden className="ml-0.5 inline-block h-4 w-2 animate-pulse bg-brand-600 align-text-bottom" /></p>
    </div>
  );
}
